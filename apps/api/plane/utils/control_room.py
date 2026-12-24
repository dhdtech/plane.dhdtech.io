# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Query and visibility helpers for the workspace control room and resolver."""

from django.db.models import Count, Exists, OuterRef, Q, Subquery

from plane.app.permissions import ROLE
from plane.db.models import (
    IssueView,
    Project,
    ProjectMember,
    ProjectNetwork,
    UserRecentVisit,
    WorkspaceMember,
)


def workspace_role(user, workspace):
    """Return the user's active role value in the workspace, or None."""
    return (
        WorkspaceMember.objects.filter(workspace=workspace, member=user, is_active=True)
        .values_list("role", flat=True)
        .first()
    )


def _project_membership_exists(user, output_field="pk"):
    """Return an EXISTS predicate matching an active project membership."""
    return Exists(
        ProjectMember.objects.filter(
            project_id=OuterRef(output_field),
            member=user,
            is_active=True,
        )
    )


def visible_projects(workspace, user, role):
    """Return non-archived workspace projects visible to the role, failing closed."""
    projects = Project.objects.filter(workspace=workspace, archived_at__isnull=True)
    if role == ROLE.GUEST.value:
        return projects.filter(_project_membership_exists(user))
    if role == ROLE.MEMBER.value:
        return projects.annotate(control_room_is_member=_project_membership_exists(user)).filter(
            Q(control_room_is_member=True) | Q(network=ProjectNetwork.PUBLIC.value)
        )
    if role == ROLE.ADMIN.value:
        return projects
    return projects.none()


def visible_tickets(queryset, user, role):
    """Apply the project visibility rules to an issue queryset, failing closed."""
    if role == ROLE.GUEST.value:
        return queryset.filter(_project_membership_exists(user, output_field="project_id"))
    if role == ROLE.MEMBER.value:
        return queryset.annotate(
            control_room_is_member=_project_membership_exists(user, output_field="project_id")
        ).filter(Q(control_room_is_member=True) | Q(project__network=ProjectNetwork.PUBLIC.value))
    if role == ROLE.ADMIN.value:
        return queryset
    return queryset.none()


def candidate_projects(user, identifier):
    """Return archived-free projects matching identifier across accessible workspaces."""
    membership = WorkspaceMember.objects.filter(
        workspace_id=OuterRef("workspace_id"),
        member=user,
        is_active=True,
    )
    return (
        Project.objects.filter(
            identifier__iexact=identifier,
            archived_at__isnull=True,
            workspace__deleted_at__isnull=True,
        )
        .filter(Exists(membership))
        .annotate(
            member_role=Subquery(membership.order_by().values("role")[:1]),
            has_project_membership=_project_membership_exists(user),
        )
        .select_related("workspace")
        .order_by("workspace__created_at", "id")
    )


def project_is_visible(project, role):
    """Return whether an annotated candidate project is visible to the role."""
    if role == ROLE.ADMIN.value:
        return True
    if role == ROLE.MEMBER.value and project.network == ProjectNetwork.PUBLIC.value:
        return True
    if role in (ROLE.GUEST.value, ROLE.MEMBER.value):
        return bool(project.has_project_membership)
    return False


def most_viewed_views(workspace, projects, user):
    """Return {project_id: {"id", "name"} or None} for the most visited visible view."""
    project_ids = [project.id for project in projects]
    if not project_ids:
        return {}

    views_by_project = {project_id: [] for project_id in project_ids}
    views = (
        IssueView.objects.filter(
            workspace=workspace,
            project_id__in=project_ids,
            archived_at__isnull=True,
        )
        .filter(Q(access=1) | Q(owned_by=user))
        .values("project_id", "id", "name", "sort_order", "created_at")
    )
    for view in views:
        views_by_project[view["project_id"]].append(view)

    visit_rows = (
        UserRecentVisit.objects.filter(
            entity_name="view",
            workspace=workspace,
            project_id__in=project_ids,
        )
        .values("project_id", "entity_identifier")
        .annotate(visit_count=Count("id"))
        .order_by()
    )
    counts_by_project = {project_id: {} for project_id in project_ids}
    for row in visit_rows:
        if row["project_id"] in counts_by_project and row["entity_identifier"] is not None:
            counts_by_project[row["project_id"]][row["entity_identifier"]] = row["visit_count"]

    result = {}
    for project_id in project_ids:
        project_views = views_by_project[project_id]
        if not project_views:
            result[project_id] = None
            continue
        counts = counts_by_project[project_id]
        best = min(
            project_views,
            key=lambda view: (
                -counts.get(view["id"], 0),
                view["sort_order"],
                -view["created_at"].timestamp(),
            ),
        )
        result[project_id] = {"id": str(best["id"]), "name": best["name"]}
    return result
