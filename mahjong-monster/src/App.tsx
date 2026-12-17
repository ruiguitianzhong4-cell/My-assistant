import { useState } from 'react';
import { BattlePage } from './pages/BattlePage';
import { TitlePage } from './pages/TitlePage';

type Screen = 'title' | 'battle';

export function App() {
  const [screen, setScreen] = useState<Screen>('title');
  const [battleKey, setBattleKey] = useState(0);

  if (screen === 'battle') {
    return (
      <BattlePage
        key={battleKey}
        onExit={() => setScreen('title')}
        onRematch={() => setBattleKey((k) => k + 1)}
      />
    );
  }
  return <TitlePage onStart={() => setScreen('battle')} />;
}
