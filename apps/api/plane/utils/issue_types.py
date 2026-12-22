# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from django.db import transaction
from django.utils import timezone


BUILTIN_ISSUE_TYPES = (
    {
        "name": "Epic",
        "logo_props": {
            "in_use": "icon",
            "icon": {"name": "layers", "color": "#8B5CF6", "background_color": "#8B5CF614"},
        },
        "is_epic": True,
        "is_default": False,
        "can_have_children": True,
        "allowed_children": ("Task", "Story", "Bug", "Spike"),
    },
    {
        "name": "Story",
        "logo_props": {
            "in_use": "icon",
            "icon": {"name": "book-open", "color": "#10B981", "background_color": "#10B98114"},
        },
        "is_epic": False,
        "is_default": False,
        "can_have_children": True,
        "allowed_children": ("Task", "Bug"),
    },
    {
        "name": "Task",
        "logo_props": {
            "in_use": "icon",
            "icon": {"name": "check-square", "color": "#3B82F6", "background_color": "#3B82F614"},
        },
        "is_epic": False,
        "is_default": True,
        "can_have_children": False,
        "allowed_children": (),
    },
    {
        "name": "Spike",
        "logo_props": {
            "in_use": "icon",
            "icon": {"name": "zap", "color": "#F59E0B", "background_color": "#F59E0B14"},
        },
        "is_epic": False,
        "is_default": False,
        "can_have_children": False,
        "allowed_children": (),
    },
    {
        "name": "Bug",
        "logo_props": {
            "in_use": "icon",
            "icon": {"name": "bug", "color": "#EF4444", "background_color": "#EF444414"},
        },
        "is_epic": False,
        "is_default": False,
        "can_have_children": False,
        "allowed_children": (),
    },
)


def normalize_issue_type_name(name):
    return (name or "").strip().lower()


def ensure_builtin_issue_types(issue_type_model, workspace_id):
    """Create or update the five built-in ticket types for one workspace.

    Matches existing live rows by trimmed case-insensitive name. Task is the
    workspace default. Accepts either the live model or a migration historical
    model; every query filters deleted_at explicitly.
    """
    now = timezone.now()
    issue_type_manager = _model_objects(issue_type_model)
    with transaction.atomic():
        live_types = list(
            issue_type_manager.filter(workspace_id=workspace_id, deleted_at__isnull=True).order_by("created_at", "id")
        )
        by_name = {}
        for issue_type in live_types:
            key = normalize_issue_type_name(issue_type.name)
            if key not in by_name:
                by_name[key] = issue_type

        resolved = {}
        for definition in BUILTIN_ISSUE_TYPES:
            key = normalize_issue_type_name(definition["name"])
            issue_type = by_name.get(key)
            if issue_type is None:
                issue_type = issue_type_manager.create(
                    workspace_id=workspace_id,
                    name=definition["name"],
                    logo_props=definition["logo_props"],
                    is_epic=definition["is_epic"],
                    is_default=False,
                    is_active=True,
                    can_have_children=definition["can_have_children"],
                )
                by_name[key] = issue_type
            else:
                stripped_name = (issue_type.name or "").strip()
                if (
                    issue_type.is_epic != definition["is_epic"]
                    or issue_type.is_active is not True
                    or issue_type.can_have_children != definition["can_have_children"]
                    or issue_type.logo_props != definition["logo_props"]
                    or stripped_name != issue_type.name
                ):
                    issue_type.name = stripped_name
                    issue_type.is_epic = definition["is_epic"]
                    issue_type.is_active = True
                    issue_type.can_have_children = definition["can_have_children"]
                    issue_type.logo_props = definition["logo_props"]
                    issue_type_manager.filter(pk=issue_type.pk).update(
                        name=issue_type.name,
                        is_epic=issue_type.is_epic,
                        is_active=issue_type.is_active,
                        can_have_children=issue_type.can_have_children,
                        logo_props=issue_type.logo_props,
                        updated_at=now,
                    )
            resolved[key] = issue_type

        for definition in BUILTIN_ISSUE_TYPES:
            parent = resolved[normalize_issue_type_name(definition["name"])]
            children = [resolved[normalize_issue_type_name(name)] for name in definition["allowed_children"]]
            parent.allowed_child_types.set(children)

        task = resolved["task"]
        issue_type_manager.filter(workspace_id=workspace_id, deleted_at__isnull=True, is_default=True).exclude(
            pk=task.pk
        ).update(is_default=False)
        if not task.is_default:
            issue_type_manager.filter(pk=task.pk).update(is_default=True, updated_at=now)
            task.is_default = True

    return resolved


def _model_objects(model):
    return getattr(model, "objects", model._default_manager)


def _type_allowed_ids(issue_type, builtin_allowed):
    if issue_type is None or not issue_type.can_have_children:
        return set()
    if issue_type.id in builtin_allowed:
        return builtin_allowed[issue_type.id]
    return {child.id for child in issue_type.allowed_child_types.filter(deleted_at__isnull=True)}


