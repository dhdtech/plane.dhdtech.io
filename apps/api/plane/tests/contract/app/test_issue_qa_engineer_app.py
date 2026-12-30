# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import json
from unittest.mock import MagicMock
from uuid import uuid4

import pytest
from rest_framework import status

import plane.app.views.issue.base as issue_base_module
from plane.bgtasks.issue_activities_task import update_issue_activity
from plane.db.models import Issue, Project, ProjectMember, State, User, WorkspaceMember

ISSUES_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/"
ISSUES_DETAIL_URL = "/api/workspaces/{slug}/projects/{project_id}/issues-detail/"
ISSUES_LIST_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/list/"


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="QA Project",
        identifier="QAP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20)
    return project


@pytest.fixture
def state(db, workspace, project):
    return State.objects.create(
        name="Todo",
        project=project,
        workspace=workspace,
        group="unstarted",
        default=True,
    )


def _make_user(workspace=None, role=15, first_name="QA", last_name="Engineer"):
    unique_id = uuid4().hex[:8]
    user = User.objects.create(
        email=f"user-{unique_id}@plane.so",
        username=f"user_{unique_id}",
        first_name=first_name,
        last_name=last_name,
    )
    user.set_password("test-password")
    user.save()
    if workspace is not None:
        WorkspaceMember.objects.create(workspace=workspace, member=user, role=role)
    return user


@pytest.fixture
def qa_engineer(db, workspace, project):
    user = _make_user(workspace=workspace, first_name="Quinn", last_name="Engineer")
    ProjectMember.objects.create(project=project, member=user, workspace=workspace, role=15)
    return user


@pytest.fixture
def other_qa_engineer(db, workspace, project):
    user = _make_user(workspace=workspace, first_name="Other", last_name="QA")
    ProjectMember.objects.create(project=project, member=user, workspace=workspace, role=15)
    return user


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_base_module, "issue_activity", MagicMock())
    monkeypatch.setattr(issue_base_module, "model_activity", MagicMock())
    monkeypatch.setattr(issue_base_module, "issue_description_version_task", MagicMock())
    monkeypatch.setattr(issue_base_module, "recent_visited_task", MagicMock())


def _make_issue(name, workspace, project, state, created_by=None, qa_engineer=None):
    issue = Issue(name=name, workspace=workspace, project=project, state=state, qa_engineer=qa_engineer)
    issue.save(created_by_id=created_by.id if created_by is not None else None)
    return issue


def _issues_url(workspace, project):
    return ISSUES_URL.format(slug=workspace.slug, project_id=project.id)


def _detail_url(workspace, project, issue):
    return f"{_issues_url(workspace, project)}{issue.id}/"


