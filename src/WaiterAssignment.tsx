import { useState } from 'react';
import type { State } from './domain';

export default function WaiterAssignment({ state, tableId, assign }: {
  state: State; tableId: number; assign: (waiterId: string, expectedWaiterId: string | null, expectedAssignmentVersion: number) => void;
}) {
  const table = state.tables.find(t => t.id === tableId);
  const candidates = state.waiters.filter(w => w.active && !w.deleted);
  const [waiterId, setWaiterId] = useState(table?.waiterId ?? '');
  if (!table) return null;
  const valid = candidates.some(w => w.id === waiterId);
  return <section className="waiter-assignment" aria-label="Masa garsonu atama">
    <label htmlFor="assignment-waiter">Atanacak garson</label>
    <select id="assignment-waiter" value={valid ? waiterId : ''} disabled={!state.online || !candidates.length} onChange={e => setWaiterId(e.target.value)}>
      <option value="" disabled>{candidates.length ? 'Garson seçin' : 'Aktif garson yok'}</option>
      {candidates.map(w => <option key={w.id} value={w.id}>{w.name}</option>)}
    </select>
    <button className="button secondary full" disabled={!state.online || !valid || waiterId === table.waiterId} onClick={() => assign(waiterId, table.waiterId, table.assignmentVersion ?? 0)}>
      {table.waiterId ? 'Garson değiştir' : 'Garson ata'}
    </button>
    <p className="hint">Açık siparişler ve çağrılar seçtiğiniz garsona geçer.</p>
  </section>;
}
