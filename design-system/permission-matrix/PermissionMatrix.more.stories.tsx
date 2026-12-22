/**
 * Conflict frames the generated stories cannot reach: the page invalidates an open draft by
 * sending a new `grants` payload while it is open, rendering the conflict UI.
 */
import { useState } from 'react';
import { PermissionMatrix } from './PermissionMatrix';
import { plays } from './PermissionMatrix.plays';
import { GRANTS, GRANTS_MOVED, PERMISSIONS, RESOURCES, ROLE, onSave } from './PermissionMatrix.fixtures';
import type { Grant } from '../core/permission-matrix/core';

/**
 * A page that answers the reader's first toggle with the server's new payload for the same grant.
 *
 * @param props - Component identity and the moved grant payload.
 * @returns The live conflict frame.
 */
function LiveConflict({ id, moved }: { id: string; moved: readonly Grant[] }) {
  const [grants, setGrants] = useState<readonly Grant[]>(GRANTS);
  return (
    <PermissionMatrix
      id={id}
      role={ROLE}
      resources={RESOURCES}
      permissions={PERMISSIONS}
      grants={grants}
      onSave={onSave}
      onToggle={() => setGrants(moved)}
    />
  );
}

const meta = {
  title: 'Data Grids/PermissionMatrix',
  component: PermissionMatrix,
  parameters: { layout: 'padded' },
};
export default meta;

/** A live conflict: another session moved the grant under the open draft. */
export const ConflictedLive = {
  render: () => <LiveConflict id="pm-live-conflict" moved={GRANTS_MOVED} />,
  play: plays.ConflictedLive,
};

/** The same conflict resolved as "mine", which leaves a change over the moved server value. */
export const ChangedLive = {
  render: () => <LiveConflict id="pm-live-changed" moved={GRANTS_MOVED} />,
  play: plays.ChangedLive,
};
