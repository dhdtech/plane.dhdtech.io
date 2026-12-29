# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

"""Query-count and response-contract regression tests for the work-item hot path."""

from unittest.mock import MagicMock

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext
from rest_framework import status

import plane.app.views.issue.base as issue_base_module
from plane.db.models import (
    FileAsset,
    Issue,
    IssueAssignee,
    IssueComment,
    IssueLabel,
    IssueLink,
    IssueReaction,
    IssueRelation,
    IssueSubscriber,
    Label,
    Project,
    ProjectMember,
    State,
    User,
    WorkspaceMember,
)


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Hot Path Project",
        identifier="HOT",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20, is_active=True)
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


@pytest.fixture
def no_bgtasks(monkeypatch):
    monkeypatch.setattr(issue_base_module, "recent_visited_task", MagicMock())


def _query_count(client, url, params=None):
    with CaptureQueriesContext(connection) as ctx:
        response = client.get(url, params or {})
    return response, len(ctx.captured_queries)


def _make_issue(name, workspace, project, state, parent=None, author=None):
    issue = Issue.objects.create(
        name=name,
        workspace=workspace,
        project=project,
        state=state,
        parent=parent,
    )
    if author is not None:
        issue.save(created_by_id=author.id)
    return issue


def _add_related_rows(issue, workspace, project, user):
    labels = [Label.objects.create(name=f"label-{i}", project=project, workspace=workspace) for i in range(3)]
    for label in labels:
        IssueLabel.objects.create(issue=issue, label=label, project=project, workspace=workspace)
    extra_users = []
    for i in range(2):
        other = User.objects.create(
            email=f"assignee-{i}-{issue.id}@plane.so",
            username=f"assignee_{i}_{issue.id.hex[:8]}",
            first_name="Assignee",
            last_name=str(i),
        )
        extra_users.append(other)
        IssueAssignee.objects.create(issue=issue, assignee=other, project=project, workspace=workspace)
    for other in extra_users + [user]:
        IssueReaction.objects.create(issue=issue, actor=other, reaction="+1", project=project, workspace=workspace)
    for i in range(2):
        IssueLink.objects.create(
            issue=issue,
            title=f"link-{i}",
            url=f"https://example.com/{i}",
            project=project,
            workspace=workspace,
        )
    for i in range(2):
        FileAsset.objects.create(
            asset=f"{workspace.id}/attachment-{i}.txt",
            attributes={"name": f"attachment-{i}.txt"},
            issue=issue,
            project=project,
            workspace=workspace,
            entity_type=FileAsset.EntityTypeContext.ISSUE_ATTACHMENT,
        )
    IssueSubscriber.objects.create(issue=issue, subscriber=user, project=project, workspace=workspace)
    return labels


