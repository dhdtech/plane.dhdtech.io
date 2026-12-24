# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Workspace control room and shareable URL resolver endpoints."""

import re

from django.db.models import F, OuterRef, Prefetch, Subquery
from django.db.models.functions import Coalesce

from rest_framework import status
from rest_framework.response import Response

from plane.app.permissions import ROLE, allow_permission
from plane.app.serializers import (
    WorkspaceControlRoomIssueSerializer,
    WorkspaceControlRoomProjectSerializer,
)
from plane.app.views.base import BaseAPIView
from plane.db.models import Issue, IssueActivity, IssueAssignee, ProjectMember, Workspace
from plane.utils.control_room import (
    candidate_projects,
    most_viewed_views,
    project_is_visible,
    visible_projects,
    visible_tickets,
    workspace_role,
)


class WorkspaceControlRoomEndpoint(BaseAPIView):
    """Return recently updated projects and active work items for a workspace."""

    @allow_permission([ROLE.ADMIN, ROLE.MEMBER, ROLE.GUEST], level="WORKSPACE")
    def get(self, request, slug):
        """Return the control room payload for the workspace."""
        workspace = Workspace.objects.get(slug=slug)
        role = workspace_role(request.user, workspace)
        if role is None:
            return Response(
                {"error": "You don't have the required permissions."},
                status=status.HTTP_403_FORBIDDEN,
            )

        projects = list(
            visible_projects(workspace, request.user, role)
            .select_related("cover_image_asset")
            .prefetch_related(
                Prefetch(
                    "project_projectmember",
                    queryset=ProjectMember.objects.filter(
                        member__is_bot=False,
                        is_active=True,
                    ),
                    to_attr="control_room_members",
                )
            )
            .order_by("-updated_at", "-id")[:3]
        )
        most_viewed = most_viewed_views(workspace, projects, request.user)
        recent_projects = WorkspaceControlRoomProjectSerializer(
            projects,
            many=True,
            context={"most_viewed_views": most_viewed},
        ).data

        latest_activity = (
            IssueActivity.objects.filter(issue_id=OuterRef("pk")).order_by("-created_at").values("created_at")[:1]
        )
        tickets = (
            visible_tickets(
                Issue.issue_objects.filter(workspace=workspace, project__deleted_at__isnull=True),
                request.user,
                role,
            )
            .annotate(last_activity_at=Coalesce(Subquery(latest_activity), F("updated_at")))
            .select_related("project", "state", "type")
            .prefetch_related(
                Prefetch(
                    "issue_assignee",
                    queryset=IssueAssignee.objects.all(),
                    to_attr="control_room_assignees",
                )
            )
            .order_by("-last_activity_at", "-updated_at")[:10]
        )
        recent_tickets = WorkspaceControlRoomIssueSerializer(tickets, many=True).data

        return Response(
            {
                "recent_projects": recent_projects,
                "recent_tickets": recent_tickets,
            },
            status=status.HTTP_200_OK,
        )


class ResolveEndpoint(BaseAPIView):
    """Resolve a shareable URL key to a work item or a project."""

    def get(self, request, key):
        """Resolve an identifier key (`PROJ-123` or `PROJ`) for the authenticated user."""
        identifier, separator, suffix = key.rpartition("-")
        if separator and re.fullmatch(r"[0-9]+", suffix):
            return self._resolve_work_item(request, identifier, int(suffix))
        return self._resolve_project(request, key)

    def _find_accessible_project(self, request, identifier):
        """Return the first accessible project matching the identifier."""
        for project in candidate_projects(request.user, identifier):
            role = project.member_role
            if role is None:
                continue
            if project_is_visible(project, role):
                return project
        return None

    def _resolve_work_item(self, request, identifier, sequence_id):
        """Return the work item matching the identifier and project sequence id."""
        project = self._find_accessible_project(request, identifier)
        if project is None:
            return self._not_found()
        issue = (
            Issue.issue_objects.filter(project=project, sequence_id=sequence_id).order_by("-created_at", "id").first()
        )
        if issue is None:
            return self._not_found()
        return Response(
            {
                "type": "work_item",
                "workspace_slug": project.workspace.slug,
                "project_id": str(project.id),
                "project_identifier": project.identifier,
                "sequence_id": issue.sequence_id,
                "issue_id": str(issue.id),
            },
            status=status.HTTP_200_OK,
        )

    def _resolve_project(self, request, identifier):
        """Return the project matching the identifier with its most viewed view."""
        project = self._find_accessible_project(request, identifier)
        if project is None:
            return self._not_found()
        most_viewed = most_viewed_views(project.workspace, [project], request.user).get(project.id)
        return Response(
            {
                "type": "project",
                "workspace_slug": project.workspace.slug,
                "project_id": str(project.id),
                "project_identifier": project.identifier,
                "view_id": most_viewed["id"] if most_viewed else None,
            },
            status=status.HTTP_200_OK,
        )

    def _not_found(self):
        """Return the uniform not-found response."""
        return Response({"error": "Not found"}, status=status.HTTP_404_NOT_FOUND)
