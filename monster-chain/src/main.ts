import './style.css';
import { createApp } from './ui/app';

const root = document.getElementById('app')!;
try {
  const ctx = createApp(root);
  // Android の戻るボタン・ブラウザの戻る操作はフェーズ8（アプリ化のとき）に対応する
  (window as unknown as { __game?: unknown }).__game = import.meta.env.DEV ? ctx : undefined;
} catch (e) {
  root.textContent = `起動できませんでした: ${(e as Error).message}`;
  throw e;
}
