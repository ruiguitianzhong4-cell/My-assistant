// 見切り：ランキングの通報を片付ける見張り役（GitHub Actions で毎日動く）
//   node moderate.js daily          … 通報を読んで、明らかなものは自動で削除、迷うものは Issue でお知らせ
//   node moderate.js ban <uid>      … その人を出入り禁止にして、記録と名前を消す（Issue に /ban と書いたとき）
//   node moderate.js keep <uid>     … その人への通報を片付ける（Issue に /keep と書いたとき）
// 必要なもの：環境変数 FIREBASE_SA（サービスアカウントの JSON。GitHub の Secrets に入れる。ここには書かない）
//            GITHUB_TOKEN / GITHUB_REPOSITORY（Issue を作るため。Actions が用意する）
'use strict';
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const SA = JSON.parse(process.env.FIREBASE_SA || 'null');
if (!SA || !SA.client_email || !SA.private_key) { console.error('FIREBASE_SA がありません'); process.exit(1); }
const PROJECT = SA.project_id;
const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
const LABEL = 'mikiri-report';
const AUTO_REPORTERS = 2;   // この人数以上（別々の人）から通報されたら自動で削除

// ---- NG 語のチェックはゲーム本体と同じものを使う ----
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const a = html.indexOf('const NG_WORDS = ['), b = html.indexOf('function nameProblem');
const c = html.indexOf('\n}\n', b);
if (a < 0 || b < 0 || c < 0) { console.error('index.html の NG 語が見つかりません'); process.exit(1); }
const nameProblem = new Function(html.slice(a, c + 3) + '\nreturn nameProblem;')();
const isBadName = n => { const p = nameProblem(n); return !!p && p !== '名前を入れてください'; };

