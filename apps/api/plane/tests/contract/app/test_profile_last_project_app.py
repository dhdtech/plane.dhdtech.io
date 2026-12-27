# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import uuid

import pytest
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status

from plane.db.models import Profile, Project, ProjectMember, User, Workspace, WorkspaceMember
from plane.utils.cache import generate_cache_key


@pytest.fixture
def profile(db, create_user):
    return Profile.objects.create(user=create_user)


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Last Project",
        identifier="LPP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(
        workspace=workspace,
        project=project,
        member=create_user,
        role=20,
        is_active=True,
    )
    return project


@pytest.mark.contract
@pytest.mark.django_db
class TestProfileLastProject:
    def test_patch_valid_project_updates_profile_and_me_returns_it(self, session_client, profile, project):
        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.data["last_project_id"] == str(project.id)

        profile.refresh_from_db()
        assert profile.last_project_id == project.id

        me = session_client.get("/api/users/me/")
        assert me.status_code == status.HTTP_200_OK
        assert me.data["last_project_id"] == str(project.id)

    def test_patch_null_clears_last_project(self, session_client, profile, project):
        profile.last_project_id = project.id
        profile.save()

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": None}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.data["last_project_id"] is None

        profile.refresh_from_db()
        assert profile.last_project_id is None

        me = session_client.get("/api/users/me/")
        assert me.data["last_project_id"] is None

    def test_patch_unknown_project_returns_400_and_does_not_change(
        self, session_client, profile, project
    ):
        profile.last_project_id = project.id
        profile.save()

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(uuid.uuid4())}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert "last_project_id" in response.data

        profile.refresh_from_db()
        assert profile.last_project_id == project.id

    def test_patch_inaccessible_project_returns_400_and_does_not_change(
        self, session_client, profile, project
    ):
        other_user = User.objects.create(
            email="other-owner@plane.so", username="other_owner", first_name="Other", last_name="Owner"
        )
        other_workspace = Workspace.objects.create(
            name="Other Workspace", owner=other_user, slug="other-workspace"
        )
        WorkspaceMember.objects.create(workspace=other_workspace, member=other_user, role=20)
        other_project = Project.objects.create(
            name="Other Project",
            identifier="OTP",
            workspace=other_workspace,
            created_by=other_user,
        )
        ProjectMember.objects.create(
            workspace=other_workspace,
            project=other_project,
            member=other_user,
            role=20,
            is_active=True,
        )
        profile.last_project_id = project.id
        profile.save()

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(other_project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        profile.refresh_from_db()
        assert profile.last_project_id == project.id

    def test_patch_inactive_project_member_returns_400(self, session_client, profile, project):
        ProjectMember.objects.filter(project=project, member=profile.user).update(is_active=False)

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        profile.refresh_from_db()
        assert profile.last_project_id is None

    def test_patch_inactive_workspace_member_returns_400(self, session_client, profile, project):
        WorkspaceMember.objects.filter(workspace=project.workspace, member=profile.user).update(
            is_active=False
        )

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        profile.refresh_from_db()
        assert profile.last_project_id is None

    def test_patch_soft_deleted_project_returns_400(self, session_client, profile, project):
        Project.objects.filter(pk=project.pk).update(deleted_at=timezone.now())

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        profile.refresh_from_db()
        assert profile.last_project_id is None

    def test_patch_soft_deleted_workspace_returns_400(self, session_client, profile, project):
        Workspace.objects.filter(pk=project.workspace_id).update(deleted_at=timezone.now())

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_400_BAD_REQUEST
        profile.refresh_from_db()
        assert profile.last_project_id is None

    def test_patch_other_fields_does_not_change_last_project(self, session_client, profile, project):
        profile.last_project_id = project.id
        profile.save()

        response = session_client.patch(
            "/api/users/me/profile/", {"company_name": "Acme"}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert response.data["company_name"] == "Acme"
        assert response.data["last_project_id"] == str(project.id)

        profile.refresh_from_db()
        assert profile.company_name == "Acme"
        assert profile.last_project_id == project.id

    def test_me_returns_none_when_profile_missing(self, session_client):
        response = session_client.get("/api/users/me/")

        assert response.status_code == status.HTTP_200_OK
        assert response.data["last_project_id"] is None

    def test_patch_invalidates_me_cache(self, session_client, create_user, profile, project):
        key = generate_cache_key("/api/users/me/", str(create_user.id))
        cache.set(key, {"data": {"last_project_id": None}, "status": 200}, 60)

        response = session_client.patch(
            "/api/users/me/profile/", {"last_project_id": str(project.id)}, format="json"
        )

        assert response.status_code == status.HTTP_200_OK
        assert cache.get(key) is None