@pytest.mark.contract
class TestWorkItemHotPathQueries:
    @pytest.mark.django_db
    def test_identifier_detail_query_count_constant(
        self, session_client, workspace, project, state, create_user, no_bgtasks
    ):
        issue = _make_issue("Ticket", workspace, project, state)
        labels = _add_related_rows(issue, workspace, project, create_user)

        base_url = f"/api/workspaces/{workspace.slug}/work-items/HOT-{issue.sequence_id}/"
        response, base_queries = _query_count(session_client, base_url)
        assert response.status_code == status.HTTP_200_OK
        assert base_queries <= 3
        assert set(response.data["label_ids"]) == {str(label.id) for label in labels}
        assert response.data["is_subscribed"] is True
        assert response.data["description_html"] is not None
        assert response.data["module_ids"] == []

        expand = "issue_reactions,issue_attachments,issue_link,parent"
        response, expanded_queries = _query_count(session_client, base_url, {"expand": expand})
        assert response.status_code == status.HTTP_200_OK
        assert expanded_queries <= 6
        assert len(response.data["issue_reactions"]) == 3
        assert len(response.data["issue_link"]) == 2
        assert len(response.data["issue_attachments"]) == 2
        assert all(reaction["display_name"] for reaction in response.data["issue_reactions"])

    @pytest.mark.django_db
    def test_issue_retrieve_query_count_constant(
        self, session_client, workspace, project, state, create_user, no_bgtasks
    ):
        issue = _make_issue("Ticket", workspace, project, state, author=create_user)
        _add_related_rows(issue, workspace, project, create_user)

        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{issue.id}/"
        response, base_queries = _query_count(session_client, url)
        assert response.status_code == status.HTTP_200_OK
        assert base_queries <= 3

        expand = "issue_reactions,issue_attachments,issue_link,parent"
        response, expanded_queries = _query_count(session_client, url, {"expand": expand})
        assert response.status_code == status.HTTP_200_OK
        assert expanded_queries <= 6
        assert len(response.data["issue_reactions"]) == 3
        assert len(response.data["issue_link"]) == 2
        assert len(response.data["issue_attachments"]) == 2

    @pytest.mark.django_db
    def test_issue_relation_list_query_count_and_buckets(self, session_client, workspace, project, state):
        target = _make_issue("Target", workspace, project, state)
        related = [_make_issue(f"Related {i}", workspace, project, state) for i in range(8)]
        # Directional buckets mirror the stored relation_type conventions.
        IssueRelation.objects.create(
            issue=related[0], related_issue=target, relation_type="blocked_by", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=target, related_issue=related[1], relation_type="relates_to", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=related[2], related_issue=target, relation_type="start_before", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=target, related_issue=related[3], relation_type="start_before", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=related[4], related_issue=target, relation_type="finish_before", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=target, related_issue=related[5], relation_type="finish_before", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=related[6], related_issue=target, relation_type="implemented_by", project=project, workspace=workspace
        )
        IssueRelation.objects.create(
            issue=target, related_issue=related[7], relation_type="implemented_by", project=project, workspace=workspace
        )

        url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{target.id}/issue-relation/"
        response, query_count = _query_count(session_client, url)
        assert response.status_code == status.HTTP_200_OK
        assert query_count <= 3

        def ids(bucket):
            return [str(row["id"]) for row in response.data[bucket]]

        assert ids("blocking") == [str(related[0].id)]
        assert ids("relates_to") == [str(related[1].id)]
        assert ids("start_after") == [str(related[2].id)]
        assert ids("start_before") == [str(related[3].id)]
        assert ids("finish_after") == [str(related[4].id)]
        assert ids("finish_before") == [str(related[5].id)]
        assert ids("implements") == [str(related[6].id)]
        assert ids("implemented_by") == [str(related[7].id)]
        assert all(row["relation_type"] == "start_after" for row in response.data["start_after"])

    @pytest.mark.django_db
    def test_comment_and_activity_query_count_constant(
        self, session_client, workspace, project, state, create_user, no_bgtasks
    ):
        issue = _make_issue("Ticket", workspace, project, state)
        other = User.objects.create(
            email=f"commenter-{issue.id}@plane.so",
            username=f"commenter_{issue.id.hex[:8]}",
            first_name="Commenter",
            last_name="User",
        )
        for i in range(5):
            IssueComment.objects.create(
                issue=issue,
                comment_html=f"<p>comment {i}</p>",
                project=project,
                workspace=workspace,
                actor=create_user if i % 2 == 0 else other,
            )

        comments_url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{issue.id}/comments/"
        response, comments_queries = _query_count(session_client, comments_url)
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 5
        assert comments_queries <= 2

        history_url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{issue.id}/history/"
        response, comment_history_queries = _query_count(
            session_client, history_url, {"activity_type": "issue-comment"}
        )
        assert response.status_code == status.HTTP_200_OK
        assert len(response.data) == 5
        assert comment_history_queries <= 3

        response, property_history_queries = _query_count(
            session_client, history_url, {"activity_type": "issue-property"}
        )
        assert response.status_code == status.HTTP_200_OK
        assert property_history_queries <= 2

    @pytest.mark.django_db
    def test_board_list_query_counts_and_pagination(self, session_client, workspace, project, state, no_bgtasks):
        second_state = State.objects.create(
            name="Done", project=project, workspace=workspace, group="completed"
        )
        for i in range(3):
            _make_issue(f"Todo {i}", workspace, project, state)
        for i in range(2):
            _make_issue(f"Done {i}", workspace, project, second_state)

        issues_url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/"

        response, grouped_queries = _query_count(
            session_client, issues_url, {"group_by": "state", "per_page": 2}
        )
        assert response.status_code == status.HTTP_200_OK
        assert grouped_queries <= 6
        assert response.data["total_count"] == 5
        assert response.data["next_page_results"] is True
        assert response.data["total_pages"] == 2
        state_groups = response.data["results"]
        assert len(state_groups[str(state.id)]["results"]) == 2
        assert state_groups[str(state.id)]["total_results"] == 3
        assert len(state_groups[str(second_state.id)]["results"]) == 2
        assert state_groups[str(second_state.id)]["total_results"] == 2

        next_cursor = response.data["next_cursor"]
        response, grouped_page_2_queries = _query_count(
            session_client, issues_url, {"group_by": "state", "per_page": 2, "cursor": next_cursor}
        )
        assert response.status_code == status.HTTP_200_OK
        assert grouped_page_2_queries <= 6
        assert response.data["next_page_results"] is False
        assert response.data["prev_page_results"] is True
        assert len(response.data["results"][str(state.id)]["results"]) == 1

        response, ungrouped_queries = _query_count(session_client, issues_url, {"per_page": 2})
        assert response.status_code == status.HTTP_200_OK
        assert ungrouped_queries <= 5
        assert response.data["total_count"] == 5
        assert response.data["next_page_results"] is True
        assert len(response.data["results"]) == 2

        response, sub_grouped_queries = _query_count(
            session_client, issues_url, {"group_by": "state", "sub_group_by": "priority", "per_page": 10}
        )
        assert response.status_code == status.HTTP_200_OK
        assert sub_grouped_queries <= 8
        assert response.data["total_count"] == 5

    @pytest.mark.django_db
    def test_guest_and_non_member_permissions(self, api_client, workspace, project, state, create_user, no_bgtasks):
        foreign_issue = _make_issue("Foreign", workspace, project, state, author=create_user)
        guest = User.objects.create(
            email=f"guest-{foreign_issue.id}@plane.so",
            username=f"guest_{foreign_issue.id.hex[:8]}",
            first_name="Guest",
            last_name="User",
        )
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5)
        ProjectMember.objects.create(project=project, member=guest, workspace=workspace, role=5)

        guest_client = type(api_client)()
        guest_client.force_authenticate(user=guest)
        detail_url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{foreign_issue.id}/"
        response = guest_client.get(detail_url)
        assert response.status_code == status.HTTP_403_FORBIDDEN
        identifier_url = f"/api/workspaces/{workspace.slug}/work-items/HOT-{foreign_issue.sequence_id}/"
        response = guest_client.get(identifier_url)
        assert response.status_code == status.HTTP_403_FORBIDDEN

        own_issue = _make_issue("Own", workspace, project, state, author=guest)
        own_detail_url = f"/api/workspaces/{workspace.slug}/projects/{project.id}/issues/{own_issue.id}/"
        response, own_queries = _query_count(guest_client, own_detail_url)
        assert response.status_code == status.HTTP_200_OK
        assert own_queries <= 3
