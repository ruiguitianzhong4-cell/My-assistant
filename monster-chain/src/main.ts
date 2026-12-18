import './style.css';
import { createApp } from './ui/app';

const root = document.getElementById('app')!;
try {
  const ctx = createApp(root);
  // Android の戻るボタン・ブラウザの戻る操作は、アプリ化（Capacitor）のときに対応する
  (window as unknown as { __game?: unknown }).__game = import.meta.env.DEV ? ctx : undefined;
  // ?debug のときは、鳴らした音の記録を確かめられるようにする（自動テスト用）
  if (new URLSearchParams(location.search).has('debug')) (window as unknown as { __sound?: unknown }).__sound = ctx.sound;
} catch (e) {
  root.textContent = `起動できませんでした: ${(e as Error).message}`;
  throw e;
}
