import { useState } from 'react';
import { StickiesBoard } from '@ds/stickies-board/StickiesBoard';
import { stateArgs as STICKY_ARGS } from '@ds/stickies-board/StickiesBoard.fixtures';
import { useApp } from '../app/context';

export function StickiesPage() {
  const { previewState } = useApp();
  const [stickies, setStickies] = useState(
    [
      { id: 's1', content: 'Ship the design-system gap closure', color: 'yellow', updatedAt: '2026-03-01T10:00:00Z' },
      { id: 's2', content: 'Review coverage evidence before Friday', color: 'blue', updatedAt: '2026-03-02T10:00:00Z' },
      { id: 's3', content: 'Idea: keyboard shortcuts overlay for boards', color: 'green', updatedAt: '2026-03-03T09:00:00Z' },
      { id: 's4', content: 'Follow up with customer success on public spaces', color: 'pink', updatedAt: '2026-03-03T12:00:00Z' },
    ],
  );
  const base = STICKY_ARGS.default as Record<string, unknown>;
  const props = {
    ...base,
    stickies: previewState === 'empty' ? [] : stickies,
    loading: previewState === 'loading',
    error: previewState === 'error',
    onSave: (id: string, content: string) => setStickies((prev) => prev.map((s) => (s.id === id ? { ...s, content } : s))),
    onCreate: () => {
      const id = `s${Date.now()}`;
      setStickies((prev) => [{ id, content: 'New sticky note', color: 'yellow', updatedAt: new Date().toISOString() }, ...prev]);
    },
    onDelete: (id: string) => setStickies((prev) => prev.filter((s) => s.id !== id)),
    onColorChange: (id: string, color: string) => setStickies((prev) => prev.map((s) => (s.id === id ? { ...s, color } : s))),
  };

  return (
    <div className="page">
      <div className="ds-screen">
        <StickiesBoard {...(props as any)} />
      </div>
    </div>
  );
}
