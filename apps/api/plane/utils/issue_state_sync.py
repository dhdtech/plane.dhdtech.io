# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.utils import timezone

from plane.db.models import Issue, State, StateGroup


def sync_children_state(issue, previous_state_id, user=None) -> int:
    """Propagate a state change on any work item to its direct active children.

    Returns the number of child work items updated.
    """
    if issue is None or previous_state_id == issue.state_id:
        return 0
    if issue.state_id is None:
        return 0

    target_state = State.all_state_objects.filter(pk=issue.state_id, deleted_at__isnull=True).only("group").first()
    if target_state is None:
        return 0

    now = timezone.now()
    completed_at = now if target_state.group == StateGroup.COMPLETED.value else None
    updated_by_id = user.id if user is not None and getattr(user, "is_authenticated", False) else None

    with transaction.atomic():
        return Issue.issue_objects.filter(
            parent_id=issue.id,
            workspace_id=issue.workspace_id,
            project_id=issue.project_id,
        ).update(
            state_id=issue.state_id,
            completed_at=completed_at,
            updated_by_id=updated_by_id,
            updated_at=now,
        )
