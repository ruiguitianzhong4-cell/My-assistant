import { useEffect, useRef } from 'react';
import type { LogEntry } from '../game/types';

export function LogPanel({ log }: { log: LogEntry[] }) {
  const ref = useRef<HTMLOListElement>(null);
  useEffect(() => {
    ref.current?.scrollTo({ top: ref.current.scrollHeight });
  }, [log.length]);
  return (
    <ol className="log" ref={ref}>
      {log.map((e, i) => (
        <li key={i}>{e.text}</li>
      ))}
    </ol>
  );
}
