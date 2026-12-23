# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Django imports
from django.utils import timezone

# Module imports
from plane.db.models import IssueStatusTransition


def get_request_idempotency_key(request):
    """Read an optional idempotency key from the header or request body."""
    if request is None:
        return None
    key = None
    headers = getattr(request, "headers", None)
    if headers is not None:
        key = headers.get("Idempotency-Key")
    if not key:
        meta = getattr(request, "META", None) or {}
        key = meta.get("HTTP_IDEMPOTENCY_KEY")
    if not key:
        data = getattr(request, "data", None)
        if hasattr(data, "get"):
            key = data.get("idempotency_key")
    if not isinstance(key, str):
        return None
    key = key.strip()
    if not key:
        return None
    return key[:255]


def get_create_transition_key(issue, request=None):
    key = get_request_idempotency_key(request)
    if key:
        existing_issue_id = (
            IssueStatusTransition.objects.filter(idempotency_key=key).values_list("issue_id", flat=True).first()
        )
        if existing_issue_id is None or existing_issue_id == issue.id:
            return key
    return f"create:{issue.id}"


def record_status_transition(
    issue,
    from_state_id=None,
    to_state_id=None,
    actor=None,
    source="individual",
    transitioned_at=None,
    idempotency_key=None,
):
    """Create an immutable status transition, deduplicated by idempotency key."""
    if to_state_id is None:
        to_state_id = issue.state_id
    if to_state_id is None:
        return None

    key = None
    if isinstance(idempotency_key, str):
        key = idempotency_key.strip()[:255] or None
    if key:
        existing = IssueStatusTransition.objects.filter(idempotency_key=key).first()
        if existing is not None:
            return existing

    if from_state_id is not None and str(from_state_id) == str(to_state_id):
        return None

    actor_id = actor.id if actor is not None and getattr(actor, "is_authenticated", False) else None
    workspace_id = issue.workspace_id or issue.project.workspace_id
    defaults = {
        "workspace_id": workspace_id,
        "project_id": issue.project_id,
        "issue_id": issue.id,
        "actor_id": actor_id,
        "from_state_id": from_state_id,
        "to_state_id": to_state_id,
        "source": source,
        "transitioned_at": transitioned_at or timezone.now(),
    }
    if key:
        transition, _ = IssueStatusTransition.objects.get_or_create(
            idempotency_key=key,
            defaults=defaults,
        )
        return transition
    return IssueStatusTransition.objects.create(**defaults)