@pytest.mark.contract
class TestIssueQaEngineerApp:
    @pytest.mark.django_db
    def test_create_issue_with_qa_engineer_persists_and_returns(
        self, session_client, no_bgtasks, workspace, project, qa_engineer
    ):
        response = session_client.post(
            _issues_url(workspace, project),
            {"name": "QA issue", "qa_engineer_id": str(qa_engineer.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert str(response.data["qa_engineer_id"]) == str(qa_engineer.id)
        assert str(response.data["qa_engineer_detail"]["id"]) == str(qa_engineer.id)
        assert response.data["qa_engineer_detail"]["first_name"] == "Quinn"
        assert "created_by" in response.data
        assert "created_by_detail" in response.data

        issue = Issue.objects.get(pk=response.data["id"])
        assert issue.qa_engineer_id == qa_engineer.id

        detail = session_client.get(_detail_url(workspace, project, issue))
        assert detail.status_code == status.HTTP_200_OK
        assert str(detail.data["qa_engineer_id"]) == str(qa_engineer.id)
        assert detail.data["qa_engineer_detail"]["last_name"] == "Engineer"

    @pytest.mark.django_db
    def test_patch_issue_qa_engineer_and_clear(
        self, session_client, no_bgtasks, workspace, project, state, qa_engineer, other_qa_engineer
    ):
        issue = _make_issue("Patch QA issue", workspace, project, state, qa_engineer=qa_engineer)

        response = session_client.patch(
            _detail_url(workspace, project, issue),
            {"qa_engineer_id": str(other_qa_engineer.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        issue.refresh_from_db()
        assert issue.qa_engineer_id == other_qa_engineer.id

        response = session_client.patch(
            _detail_url(workspace, project, issue),
            {"qa_engineer_id": None},
            format="json",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        issue.refresh_from_db()
        assert issue.qa_engineer_id is None

    @pytest.mark.django_db
    def test_reporter_and_qa_engineer_exposed_on_detail_lists(
        self, session_client, no_bgtasks, workspace, project, state, create_user, qa_engineer
    ):
        issue = _make_issue(
            "Reporter issue", workspace, project, state, created_by=create_user, qa_engineer=qa_engineer
        )

        detail = session_client.get(_detail_url(workspace, project, issue))
        assert detail.status_code == status.HTTP_200_OK
        assert str(detail.data["created_by"]) == str(create_user.id)
        assert str(detail.data["created_by_detail"]["id"]) == str(create_user.id)
        assert detail.data["created_by_detail"]["first_name"] == create_user.first_name
        assert detail.data["created_by_detail"]["last_name"] == create_user.last_name
        assert "avatar_url" in detail.data["created_by_detail"]
        assert str(detail.data["qa_engineer_id"]) == str(qa_engineer.id)
        assert str(detail.data["qa_engineer_detail"]["id"]) == str(qa_engineer.id)

        paginated = session_client.get(_issues_url(workspace, project))
        assert paginated.status_code == status.HTTP_200_OK
        row = next(item for item in paginated.data["results"] if item["id"] == issue.id)
        assert str(row["created_by"]) == str(create_user.id)
        assert str(row["created_by_detail"]["id"]) == str(create_user.id)
        assert str(row["qa_engineer_id"]) == str(qa_engineer.id)
        assert str(row["qa_engineer_detail"]["id"]) == str(qa_engineer.id)

        detail_list = session_client.get(ISSUES_DETAIL_URL.format(slug=workspace.slug, project_id=project.id))
        assert detail_list.status_code == status.HTTP_200_OK
        detail_row = next(item for item in detail_list.data["results"] if item["id"] == issue.id)
        assert str(detail_row["created_by_detail"]["id"]) == str(create_user.id)
        assert str(detail_row["qa_engineer_detail"]["id"]) == str(qa_engineer.id)

        flat_list = session_client.get(
            ISSUES_LIST_URL.format(slug=workspace.slug, project_id=project.id),
            {"issues": str(issue.id)},
        )
        assert flat_list.status_code == status.HTTP_200_OK
        flat_row = next(item for item in flat_list.data if item["id"] == issue.id)
        assert str(flat_row["created_by_detail"]["id"]) == str(create_user.id)
        assert str(flat_row["qa_engineer_id"]) == str(qa_engineer.id)
        assert str(flat_row["qa_engineer_detail"]["id"]) == str(qa_engineer.id)

    @pytest.mark.django_db
    def test_filter_issues_by_reporter_and_qa_engineer(
        self, session_client, no_bgtasks, workspace, project, state, create_user, qa_engineer, other_qa_engineer
    ):
        other_reporter = _make_user(workspace=workspace, first_name="Other", last_name="Reporter")
        ProjectMember.objects.create(project=project, member=other_reporter, workspace=workspace, role=15)

        own_issue = _make_issue("Own issue", workspace, project, state, created_by=create_user, qa_engineer=qa_engineer)
        other_issue = _make_issue(
            "Other issue", workspace, project, state, created_by=other_reporter, qa_engineer=other_qa_engineer
        )

        url = _issues_url(workspace, project)

        by_reporter = session_client.get(url, {"created_by": str(create_user.id)})
        assert by_reporter.status_code == status.HTTP_200_OK
        assert [str(row["id"]) for row in by_reporter.data["results"]] == [str(own_issue.id)]

        by_qa = session_client.get(url, {"qa_engineer_id": str(qa_engineer.id)})
        assert by_qa.status_code == status.HTTP_200_OK
        assert [str(row["id"]) for row in by_qa.data["results"]] == [str(own_issue.id)]

        by_both = session_client.get(url, {"qa_engineer_id": f"{qa_engineer.id},{other_qa_engineer.id}"})
        assert by_both.status_code == status.HTTP_200_OK
        assert {str(row["id"]) for row in by_both.data["results"]} == {str(own_issue.id), str(other_issue.id)}

        rich_filtered = session_client.get(url, {"filters": json.dumps({"qa_engineer_id": str(other_qa_engineer.id)})})
        assert rich_filtered.status_code == status.HTTP_200_OK, rich_filtered.data
        assert [str(row["id"]) for row in rich_filtered.data["results"]] == [str(other_issue.id)]

        rich_reporter = session_client.get(url, {"filters": json.dumps({"created_by_id": str(other_reporter.id)})})
        assert rich_reporter.status_code == status.HTTP_200_OK, rich_reporter.data
        assert [str(row["id"]) for row in rich_reporter.data["results"]] == [str(other_issue.id)]

        legacy_list = session_client.get(
            ISSUES_LIST_URL.format(slug=workspace.slug, project_id=project.id),
            {"issues": f"{own_issue.id},{other_issue.id}", "qa_engineer_id": str(other_qa_engineer.id)},
        )
        assert legacy_list.status_code == status.HTTP_200_OK
        assert [str(row["id"]) for row in legacy_list.data] == [str(other_issue.id)]

    @pytest.mark.django_db
    def test_activity_handler_ignores_qa_engineer_key(self, workspace, project, state):
        issue = _make_issue("Activity issue", workspace, project, state)
        activities = []
        update_issue_activity(
            requested_data=json.dumps({"qa_engineer_id": str(uuid4())}),
            current_instance=json.dumps({"qa_engineer_id": None}),
            issue_id=str(issue.id),
            project_id=str(project.id),
            workspace_id=str(workspace.id),
            actor_id=str(uuid4()),
            issue_activities=activities,
            epoch=0,
        )
        assert activities == []
