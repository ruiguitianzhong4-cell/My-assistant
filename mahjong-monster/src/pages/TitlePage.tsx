interface Props {
  onStart: () => void;
}

export function TitlePage({ onStart }: Props) {
  return (
    <div className="title-page">
      <h1>
        雀獣バトル<span className="tentative">（仮）</span>
      </h1>
      <p className="subtitle">麻雀 × デッキ構築型モンスターカードバトル</p>
      <button className="btn primary big" onClick={onStart}>
        対戦をはじめる（2人・同じ画面）
      </button>
      <div className="dev-note">
        <strong>開発中：Phase 1</strong>
        <p>いま遊べるのは「モンスターの召喚と戦闘」だけです。</p>
        <p>麻雀・魔法/罠/装備・進化・CPU対戦・デッキ編集はまだありません。</p>
        <p>相手はCPUではなく、1台の端末を2人で交互に操作します。</p>
      </div>
    </div>
  );
}
