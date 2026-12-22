# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from unittest.mock import MagicMock

import pytest
from rest_framework import status

import plane.app.views.issue.base as issue_base_module
import plane.app.views.issue.relation as issue_relation_module
import plane.db.mixins as db_mixins
from plane.db.models import (
    Issue,
    IssueRelation,
    Project,
    ProjectMember,
    State,
)

RELATION_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/issue-relation/"
REMOVE_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/remove-relation/"
DETAIL_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/{issue_id}/"
LIST_URL = "/api/workspaces/{slug}/projects/{project_id}/issues/list/"
DETAIL_LIST_URL = "/api/workspaces/{slug}/projects/{project_id}/issues-detail/"

EXPECTED_RELATION_KEYS = {
    "blocking",
    "blocked_by",
    "relates_to",
    "duplicate",
    "duplicated_by",
    "clone",
    "cloned_by",
    "start_after",
    "start_before",
    "finish_after",
    "finish_before",
    "implemented_by",
    "implements",
}


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Relations Project",
        identifier="REL",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


@pytest.fixture
def state(db, workspace, project):
    return State.objects.create(
        name="Todo",
        project=project,
        workspace=workspace,
        group="backlog",
        default=True,
    )


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_relation_module, "issue_activity", MagicMock())
    monkeypatch.setattr(issue_base_module, "recent_visited_task", MagicMock())
    monkeypatch.setattr(db_mixins, "soft_delete_related_objects", MagicMock())


def _make_issue(name, workspace, project, state):
    return Issue.objects.create(name=name, workspace=workspace, project=project, state=state)


def _relation_url(workspace, project, issue):
    return RELATION_URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue.id)


def _remove_url(workspace, project, issue):
    return REMOVE_URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue.id)


def _create_relation(client, workspace, project, issue, relation_type, related_issues):
    response = client.post(
        _relation_url(workspace, project, issue),
        {
            "relation_type": relation_type,
            "issues": [str(related.id) for related in related_issues],
        },
        format="json",
    )
    assert response.status_code == status.HTTP_201_CREATED, response.data
    return response


def _list_relations(client, workspace, project, issue):
    response = client.get(_relation_url(workspace, project, issue))
    assert response.status_code == status.HTTP_200_OK, response.data
    return response.data


