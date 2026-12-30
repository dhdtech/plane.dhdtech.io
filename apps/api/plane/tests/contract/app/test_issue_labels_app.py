# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import re

import pytest
from rest_framework import status

from plane.db.models import Label, Project, ProjectMember

LABELS_URL = "/api/workspaces/{slug}/projects/{project_id}/issue-labels/"
LABEL_DETAIL_URL = "/api/workspaces/{slug}/projects/{project_id}/issue-labels/{pk}/"
HEX_COLOR_RE = re.compile(r"^#[0-9A-Fa-f]{6}$")


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Labels Project",
        identifier="LBP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20)
    return project


@pytest.fixture
def other_project(db, workspace, create_user):
    project = Project.objects.create(
        name="Other Labels Project",
        identifier="OLP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20)
    return project


def _labels_url(workspace, project):
    return LABELS_URL.format(slug=workspace.slug, project_id=project.id)


def _label_url(workspace, project, label):
    return LABEL_DETAIL_URL.format(slug=workspace.slug, project_id=project.id, pk=label.id)


@pytest.mark.contract
class TestIssueLabelColorAssignment:
    @pytest.mark.django_db
    def test_create_without_color_assigns_unique_hex_color(self, session_client, workspace, project, create_user):
        Label.objects.create(
            name="Existing",
            color="#112233",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.post(_labels_url(workspace, project), {"name": "No Color"}, format="json")
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert HEX_COLOR_RE.match(response.data["color"])
        assert response.data["color"] != "#112233"

        label = Label.objects.get(pk=response.data["id"])
        assert label.color == response.data["color"]

    @pytest.mark.django_db
    def test_create_with_duplicate_color_generates_different_color(
        self, session_client, workspace, project, create_user
    ):
        Label.objects.create(
            name="Existing",
            color="#112233",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.post(
            _labels_url(workspace, project),
            {"name": "Duplicate Color", "color": "#112233"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert HEX_COLOR_RE.match(response.data["color"])
        assert response.data["color"].lower() != "#112233"

        label = Label.objects.get(pk=response.data["id"])
        assert label.color == response.data["color"]

    @pytest.mark.django_db
    def test_create_with_unique_color_keeps_explicit_color(self, session_client, workspace, project, create_user):
        Label.objects.create(
            name="Existing",
            color="#112233",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.post(
            _labels_url(workspace, project),
            {"name": "Explicit Color", "color": "#abcdef"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert response.data["color"] == "#abcdef"

        label = Label.objects.get(pk=response.data["id"])
        assert label.color == "#abcdef"

    @pytest.mark.django_db
    def test_workspace_label_colors_are_considered_for_uniqueness(
        self, session_client, workspace, project, create_user
    ):
        Label.objects.create(
            name="Workspace Label",
            color="#aaaaaa",
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.post(
            _labels_url(workspace, project),
            {"name": "Project Label", "color": "#AAAAAA"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert response.data["color"].lower() != "#aaaaaa"
        assert HEX_COLOR_RE.match(response.data["color"])

    @pytest.mark.django_db
    def test_same_color_allowed_in_another_project_when_unique(
        self, session_client, workspace, project, other_project, create_user
    ):
        Label.objects.create(
            name="Existing",
            color="#112233",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.post(
            _labels_url(workspace, other_project),
            {"name": "Other Project Label", "color": "#112233"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert response.data["color"] == "#112233"

    @pytest.mark.django_db
    def test_create_retries_until_random_color_is_unused(
        self, session_client, workspace, project, create_user, monkeypatch
    ):
        Label.objects.create(
            name="Existing",
            color="#000000",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )
        calls = iter([0x000000, 0x123456])
        monkeypatch.setattr("plane.utils.label.random.randint", lambda lower, upper: next(calls))

        response = session_client.post(_labels_url(workspace, project), {"name": "Retry Color"}, format="json")
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert response.data["color"] == "#123456"

    @pytest.mark.django_db
    def test_random_fallback_is_bounded_when_palette_exhausted(
        self, session_client, workspace, project, create_user, monkeypatch
    ):
        Label.objects.create(
            name="Existing",
            color="#000000",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )
        monkeypatch.setattr("plane.utils.label.random.randint", lambda lower, upper: 0x000000)
        monkeypatch.setattr("plane.utils.label.LABEL_COLOR_MAX_ATTEMPTS", 3)

        response = session_client.post(_labels_url(workspace, project), {"name": "Fallback Color"}, format="json")
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert HEX_COLOR_RE.match(response.data["color"])

    @pytest.mark.django_db
    def test_partial_update_duplicate_color_generates_new_color(self, session_client, workspace, project, create_user):
        first = Label.objects.create(
            name="First",
            color="#112233",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )
        Label.objects.create(
            name="Second",
            color="#445566",
            project=project,
            workspace=workspace,
            created_by=create_user,
        )

        response = session_client.patch(
            _label_url(workspace, project, first),
            {"color": "#445566"},
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK, response.data
        assert response.data["color"].lower() != "#445566"
        assert HEX_COLOR_RE.match(response.data["color"])
        first.refresh_from_db()
        assert first.color == response.data["color"]
