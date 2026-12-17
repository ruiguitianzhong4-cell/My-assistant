// 種（seed）つきの乱数。同じ種からは必ず同じ順番で数が出るので、
// テストで結果を固定したり、不具合を再現したりできる。

/** 0以上1未満の数と、次の種を返す（mulberry32） */
export function nextRandom(seed: number): [number, number] {
  let t = (seed + 0x6d2b79f5) | 0;
  const nextSeed = t;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return [value, nextSeed];
}

/** 配列をシャッフルした新しい配列と、次の種を返す */
export function shuffle<T>(items: readonly T[], seed: number): [T[], number] {
  const result = [...items];
  let s = seed;
  for (let i = result.length - 1; i > 0; i--) {
    const [r, next] = nextRandom(s);
    s = next;
    const j = Math.floor(r * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return [result, s];
}
