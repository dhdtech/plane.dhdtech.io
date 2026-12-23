# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Python imports
import uuid

# Django imports
from django.utils.decorators import method_decorator
from django.views.decorators.gzip import gzip_page

# Third Party imports
from rest_framework import status
from rest_framework.response import Response

# Module imports
from .. import BaseAPIView
from plane.app.permissions import (
    ProjectEntityPermission,
    WorkspaceEntityPermission,
    allow_permission,
    ROLE,
)
from plane.app.serializers import IssueStatusTransitionSerializer
from plane.db.models import Issue, IssueStatusTransition, ProjectMember


class IssueStatusHistoryEndpoint(BaseAPIView):
    permission_classes = [ProjectEntityPermission]
    use_read_replica = True

    @method_decorator(gzip_page)
    @allow_permission([ROLE.ADMIN, ROLE.MEMBER, ROLE.GUEST])
    def get(self, request, slug, project_id, issue_id):
        issue_exists = Issue.issue_objects.filter(
            workspace__slug=slug,
            project_id=project_id,
            pk=issue_id,
        ).exists()
        if not issue_exists:
            return Response({"error": "Issue not found"}, status=status.HTTP_404_NOT_FOUND)

        transitions = (
            IssueStatusTransition.objects.filter(
                workspace__slug=slug,
                project_id=project_id,
                issue_id=issue_id,
            )
            .order_by("transitioned_at", "id")
        )
        return Response(
            {"results": IssueStatusTransitionSerializer(transitions, many=True).data},
            status=status.HTTP_200_OK,
        )


class WorkspaceStatusHistoryEndpoint(BaseAPIView):
    permission_classes = [WorkspaceEntityPermission]
    use_read_replica = True

    @method_decorator(gzip_page)
    def get(self, request, slug):
        accessible_projects = ProjectMember.objects.filter(
            workspace__slug=slug,
            member=request.user,
            is_active=True,
        ).values("project_id")

        raw_project_ids = request.GET.get("project_ids")
        project_ids = []
        if raw_project_ids is not None:
            for value in raw_project_ids.split(","):
                value = value.strip()
                if not value:
                    continue
                try:
                    project_ids.append(uuid.UUID(value))
                except ValueError:
                    continue

        transitions = IssueStatusTransition.objects.filter(
            workspace__slug=slug,
            project__deleted_at__isnull=True,
            project_id__in=accessible_projects,
        )
        if raw_project_ids is None:
            transitions = transitions.filter(project__archived_at__isnull=True)
        else:
            transitions = transitions.filter(project_id__in=project_ids)

        transitions = transitions.order_by("issue_id", "transitioned_at", "id")
        return Response(
            {"results": IssueStatusTransitionSerializer(transitions, many=True).data},
            status=status.HTTP_200_OK,
        )
