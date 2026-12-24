# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import pytest
from django.utils import timezone
from rest_framework import status

from plane.db.models import (
    Issue,
    IssueView,
    Project,
    ProjectMember,
    State,
    User,
    UserRecentVisit,
    WorkspaceMember,
)


def _make_project(workspace, name, identifier, **kwargs):
    return Project.objects.create(name=name, identifier=identifier, workspace=workspace, **kwargs)


def _make_state(project, name="Todo", group="started"):
    return State.objects.create(
        name=name,
        project=project,
        workspace=project.workspace,
        group=group,
        color="#123456",
        default=True,
    )


def _make_issue(project, state, name, **kwargs):
    return Issue.objects.create(name=name, project=project, state=state, **kwargs)


def _make_view(project, owner, name):
    return IssueView.objects.create(
        name=name,
        project=project,
        workspace=project.workspace,
        owned_by=owner,
        access=1,
    )


def _user(email, username):
    return User.objects.create_user(email=email, username=username)


@pytest.mark.contract
class TestResolveEndpoint:
    @pytest.mark.django_db
    def test_resolve_work_item_and_last_hyphen_split(self, session_client, workspace, create_user):
        project = _make_project(workspace, "Resolve Project", "RSLV")
        state = _make_state(project)
        first = _make_issue(project, state, "First")
        _make_issue(project, state, "Second")

        response = session_client.get(f"/api/resolve/RSLV-{first.sequence_id}/")
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "type": "work_item",
            "workspace_slug": workspace.slug,
            "project_id": str(project.id),
            "project_identifier": "RSLV",
            "sequence_id": first.sequence_id,
            "issue_id": str(first.id),
        }

        hyphen_project = _make_project(workspace, "Hyphen Project", "AB-CD")
        hyphen_state = _make_state(hyphen_project)
        hyphen_issue = _make_issue(hyphen_project, hyphen_state, "Hyphen issue")

        response = session_client.get(f"/api/resolve/AB-CD-{hyphen_issue.sequence_id}/")
        assert response.status_code == status.HTTP_200_OK
        assert response.json()["project_id"] == str(hyphen_project.id)
        assert response.json()["issue_id"] == str(hyphen_issue.id)

        response = session_client.get(f"/api/resolve/rslv-{first.sequence_id}/")
        assert response.status_code == status.HTTP_200_OK
        assert response.json()["issue_id"] == str(first.id)

    @pytest.mark.django_db
    def test_resolve_project_and_view_id(self, session_client, workspace, create_user):
        project = _make_project(workspace, "Project Resolve", "PRJ")

        response = session_client.get("/api/resolve/PRJ/")
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "type": "project",
            "workspace_slug": workspace.slug,
            "project_id": str(project.id),
            "project_identifier": "PRJ",
            "view_id": None,
        }

        low = _make_view(project, create_user, "Low")
        high = _make_view(project, create_user, "High")
        UserRecentVisit.objects.create(
            workspace=workspace,
            project=project,
            user=create_user,
            entity_name="view",
            entity_identifier=high.id,
        )

        response = session_client.get("/api/resolve/prj/")
        assert response.status_code == status.HTTP_200_OK
        assert response.json()["view_id"] == str(high.id)
        assert response.json()["project_id"] == str(project.id)
        assert low.id != high.id

    @pytest.mark.django_db
    def test_resolve_not_found_and_access_control(self, session_client, workspace, create_user):
        project = _make_project(workspace, "Secret Project", "SECR", network=0)
        state = _make_state(project)
        issue = _make_issue(project, state, "Secret issue")

        assert session_client.get("/api/resolve/NOPE/").status_code == status.HTTP_404_NOT_FOUND
        assert session_client.get("/api/resolve/NOPE-1/").status_code == status.HTTP_404_NOT_FOUND

        outsider = _user("resolve-outsider@example.com", "resolveoutsider")
        session_client.force_authenticate(user=outsider)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            response = session_client.get(f"/api/resolve/{key}/")
            assert response.status_code == status.HTTP_404_NOT_FOUND
            assert response.json() == {"error": "Not found"}

        guest = _user("resolve-guest@example.com", "resolveguest")
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5, is_active=True)
        session_client.force_authenticate(user=guest)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            assert session_client.get(f"/api/resolve/{key}/").status_code == status.HTTP_404_NOT_FOUND

        member = _user("resolve-member@example.com", "resolvemember")
        WorkspaceMember.objects.create(workspace=workspace, member=member, role=15, is_active=True)
        session_client.force_authenticate(user=member)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            assert session_client.get(f"/api/resolve/{key}/").status_code == status.HTTP_404_NOT_FOUND

        project.network = 2
        project.save()
        assert session_client.get("/api/resolve/SECR/").status_code == status.HTTP_200_OK
        assert session_client.get(f"/api/resolve/SECR-{issue.sequence_id}/").status_code == status.HTTP_200_OK

        session_client.force_authenticate(user=guest)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            assert session_client.get(f"/api/resolve/{key}/").status_code == status.HTTP_404_NOT_FOUND

        ProjectMember.objects.create(project=project, member=guest, role=5, is_active=True)
        assert session_client.get("/api/resolve/SECR/").status_code == status.HTTP_200_OK
        assert session_client.get(f"/api/resolve/SECR-{issue.sequence_id}/").status_code == status.HTTP_200_OK

        WorkspaceMember.objects.filter(workspace=workspace, member=member).update(is_active=False)
        session_client.force_authenticate(user=member)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            assert session_client.get(f"/api/resolve/{key}/").status_code == status.HTTP_404_NOT_FOUND

        Project.objects.filter(pk=project.pk).update(archived_at=timezone.now())
        session_client.force_authenticate(user=create_user)
        for key in ("SECR", f"SECR-{issue.sequence_id}"):
            assert session_client.get(f"/api/resolve/{key}/").status_code == status.HTTP_404_NOT_FOUND

    @pytest.mark.django_db
    def test_resolve_unauthenticated(self, client, workspace):
        response = client.get("/api/resolve/ANY/")
        assert response.status_code in (status.HTTP_401_UNAUTHORIZED, status.HTTP_403_FORBIDDEN)