@pytest.mark.contract
class TestIssueRelations:
    @pytest.mark.django_db
    @pytest.mark.parametrize(
        "relation_type,source_key,target_key,stored_type,swaps",
        [
            ("blocking", "blocking", "blocked_by", "blocked_by", True),
            ("blocked_by", "blocked_by", "blocking", "blocked_by", False),
            ("relates_to", "relates_to", "relates_to", "relates_to", False),
            ("duplicate", "duplicate", "duplicated_by", "duplicate", False),
            ("duplicated_by", "duplicated_by", "duplicate", "duplicate", True),
            ("clone", "clone", "cloned_by", "clone", False),
            ("cloned_by", "cloned_by", "clone", "clone", True),
        ],
    )
    def test_create_and_list_directional_relations(
        self,
        session_client,
        no_bgtasks,
        workspace,
        project,
        state,
        relation_type,
        source_key,
        target_key,
        stored_type,
        swaps,
    ):
        source = _make_issue("Source", workspace, project, state)
        target = _make_issue("Target", workspace, project, state)

        _create_relation(session_client, workspace, project, source, relation_type, [target])

        stored = IssueRelation.objects.get(
            workspace=workspace,
            project=project,
            relation_type=stored_type,
        )
        if swaps:
            assert stored.issue_id == target.id
            assert stored.related_issue_id == source.id
        else:
            assert stored.issue_id == source.id
            assert stored.related_issue_id == target.id

        source_data = _list_relations(session_client, workspace, project, source)
        assert set(source_data.keys()) == EXPECTED_RELATION_KEYS
        assert [str(row["id"]) for row in source_data[source_key]] == [str(target.id)]
        assert source_data[source_key][0]["relation_type"] == source_key

        target_data = _list_relations(session_client, workspace, project, target)
        assert set(target_data.keys()) == EXPECTED_RELATION_KEYS
        assert [str(row["id"]) for row in target_data[target_key]] == [str(source.id)]
        assert target_data[target_key][0]["relation_type"] == target_key

    @pytest.mark.django_db
    @pytest.mark.parametrize(
        "relation_type",
        [
            "blocking",
            "blocked_by",
            "relates_to",
            "duplicate",
            "duplicated_by",
            "clone",
            "cloned_by",
        ],
    )
    def test_remove_relation_from_reverse_side(
        self, session_client, no_bgtasks, workspace, project, state, relation_type
    ):
        source = _make_issue("Source", workspace, project, state)
        target = _make_issue("Target", workspace, project, state)

        _create_relation(session_client, workspace, project, source, relation_type, [target])

        response = session_client.post(
            _remove_url(workspace, project, target),
            {"related_issue": str(source.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        assert IssueRelation.objects.filter(workspace=workspace, project=project).count() == 0

        source_data = _list_relations(session_client, workspace, project, source)
        target_data = _list_relations(session_client, workspace, project, target)
        assert all(not rows for rows in source_data.values())
        assert all(not rows for rows in target_data.values())

    @pytest.mark.django_db
    def test_remove_relation_from_source_side(self, session_client, no_bgtasks, workspace, project, state):
        source = _make_issue("Source", workspace, project, state)
        target = _make_issue("Target", workspace, project, state)

        _create_relation(session_client, workspace, project, source, "blocking", [target])

        response = session_client.post(
            _remove_url(workspace, project, source),
            {"related_issue": str(target.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data
        assert IssueRelation.objects.filter(workspace=workspace, project=project).count() == 0

    @pytest.mark.django_db
    def test_issue_relation_counts_on_issue_endpoints(
        self, session_client, no_bgtasks, workspace, project, state
    ):
        issue_a = _make_issue("A", workspace, project, state)
        issue_b = _make_issue("B", workspace, project, state)
        issue_c = _make_issue("C", workspace, project, state)
        issue_d = _make_issue("D", workspace, project, state)
        issue_e = _make_issue("E", workspace, project, state)
        issue_f = _make_issue("F", workspace, project, state)

        # A blocks B and C, D blocks A, A relates to E.
        _create_relation(session_client, workspace, project, issue_a, "blocking", [issue_b, issue_c])
        _create_relation(session_client, workspace, project, issue_d, "blocking", [issue_a])
        _create_relation(session_client, workspace, project, issue_a, "relates_to", [issue_e])

        # A soft-deleted relation must not be counted or displayed.
        _create_relation(session_client, workspace, project, issue_a, "duplicate", [issue_f])
        response = session_client.post(
            _remove_url(workspace, project, issue_a),
            {"related_issue": str(issue_f.id)},
            format="json",
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT, response.data

        list_url = LIST_URL.format(slug=workspace.slug, project_id=project.id)
        response = session_client.get(list_url, {"issues": f"{issue_a.id},{issue_b.id}"})
        assert response.status_code == status.HTTP_200_OK, response.data
        by_id = {str(row["id"]): row for row in response.data}

        row_a = by_id[str(issue_a.id)]
        assert row_a["relation_count"] == 4
        assert row_a["blocking_count"] == 2
        assert row_a["blocked_by_count"] == 1

        row_b = by_id[str(issue_b.id)]
        assert row_b["relation_count"] == 1
        assert row_b["blocking_count"] == 0
        assert row_b["blocked_by_count"] == 1

        detail_url = DETAIL_URL.format(slug=workspace.slug, project_id=project.id, issue_id=issue_a.id)
        response = session_client.get(detail_url)
        assert response.status_code == status.HTTP_200_OK, response.data
        assert response.data["relation_count"] == 4
        assert response.data["blocking_count"] == 2
        assert response.data["blocked_by_count"] == 1

        detail_list_url = DETAIL_LIST_URL.format(slug=workspace.slug, project_id=project.id)
        response = session_client.get(detail_list_url)
        assert response.status_code == status.HTTP_200_OK, response.data
        detail_by_id = {str(row["id"]): row for row in response.data["results"]}
        assert detail_by_id[str(issue_a.id)]["relation_count"] == 4
        assert detail_by_id[str(issue_a.id)]["blocking_count"] == 2
        assert detail_by_id[str(issue_a.id)]["blocked_by_count"] == 1