// ---- Google の鍵でアクセス用の合言葉（トークン）をもらう ----
let token;
async function getToken() {
  if (token) return token;
  const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
  const now = Math.floor(Date.now() / 1000);
  const unsigned = b64({ alg: 'RS256', typ: 'JWT' }) + '.' + b64({ iss: SA.client_email, scope: 'https://www.googleapis.com/auth/datastore',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600 });
  const sig = crypto.createSign('RSA-SHA256').update(unsigned).sign(SA.private_key).toString('base64url');
  const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=' + unsigned + '.' + sig });
  const j = await r.json();
  if (!r.ok) throw new Error('トークンがもらえません: ' + JSON.stringify(j));
  return (token = j.access_token);
}
async function fs_(p, method = 'GET', body) {
  const r = await fetch(BASE + p, { method, headers: { Authorization: 'Bearer ' + await getToken(), 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok && !(method === 'DELETE' && r.status === 404)) throw new Error(`${method} ${p} → ${r.status} ${JSON.stringify(j).slice(0, 300)}`);
  return j;
}
const str = (d, f) => d.fields && d.fields[f] && d.fields[f].stringValue || '';
const idOf = d => d.name.split('/').pop();

async function listAll(p, extra = '') {
  const out = []; let pt = '';
  do { const j = await fs_(`${p}?pageSize=300${extra}${pt ? '&pageToken=' + encodeURIComponent(pt) : ''}`); out.push(...(j.documents || [])); pt = j.nextPageToken; } while (pt);
  return out;
}
async function query(parent, sq) { return (await fs_(`${parent}:runQuery`, 'POST', { structuredQuery: sq })).filter(x => x.document).map(x => x.document); }

// ---- 出入り禁止にして、記録・名前・通報を消す ----
async function ban(uid, why) {
  if (!/^[A-Za-z0-9_-]{6,128}$/.test(uid)) throw new Error('uid の形がおかしい: ' + uid);
  await fs_(`/bans?documentId=${uid}`, 'POST', { fields: { at: { timestampValue: new Date().toISOString() }, why: { stringValue: String(why).slice(0, 200) } } })
    .catch(e => { if (!/409/.test(e.message)) throw e; });
  const boards = await listAll('/boards', '&showMissing=true&mask.fieldPaths=__name__');
  for (const bd of boards) await fs_(`/boards/${idOf(bd)}/entries/${uid}`, 'DELETE');
  for (const n of await query('', { from: [{ collectionId: 'names' }], where: { fieldFilter: { field: { fieldPath: 'owner' }, op: 'EQUAL', value: { stringValue: uid } } } }))
    await fs_(`/names/${idOf(n)}`, 'DELETE');
  await clearReports(uid);
  console.log(`出入り禁止: ${uid}（${why}）記録を ${boards.length} 個の表から消しました`);
}
async function clearReports(uid) {
  for (const r of await query('', { from: [{ collectionId: 'reports' }], where: { fieldFilter: { field: { fieldPath: 'target' }, op: 'EQUAL', value: { stringValue: uid } } } }))
    await fs_(`/reports/${idOf(r)}`, 'DELETE');
}

// ---- GitHub の Issue ----
async function gh(p, method = 'GET', body) {
  const r = await fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}${p}`, { method,
    headers: { Authorization: 'Bearer ' + process.env.GITHUB_TOKEN, Accept: 'application/vnd.github+json', 'User-Agent': 'mikiri-moderation' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`GitHub ${method} ${p} → ${r.status} ${JSON.stringify(j).slice(0, 200)}`);
  return j;
}
const safe = s => String(s).replace(/[`@<>\[\]\\*_#|]/g, '・').slice(0, 12);
const marker = uid => `<!-- mikiri-uid:${uid} -->`;
async function openIssues() { return gh(`/issues?state=open&labels=${LABEL}&per_page=100`); }

async function daily() {
  const reports = await listAll('/reports');
  console.log(`通報 ${reports.length} 件`);
  const byTarget = new Map();
  for (const r of reports) {
    const t = str(r, 'target'); if (!t) { await fs_(`/reports/${idOf(r)}`, 'DELETE'); continue; }
    if (!byTarget.has(t)) byTarget.set(t, { names: new Set(), by: new Set(), boards: new Set() });
    const g = byTarget.get(t); g.names.add(str(r, 'name')); g.by.add(str(r, 'by')); g.boards.add(str(r, 'board'));
  }
  const issues = process.env.GITHUB_TOKEN ? await openIssues() : [];
  for (const [uid, g] of byTarget) {
    const names = [...g.names], bad = names.find(isBadName), n = g.by.size;
    const old = issues.find(i => (i.body || '').includes(marker(uid)));
    if (bad || n >= AUTO_REPORTERS) {
      const why = bad ? `禁止語の名前「${bad}」` : `${n} 人から通報`;
      await ban(uid, why);
      if (old) { await gh(`/issues/${old.number}/comments`, 'POST', { body: `自動で削除しました（${why}）。` }); await gh(`/issues/${old.number}`, 'PATCH', { state: 'closed' }); }
      continue;
    }
    if (old || !process.env.GITHUB_TOKEN) continue;   // もうお知らせ済み
    await gh('/issues', 'POST', { title: `【見切り】名前の通報：「${safe(names[0])}」`, labels: [LABEL], body:
`ランキングの名前が通報されました（通報した人：${n} 人）。

- 名前：${names.map(x => '「' + safe(x) + '」').join('、')}
- 表：${[...g.boards].map(safe).join('、')}

**どうするかをコメントで返してください**（あなたのアカウントのコメントだけが効きます）

- \`/ban\` … 不適切なので消す（記録と名前を消して、出入り禁止）
- \`/keep\` … 問題ないので、そのままにする（通報を片付ける）

ほかの人からも通報されると、自動で削除されます。

${marker(uid)}` });
    console.log(`お知らせを作りました: ${uid}`);
  }
}

(async () => {
  const [cmd, uid] = process.argv.slice(2);
  if (cmd === 'daily') await daily();
  else if (cmd === 'ban') await ban(uid, '運営の判断');
  else if (cmd === 'keep') { await clearReports(uid); console.log('通報を片付けました: ' + uid); }
  else { console.error('使い方: node moderate.js daily | ban <uid> | keep <uid>'); process.exit(1); }
})().catch(e => { console.error(e.message); process.exit(1); });
