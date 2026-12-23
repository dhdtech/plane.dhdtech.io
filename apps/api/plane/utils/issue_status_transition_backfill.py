# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.utils import timezone


def _manager(model):
    return getattr(model, "objects", model._default_manager)


def _default_state_id_for_project(State, project_id, cache):
    if project_id in cache:
        return cache[project_id]
    state_manager = getattr(State, "all_state_objects", _manager(State))
    states = state_manager.filter(project_id=project_id).values_list(
        "pk", "group", "default", "is_triage", "deleted_at"
    )
    state_ids = set()
    active_candidates = []
    for state_id, group, is_default, is_triage, deleted_at in states:
        state_ids.add(state_id)
        if deleted_at is not None or is_triage:
            continue
        active_candidates.append((state_id, group, is_default))
    default_id = next((state_id for state_id, _, is_default in active_candidates if is_default), None)
    if default_id is None:
        default_id = next((state_id for state_id, group, _ in active_candidates if group == "backlog"), None)
    if default_id is None and active_candidates:
        default_id = active_candidates[0][0]
    if default_id is None and state_ids:
        default_id = next(iter(state_ids))
    cache[project_id] = (state_ids, default_id)
    return cache[project_id]


def backfill_issue_status_transitions(Issue, IssueActivity, State, IssueStatusTransition):
    """Create one initial status transition per existing issue and reconcile current state.

    Idempotent: deterministic idempotency keys plus the unique constraint prevent
    duplicate rows when run more than once.
    """
    project_state_cache = {}
    now = timezone.now()
    batch_size = 1000
    batch = []

    def process_batch(issues):
        if not issues:
            return
        issue_ids = [issue.pk for issue in issues]
        existing_issue_ids = set(
            _manager(IssueStatusTransition).filter(issue_id__in=issue_ids).values_list("issue_id", flat=True)
        )
        activities = (
            _manager(IssueActivity).filter(issue_id__in=issue_ids, field="state")
            .exclude(old_identifier__isnull=True, new_identifier__isnull=True)
            .order_by("issue_id", "created_at", "id")
            .values_list("issue_id", "old_identifier", "new_identifier", "actor_id", "created_at")
        )
        earliest_activity = {}
        for issue_id, old_identifier, new_identifier, actor_id, created_at in activities:
            earliest_activity.setdefault(issue_id, (old_identifier, new_identifier, actor_id, created_at))

        transitions = []
        for issue in issues:
            if issue.pk in existing_issue_ids:
                continue
            state_ids, default_state_id = _default_state_id_for_project(State, issue.project_id, project_state_cache)
            initial_state_id = None
            actor_id = issue.created_by_id
            initial_at = issue.created_at or now

            activity = earliest_activity.get(issue.pk)
            if activity is not None:
                old_identifier, new_identifier, activity_actor_id, activity_created_at = activity
                candidate = old_identifier or new_identifier
                if candidate in state_ids:
                    initial_state_id = candidate
                    if activity_actor_id is not None:
                        actor_id = activity_actor_id
                    if issue.created_at is None and activity_created_at is not None:
                        initial_at = activity_created_at

            if initial_state_id is None:
                if issue.state_id in state_ids:
                    initial_state_id = issue.state_id
                else:
                    initial_state_id = default_state_id
            if initial_state_id is None:
                continue

            transitions.append(
                IssueStatusTransition(
                    workspace_id=issue.workspace_id,
                    project_id=issue.project_id,
                    issue_id=issue.pk,
                    actor_id=actor_id,
                    from_state_id=None,
                    to_state_id=initial_state_id,
                    source="create",
                    transitioned_at=initial_at,
                    idempotency_key=f"backfill-create:{issue.pk}",
                )
            )
            if issue.state_id is not None and issue.state_id in state_ids and issue.state_id != initial_state_id:
                reconcile_at = issue.updated_at or issue.created_at or now
                if reconcile_at < initial_at:
                    reconcile_at = initial_at
                transitions.append(
                    IssueStatusTransition(
                        workspace_id=issue.workspace_id,
                        project_id=issue.project_id,
                        issue_id=issue.pk,
                        actor_id=actor_id,
                        from_state_id=initial_state_id,
                        to_state_id=issue.state_id,
                        source="move",
                        transitioned_at=reconcile_at,
                        idempotency_key=f"backfill-current:{issue.pk}",
                    )
                )
        if transitions:
            _manager(IssueStatusTransition).bulk_create(transitions, batch_size=500, ignore_conflicts=True)

    queryset = _manager(Issue).all().only(
        "id",
        "workspace_id",
        "project_id",
        "state_id",
        "created_by_id",
        "created_at",
        "updated_at",
    ).order_by("pk")
    for issue in queryset.iterator(chunk_size=batch_size):
        batch.append(issue)
        if len(batch) >= batch_size:
            process_batch(batch)
            batch = []
    process_batch(batch)