def backfill_workspace_issue_types(issue_type_model, issue_model, label_model, issue_label_model, workspace_id):
    """Assign a ticket type to every live issue in one workspace.

    Idempotent. Handles epic labels, parents, Spike-prefixed names, already
    typed issues, nested parents, and unlinks any child whose type cannot be
    allowed by its parent so the resulting hierarchy is valid.
    """
    now = timezone.now()
    resolved = ensure_builtin_issue_types(issue_type_model, workspace_id)
    epic = resolved["epic"]
    story = resolved["story"]
    task = resolved["task"]
    spike = resolved["spike"]
    bug = resolved["bug"]

    builtin_allowed = {
        epic.id: {resolved[normalize_issue_type_name(name)].id for name in ("Task", "Story", "Bug", "Spike")},
        story.id: {task.id, bug.id},
    }

    issue_type_manager = _model_objects(issue_type_model)
    issue_manager = _model_objects(issue_model)
    live_types = {
        issue_type.id: issue_type
        for issue_type in issue_type_manager.filter(workspace_id=workspace_id, deleted_at__isnull=True)
    }
    live_issues = list(issue_manager.filter(workspace_id=workspace_id, deleted_at__isnull=True))
    if not live_issues:
        return

    issues_by_id = {issue.id: issue for issue in live_issues}

    label_manager = _model_objects(label_model)
    issue_label_manager = _model_objects(issue_label_model)
    epic_labels = [
        label
        for label in label_manager.filter(workspace_id=workspace_id, deleted_at__isnull=True)
        if normalize_issue_type_name(label.name) == "epic"
    ]
    epic_tagged = set()
    if epic_labels:
        epic_label_ids = [label.id for label in epic_labels]
        issue_links = list(
            issue_label_manager.filter(
                workspace_id=workspace_id,
                label_id__in=epic_label_ids,
                deleted_at__isnull=True,
            )
        )
        link_ids = [link.id for link in issue_links]
        epic_tagged = {link.issue_id for link in issue_links if link.issue_id in issues_by_id}
        if link_ids:
            issue_label_manager.filter(id__in=link_ids).update(deleted_at=now)
        label_manager.filter(id__in=epic_label_ids).update(deleted_at=now)

    assigned = {}
    originally_typed = set()
    for issue in live_issues:
        existing_type_id = issue.type_id if issue.type_id in live_types else None
        assigned[issue.id] = existing_type_id
        if existing_type_id is not None:
            originally_typed.add(issue.id)

    for issue_id in epic_tagged:
        assigned[issue_id] = epic.id

    for issue in live_issues:
        if assigned[issue.id] is None:
            if normalize_issue_type_name(issue.name).startswith("spike:"):
                assigned[issue.id] = spike.id
            else:
                assigned[issue.id] = task.id

    children_by_parent = {}
    for issue in live_issues:
        if issue.parent_id and issue.parent_id in issues_by_id:
            children_by_parent.setdefault(issue.parent_id, []).append(issue.id)

    depth_cache = {}
    visiting = set()

    def issue_depth(issue_id):
        if issue_id in depth_cache:
            return depth_cache[issue_id]
        if issue_id in visiting:
            return 0
        visiting.add(issue_id)
        parent_id = issues_by_id[issue_id].parent_id
        depth = 1 + issue_depth(parent_id) if parent_id and parent_id in issues_by_id else 0
        visiting.discard(issue_id)
        depth_cache[issue_id] = depth
        return depth

    allowed_cache = {}

    def allowed_for(type_id):
        if type_id not in allowed_cache:
            allowed_cache[type_id] = _type_allowed_ids(live_types.get(type_id), builtin_allowed)
        return allowed_cache[type_id]

    parent_ids = sorted(children_by_parent, key=lambda parent_id: (-issue_depth(parent_id), str(parent_id)))
    for parent_id in parent_ids:
        child_type_ids = {assigned[child_id] for child_id in children_by_parent[parent_id]}
        if parent_id in epic_tagged:
            assigned[parent_id] = epic.id
            continue
        if parent_id in originally_typed:
            existing_type_id = assigned[parent_id]
            existing_type = live_types.get(existing_type_id)
            if existing_type and existing_type.can_have_children and child_type_ids <= allowed_for(existing_type_id):
                continue
        if child_type_ids <= builtin_allowed[story.id]:
            assigned[parent_id] = story.id
        else:
            assigned[parent_id] = epic.id

    unlinked_children = set()
    for parent_id, child_ids in children_by_parent.items():
        allowed_ids = allowed_for(assigned[parent_id])
        for child_id in child_ids:
            if assigned[child_id] not in allowed_ids:
                unlinked_children.add(child_id)

    issues_to_update = []
    for issue in live_issues:
        new_type_id = assigned[issue.id]
        new_parent_id = None if issue.id in unlinked_children else issue.parent_id
        if issue.type_id != new_type_id or issue.parent_id != new_parent_id:
            issue.type_id = new_type_id
            issue.parent_id = new_parent_id
            issues_to_update.append(issue)

    if issues_to_update:
        issue_manager.bulk_update(issues_to_update, ["type", "parent"])


def backfill_all_issue_types(workspace_model, issue_type_model, issue_model, label_model, issue_label_model):
    for workspace_id in workspace_model.objects.values_list("id", flat=True).iterator():
        backfill_workspace_issue_types(issue_type_model, issue_model, label_model, issue_label_model, workspace_id)
