# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import hashlib
import hmac
import json
from datetime import timedelta
from unittest.mock import patch
from uuid import uuid4

import pytest
import requests
from django.db import connection
from django.test.utils import CaptureQueriesContext
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient

from plane.db.models import (
    GithubBranch,
    GithubCheckRun,
    GithubCommit,
    GithubDeployment,
    GithubProjectConfig,
    GithubPullRequest,
    GithubRepositoryLink,
    Issue,
    IssueStatusTransition,
    Project,
    ProjectMember,
    State,
    User,
    WorkspaceMember,
)
from plane.license.utils.encryption import decrypt_data, encrypt_data


class FakeResponse:
    def __init__(self, status_code=200, data=None, headers=None):
        self.status_code = status_code
        self._data = {} if data is None else data
        self.headers = headers or {}

    def json(self):
        if isinstance(self._data, Exception):
            raise self._data
        return self._data


def _client_for(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def _sign(secret, body):
    return "sha256=" + hmac.new(secret.encode("utf-8"), body, hashlib.sha256).hexdigest()


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="GitHub Project",
        identifier="GIT",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, workspace=workspace, role=20)
    return project


@pytest.fixture
def states(db, workspace, project):
    return {
        "backlog": State.objects.create(
            name="Backlog", project=project, workspace=workspace, group="backlog", default=True
        ),
        "in_progress": State.objects.create(
            name="In Progress", project=project, workspace=workspace, group="started"
        ),
        "in_review": State.objects.create(
            name="In Review", project=project, workspace=workspace, group="started"
        ),
        "done": State.objects.create(
            name="Done", project=project, workspace=workspace, group="completed"
        ),
        "cancelled": State.objects.create(
            name="Cancelled", project=project, workspace=workspace, group="cancelled"
        ),
    }


@pytest.fixture
def issue(db, workspace, project, states, create_user):
    issue = Issue(
        name="Fix login flow",
        workspace=workspace,
        project=project,
        state=states["backlog"],
    )
    issue.save(created_by_id=create_user.id)
    return issue


@pytest.fixture
def config(db, workspace, project):
    return GithubProjectConfig.objects.create(
        project=project,
        workspace=workspace,
        access_token=encrypt_data("ghp_secret_token_value_1234"),
        github_login="octocat",
        github_name="The Octocat",
        github_avatar_url="https://avatars.githubusercontent.com/u/1",
        webhook_secret="test-webhook-secret",
    )


@pytest.fixture
def repo_link(db, workspace, project, config):
    return GithubRepositoryLink.objects.create(
        project=project,
        workspace=workspace,
        integration=config,
        repo_id=12345,
        owner="acme",
        name="widgets",
        full_name="acme/widgets",
        html_url="https://github.com/acme/widgets",
        default_branch="main",
        webhook_active=True,
        webhook_id=555,
    )


def _project_base(workspace, project):
    return f"/api/workspaces/{workspace.slug}/projects/{project.id}"


def _issue_base(workspace, project, issue):
    return f"{_project_base(workspace, project)}/issues/{issue.id}"


def _post_webhook(client, config, event, payload, secret=None, signature=None):
    body = json.dumps(payload).encode("utf-8")
    headers = {"HTTP_X_GITHUB_EVENT": event}
    if signature is not None:
        headers["HTTP_X_HUB_SIGNATURE_256"] = signature
    elif secret is not None:
        headers["HTTP_X_HUB_SIGNATURE_256"] = _sign(secret, body)
    return client.post(
        f"/api/integrations/github/webhook/{config.id}/",
        data=body,
        content_type="application/json",
        **headers,
    )


def _pr_payload(number=7, title="GIT-1 Fix login flow", state="open", merged=False, draft=False):
    payload = {
        "number": number,
        "node_id": f"PR_node_{number}",
        "title": title,
        "body": "Implements GIT-1",
        "state": state,
        "draft": draft,
        "merged": merged,
        "html_url": f"https://github.com/acme/widgets/pull/{number}",
        "user": {"login": "octocat", "avatar_url": "https://avatars.githubusercontent.com/u/1"},
        "head": {"ref": "GIT-1-fix-login", "sha": "a" * 40},
        "base": {"ref": "main", "sha": "0" * 40},
        "commits": 2,
        "additions": 10,
        "deletions": 3,
        "changed_files": 2,
        "created_at": "2026-01-01T10:00:00Z",
        "updated_at": "2026-01-02T10:00:00Z",
        "merged_at": "2026-01-02T10:00:00Z" if merged else None,
        "closed_at": "2026-01-02T10:00:00Z" if state == "closed" else None,
        "requested_reviewers": [],
    }
    return payload


@pytest.mark.contract
class TestGithubIntegrationManagement:
    @pytest.mark.django_db
    def test_connect_verifies_encrypts_and_masks_token(self, session_client, project, db):
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(
                200,
                {
                    "login": "octocat",
                    "name": "The Octocat",
                    "avatar_url": "https://avatars.githubusercontent.com/u/1",
                },
            )
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/connect/",
                {"token": "ghp_abcdefghijklmnop1234"},
                format="json",
            )

        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["connected"] is True
        assert data["account"]["login"] == "octocat"
        assert data["token_masked"] == "ghp_••••1234"
        assert "ghp_abcdefghijklmnop1234" not in response.content.decode()
        assert data["webhook_secret"]
        config_id = GithubProjectConfig.objects.get(project=project).id
        assert data["webhook_endpoint"].endswith(f"/api/integrations/github/webhook/{config_id}/")
        config = GithubProjectConfig.objects.get(project=project)
        assert config.access_token != "ghp_abcdefghijklmnop1234"
        assert decrypt_data(config.access_token) == "ghp_abcdefghijklmnop1234"
        assert config.github_name == "The Octocat"
        assert config.last_verified_at is not None

    @pytest.mark.django_db
    def test_connect_invalid_token_returns_400_without_echo(self, session_client, project, db):
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(401, {"message": "Bad credentials"})
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/connect/",
                {"token": "ghp_bad_token_9999"},
                format="json",
            )
        assert response.status_code == status.HTTP_400_BAD_REQUEST
        assert response.json() == {"error": "GitHub token is invalid or expired."}
        assert "ghp_bad_token_9999" not in response.content.decode()

    @pytest.mark.django_db
    def test_connect_network_error_returns_502(self, session_client, project, db):
        with patch("requests.request", side_effect=requests.ConnectionError("boom")):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/connect/",
                {"token": "ghp_abcdefghijklmnop1234"},
                format="json",
            )
        assert response.status_code == status.HTTP_502_BAD_GATEWAY
        assert "Unable to reach GitHub" in response.json()["error"]

    @pytest.mark.django_db
    def test_get_management_payload_masks_token_and_lists_states(
        self, session_client, project, states, repo_link
    ):
        response = session_client.get(f"{_project_base(project.workspace, project)}/github/")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["connected"] is True
        assert data["token_masked"] == "ghp_••••1234"
        assert data["account"] == {
            "login": "octocat",
            "name": "The Octocat",
            "avatar_url": "https://avatars.githubusercontent.com/u/1",
        }
        assert len(data["repositories"]) == 1
        assert data["repositories"][0]["webhook_active"] is True
        assert data["repositories"][0]["webhook_url"].endswith(f"/webhook/{repo_link.integration_id}/")
        assert {state["group"] for state in data["available_states"]} == {
            "backlog",
            "started",
            "completed",
            "cancelled",
        }
        assert data["automation"]["branch_template"] == "{key}-{slug}"
        assert "ghp_secret_token_value_1234" not in response.content.decode()

    @pytest.mark.django_db
    def test_management_endpoints_require_project_admin(self, project, db, workspace):
        member = User.objects.create(
            email="member@plane.so", username="member", first_name="M", last_name="U"
        )
        member.set_password("pw")
        member.save()
        WorkspaceMember.objects.create(workspace=workspace, member=member, role=15)
        ProjectMember.objects.create(project=project, member=member, workspace=workspace, role=15)
        client = _client_for(member)
        response = client.get(f"{_project_base(workspace, project)}/github/")
        assert response.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_link_repository_creates_webhook_and_syncs(self, session_client, project, config, db):
        calls = []

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            calls.append((method, url, json))
            if method == "GET" and url.endswith("/repos/acme/widgets"):
                return FakeResponse(
                    200,
                    {
                        "id": 12345,
                        "name": "widgets",
                        "full_name": "acme/widgets",
                        "html_url": "https://github.com/acme/widgets",
                        "default_branch": "main",
                        "owner": {"login": "acme"},
                        "private": False,
                    },
                )
            if method == "POST" and url.endswith("/repos/acme/widgets/hooks"):
                return FakeResponse(201, {"id": 777})
            raise AssertionError(f"Unexpected request {method} {url}")

        sync_stats = {
            "pull_requests": 0,
            "commits": 0,
            "branches": 0,
            "checks": 0,
            "error": None,
        }
        with patch("requests.request", side_effect=fake_request), patch(
            "plane.app.views.github.sync_repository", return_value=sync_stats
        ) as mock_sync:
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/repositories/",
                {"owner": "acme", "name": "widgets"},
                format="json",
            )

        assert response.status_code == status.HTTP_201_CREATED
        data = response.json()
        assert data["webhook_error"] is None
        assert data["manual_webhook"] is None
        assert data["repository"]["webhook_id"] == 777
        assert data["repository"]["webhook_active"] is True
        link = GithubRepositoryLink.objects.get(project=project, repo_id=12345)
        assert link.webhook_active is True
        hook_call = [call for call in calls if call[0] == "POST"][0]
        assert hook_call[2]["name"] == "web"
        assert hook_call[2]["config"]["secret"] == config.webhook_secret
        assert hook_call[2]["config"]["url"].endswith(f"/webhook/{config.id}/")
        assert "pull_request_review" in hook_call[2]["events"]
        mock_sync.assert_called_once()

    @pytest.mark.django_db
    def test_link_repository_webhook_failure_returns_manual_fallback(
        self, session_client, project, config, db
    ):
        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            if method == "GET" and url.endswith("/repos/acme/widgets"):
                return FakeResponse(
                    200,
                    {
                        "id": 12345,
                        "name": "widgets",
                        "full_name": "acme/widgets",
                        "html_url": "https://github.com/acme/widgets",
                        "default_branch": "main",
                        "owner": {"login": "acme"},
                    },
                )
            if method == "POST" and url.endswith("/hooks"):
                return FakeResponse(403, {"message": "Resource not accessible by integration"})
            raise AssertionError(f"Unexpected request {method} {url}")

        sync_stats = {
            "pull_requests": 0,
            "commits": 0,
            "branches": 0,
            "checks": 0,
            "error": None,
        }
        with patch("requests.request", side_effect=fake_request), patch(
            "plane.app.views.github.sync_repository", return_value=sync_stats
        ):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/repositories/",
                {"owner": "acme", "name": "widgets"},
                format="json",
            )

        assert response.status_code == status.HTTP_201_CREATED
        data = response.json()
        assert data["webhook_error"]
        assert data["manual_webhook"]["secret"] == config.webhook_secret
        assert data["manual_webhook"]["endpoint"].endswith(f"/webhook/{config.id}/")
        assert "push" in data["manual_webhook"]["events"]
        link = GithubRepositoryLink.objects.get(project=project)
        assert link.webhook_active is False
        assert link.last_error

    @pytest.mark.django_db
    def test_repository_list_filters_and_marks_linked(self, session_client, project, repo_link):
        repos = [
            {
                "id": 12345,
                "name": "widgets",
                "full_name": "acme/widgets",
                "html_url": "https://github.com/acme/widgets",
                "default_branch": "main",
                "owner": {"login": "acme"},
                "private": True,
                "description": "existing",
            },
            {
                "id": 222,
                "name": "gadgets",
                "full_name": "acme/gadgets",
                "html_url": "https://github.com/acme/gadgets",
                "default_branch": "main",
                "owner": {"login": "acme"},
                "private": False,
                "description": None,
            },
        ]
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(200, repos)
            response = session_client.get(
                f"{_project_base(project.workspace, project)}/github/repositories/?q=GAD"
            )
        assert response.status_code == status.HTTP_200_OK
        data = response.json()["repositories"]
        assert len(data) == 1
        assert data[0]["name"] == "gadgets"
        assert data[0]["already_linked"] is False

        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(200, repos)
            response = session_client.get(
                f"{_project_base(project.workspace, project)}/github/repositories/"
            )
        data = response.json()["repositories"]
        assert [repo["name"] for repo in data] == ["widgets", "gadgets"]
        assert data[0]["already_linked"] is True

    @pytest.mark.django_db
    def test_repository_list_requires_connection(self, session_client, project):
        response = session_client.get(
            f"{_project_base(project.workspace, project)}/github/repositories/"
        )
        assert response.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_delete_repository_link_deletes_webhook_and_cascades(
        self, session_client, project, repo_link, db
    ):
        GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=1,
            title="PR",
            state="open",
            html_url="https://github.com/acme/widgets/pull/1",
        )
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(204)
            response = session_client.delete(
                f"{_project_base(project.workspace, project)}/github/repositories/{repo_link.id}/"
            )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert not GithubRepositoryLink.objects.filter(id=repo_link.id).exists()
        assert not GithubPullRequest.all_objects.filter(repository_id=repo_link.id).exists()
        assert mock_request.call_args.args[0] == "DELETE"

    @pytest.mark.django_db
    def test_patch_automation_validation_and_update(
        self, session_client, project, states, config
    ):
        base = f"{_project_base(project.workspace, project)}/github/"
        bad_state = session_client.patch(
            base,
            {"automation": {"on_pr_open_state_id": str(uuid4())}},
            format="json",
        )
        assert bad_state.status_code == status.HTTP_400_BAD_REQUEST

        bad_template = session_client.patch(
            base,
            {"automation": {"branch_template": "feature-{slug}"}},
            format="json",
        )
        assert bad_template.status_code == status.HTTP_400_BAD_REQUEST

        bad_token = session_client.patch(
            base,
            {"automation": {"branch_template": "{key}-{owner}"}},
            format="json",
        )
        assert bad_token.status_code == status.HTTP_400_BAD_REQUEST

        bad_bool = session_client.patch(
            base,
            {"automation": {"smart_commands_enabled": "yes"}},
            format="json",
        )
        assert bad_bool.status_code == status.HTTP_400_BAD_REQUEST

        response = session_client.patch(
            base,
            {
                "automation": {
                    "on_pr_open_state_id": str(states["in_review"].id),
                    "on_pr_merge_state_id": str(states["done"].id),
                    "smart_commands_enabled": False,
                    "branch_template": "{key}-{title}",
                }
            },
            format="json",
        )
        assert response.status_code == status.HTTP_200_OK
        automation = response.json()["automation"]
        assert automation["on_pr_open_state_id"] == str(states["in_review"].id)
        assert automation["on_pr_merge_state_id"] == str(states["done"].id)
        assert automation["on_pr_close_state_id"] is None
        assert automation["smart_commands_enabled"] is False
        assert automation["branch_template"] == "{key}-{title}"
        config.refresh_from_db()
        assert config.automation_config["on_pr_open_state_id"] == str(states["in_review"].id)

    @pytest.mark.django_db
    def test_disconnect_deletes_webhooks_and_cascades(self, session_client, project, repo_link, db):
        second = GithubRepositoryLink.objects.create(
            project=project,
            workspace=project.workspace,
            integration=repo_link.integration,
            repo_id=999,
            owner="acme",
            name="gadgets",
            full_name="acme/gadgets",
            html_url="https://github.com/acme/gadgets",
            webhook_id=888,
            webhook_active=True,
        )
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=1,
            title="PR",
            state="open",
            html_url="https://github.com/acme/widgets/pull/1",
        )
        GithubBranch.objects.create(
            project=project,
            workspace=project.workspace,
            repository=second,
            name="main",
            head_sha="a" * 40,
        )

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            assert method == "DELETE"
            if url.endswith("/hooks/555"):
                return FakeResponse(500, {"message": "boom"})
            if url.endswith("/hooks/888"):
                return FakeResponse(204)
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request) as mock_request:
            response = session_client.delete(f"{_project_base(project.workspace, project)}/github/")

        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert mock_request.call_count == 2
        assert not GithubProjectConfig.all_objects.filter(project=project).exists()
        assert not GithubRepositoryLink.all_objects.filter(project=project).exists()
        assert not GithubPullRequest.all_objects.filter(id=pr.id).exists()
        assert not GithubBranch.all_objects.filter(project=project).exists()


@pytest.mark.contract
class TestGithubWebhook:
    @pytest.mark.django_db
    def test_signature_rejects_missing_and_invalid(self, api_client, config):
        payload = {"zen": "hi"}
        missing = _post_webhook(api_client, config, "ping", payload)
        assert missing.status_code == status.HTTP_403_FORBIDDEN
        invalid = _post_webhook(api_client, config, "ping", payload, signature="sha256=deadbeef")
        assert invalid.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_unknown_config_returns_404(self, api_client, db):
        response = _post_webhook(api_client, type("C", (), {"id": uuid4()})(), "ping", {})
        assert response.status_code == status.HTTP_404_NOT_FOUND

    @pytest.mark.django_db
    def test_ping_and_unhandled_event_return_ok(self, api_client, config):
        response = _post_webhook(
            api_client, config, "ping", {"zen": "hi"}, secret=config.webhook_secret
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {"ok": True}

        response = _post_webhook(
            api_client, config, "repository", {"action": "created"}, secret=config.webhook_secret
        )
        assert response.status_code == status.HTTP_200_OK

    @pytest.mark.django_db
    def test_push_discovers_commits_branch_and_smart_commit_transition(
        self, api_client, project, config, repo_link, states, issue
    ):
        sha = "a" * 40
        payload = {
            "ref": "refs/heads/feature",
            "after": sha,
            "repository": {"id": 12345, "full_name": "acme/widgets"},
            "commits": [
                {
                    "id": sha,
                    "message": f"Fix login flow GIT-{issue.sequence_id} #start",
                    "author": {"name": "Octo", "email": "octo@example.com", "username": "octocat"},
                    "timestamp": "2026-01-02T10:00:00Z",
                    "url": f"https://github.com/acme/widgets/commit/{sha}",
                }
            ],
        }
        response = _post_webhook(api_client, config, "push", payload, secret=config.webhook_secret)
        assert response.status_code == status.HTTP_200_OK

        commit = GithubCommit.objects.get(repository=repo_link, sha=sha)
        assert issue in commit.issues.all()
        assert commit.author_email == "octo@example.com"
        assert commit.branch == "feature"
        branch = GithubBranch.objects.get(repository=repo_link, name="feature")
        assert branch.head_sha == sha
        issue.refresh_from_db()
        assert issue.state_id == states["in_progress"].id
        assert issue.completed_at is None
        transition = IssueStatusTransition.objects.filter(
            issue=issue, from_state=states["backlog"], to_state=states["in_progress"]
        ).first()
        assert transition is not None
        assert transition.source == "individual"

    @pytest.mark.django_db
    def test_pull_request_opened_and_merged_transitions(
        self, api_client, project, config, repo_link, states, issue
    ):
        config.automation_config = {
            **config.automation_config,
            "on_pr_open_state_id": str(states["in_review"].id),
            "on_pr_merge_state_id": str(states["done"].id),
            "on_pr_close_state_id": str(states["cancelled"].id),
        }
        config.save()

        opened = {
            "action": "opened",
            "repository": {"id": 12345, "full_name": "acme/widgets"},
            "pull_request": _pr_payload(number=7, title=f"GIT-{issue.sequence_id} Fix login flow"),
        }
        response = _post_webhook(
            api_client, config, "pull_request", opened, secret=config.webhook_secret
        )
        assert response.status_code == status.HTTP_200_OK
        pr = GithubPullRequest.objects.get(repository=repo_link, number=7)
        assert pr.state == "open"
        assert issue in pr.issues.all()
        issue.refresh_from_db()
        assert issue.state_id == states["in_review"].id

        merged_pr = _pr_payload(
            number=7,
            title=f"GIT-{issue.sequence_id} Fix login flow",
            state="closed",
            merged=True,
        )
        merged_pr["merged_at"] = "2026-01-03T10:00:00Z"
        merged_pr["closed_at"] = "2026-01-03T10:00:00Z"
        response = _post_webhook(
            api_client,
            config,
            "pull_request",
            {"action": "closed", "repository": {"id": 12345}, "pull_request": merged_pr},
            secret=config.webhook_secret,
        )
        assert response.status_code == status.HTTP_200_OK
        pr.refresh_from_db()
        assert pr.state == "merged"
        assert pr.merged is True
        assert pr.merged_at is not None
        issue.refresh_from_db()
        assert issue.state_id == states["done"].id
        assert issue.completed_at is not None

    @pytest.mark.django_db
    def test_pull_request_closed_not_merged_uses_close_state(
        self, api_client, project, config, repo_link, states, issue
    ):
        config.automation_config = {
            **config.automation_config,
            "on_pr_close_state_id": str(states["cancelled"].id),
        }
        config.save()
        closed_pr = _pr_payload(
            number=8,
            title=f"GIT-{issue.sequence_id} Fix login flow",
            state="closed",
            merged=False,
        )
        _post_webhook(
            api_client,
            config,
            "pull_request",
            {"action": "closed", "repository": {"id": 12345}, "pull_request": closed_pr},
            secret=config.webhook_secret,
        )
        issue.refresh_from_db()
        assert issue.state_id == states["cancelled"].id

    @pytest.mark.django_db
    def test_pull_request_review_decision_from_github_and_fallback(
        self, api_client, project, config, repo_link, issue
    ):
        pr_payload = _pr_payload(number=9, title=f"GIT-{issue.sequence_id}")
        _post_webhook(
            api_client,
            config,
            "pull_request",
            {"action": "opened", "repository": {"id": 12345}, "pull_request": pr_payload},
            secret=config.webhook_secret,
        )
        review = {
            "state": "approved",
            "user": {"login": "reviewer"},
            "submitted_at": "2026-01-03T10:00:00Z",
            "html_url": "https://github.com/acme/widgets/pull/9#pullrequestreview-1",
            "body": "LGTM",
        }
        review_event = {
            "action": "submitted",
            "repository": {"id": 12345},
            "pull_request": pr_payload,
            "review": review,
        }
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(200, [review])
            response = _post_webhook(
                api_client,
                config,
                "pull_request_review",
                review_event,
                secret=config.webhook_secret,
            )
        assert response.status_code == status.HTTP_200_OK
        pr = GithubPullRequest.objects.get(repository=repo_link, number=9)
        assert pr.review_decision == "approved"
        assert "reviewer" in pr.reviews

        changes_review = {**review, "state": "CHANGES_REQUESTED", "user": {"login": "reviewer"}}
        with patch("requests.request") as mock_request:
            mock_request.return_value = FakeResponse(500, {"message": "boom"})
            _post_webhook(
                api_client,
                config,
                "pull_request_review",
                {**review_event, "review": changes_review},
                secret=config.webhook_secret,
            )
        pr.refresh_from_db()
        assert pr.review_decision == "changes_requested"

    @pytest.mark.django_db
    def test_check_run_upsert_and_aggregation(self, api_client, project, config, repo_link, issue):
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=10,
            title=f"GIT-{issue.sequence_id} PR",
            state="open",
            html_url="https://github.com/acme/widgets/pull/10",
        )
        pr.issues.add(issue)
        check_event = {
            "action": "completed",
            "repository": {"id": 12345},
            "check_run": {
                "id": 9001,
                "name": "CI / tests",
                "status": "completed",
                "conclusion": "failure",
                "html_url": "https://github.com/acme/widgets/runs/9001",
                "head_sha": "a" * 40,
                "started_at": "2026-01-03T10:00:00Z",
                "completed_at": "2026-01-03T10:05:00Z",
                "pull_requests": [{"number": 10}],
                "output": {"title": "failed"},
            },
        }
        _post_webhook(api_client, config, "check_run", check_event, secret=config.webhook_secret)
        pr.refresh_from_db()
        assert pr.checks_status == "failure"
        assert pr.checks_summary["failure"] == 1
        check_run = GithubCheckRun.objects.get(repository=repo_link, source="check_run", github_id=9001)
        assert check_run.pull_request_id == pr.id

        success_event = {
            **check_event,
            "check_run": {**check_event["check_run"], "status": "completed", "conclusion": "success"},
        }
        _post_webhook(api_client, config, "check_run", success_event, secret=config.webhook_secret)
        pr.refresh_from_db()
        assert pr.checks_status == "success"

        pending_event = {
            **check_event,
            "check_run": {
                **check_event["check_run"],
                "id": 9002,
                "name": "CI / build",
                "status": "in_progress",
                "conclusion": None,
            },
        }
        _post_webhook(api_client, config, "check_run", pending_event, secret=config.webhook_secret)
        pr.refresh_from_db()
        assert pr.checks_status == "pending"

    @pytest.mark.django_db
    def test_deployment_status_links_issue_and_pr(
        self, api_client, project, config, repo_link, issue
    ):
        sha = "b" * 40
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=11,
            title=f"GIT-{issue.sequence_id} PR",
            state="open",
            head_ref="GIT-deploy",
            html_url="https://github.com/acme/widgets/pull/11",
        )
        GithubBranch.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            name="GIT-deploy",
            head_sha=sha,
        )
        commit = GithubCommit.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            sha=sha,
            message=f"GIT-{issue.sequence_id} deploy",
        )
        commit.issues.add(issue)
        payload = {
            "action": "created",
            "repository": {"id": 12345},
            "deployment": {
                "id": 42,
                "sha": sha,
                "ref": f"GIT-{issue.sequence_id}-deploy",
                "environment": "production",
                "description": "deploy",
                "html_url": "",
            },
            "deployment_status": {
                "state": "success",
                "environment": "production",
                "description": "Deployed",
                "target_url": "https://acme.example.com/app",
                "environment_url": "https://acme.example.com",
            },
        }
        response = _post_webhook(
            api_client, config, "deployment_status", payload, secret=config.webhook_secret
        )
        assert response.status_code == status.HTTP_200_OK
        deployment = GithubDeployment.objects.get(repository=repo_link, github_id=42)
        assert deployment.state == "success"
        assert deployment.environment == "production"
        assert deployment.html_url == "https://acme.example.com/app"
        assert deployment.pull_request_id == pr.id
        assert issue in deployment.issues.all()

    @pytest.mark.django_db
    def test_create_branch_event_links_issue(self, api_client, project, config, repo_link, issue):
        payload = {
            "ref": f"GIT-{issue.sequence_id}-new-branch",
            "ref_type": "branch",
            "repository": {"id": 12345},
        }
        response = _post_webhook(
            api_client, config, "create", payload, secret=config.webhook_secret
        )
        assert response.status_code == status.HTTP_200_OK
        branch = GithubBranch.objects.get(repository=repo_link, name=f"GIT-{issue.sequence_id}-new-branch")
        assert issue in branch.issues.all()
        assert branch.is_default is False


@pytest.mark.contract
class TestIssueGithubDevelopment:
    @pytest.mark.django_db
    def test_issue_development_payload_shape_and_summary(
        self, session_client, project, config, repo_link, issue, states
    ):
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=7,
            title="PR one",
            state="open",
            html_url="https://github.com/acme/widgets/pull/7",
            additions=10,
            deletions=2,
            changed_files=3,
            commits_count=2,
            checks_status="success",
            github_updated_at=timezone.now(),
        )
        pr.issues.add(issue)
        GithubCheckRun.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            github_id=1,
            name="CI",
            status="completed",
            conclusion="success",
            pull_request=pr,
        )
        commit = GithubCommit.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            sha="c" * 40,
            message=f"GIT-{issue.sequence_id} work",
            committed_at=timezone.now(),
        )
        commit.issues.add(issue)
        branch = GithubBranch.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            name="GIT-feature",
            head_sha="c" * 40,
        )
        branch.issues.add(issue)
        deployment = GithubDeployment.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            github_id=77,
            environment="staging",
            state="success",
            sha="c" * 40,
            ref="GIT-feature",
            pull_request=pr,
        )
        deployment.issues.add(issue)

        response = session_client.get(
            f"{_issue_base(project.workspace, project, issue)}/github/"
        )
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["integration_connected"] is True
        assert len(data["pull_requests"]) == 1
        pr_data = data["pull_requests"][0]
        assert set(pr_data.keys()) == {
            "id",
            "number",
            "title",
            "state",
            "is_draft",
            "merged",
            "html_url",
            "author_login",
            "author_avatar_url",
            "head_ref",
            "base_ref",
            "repository",
            "commits_count",
            "additions",
            "deletions",
            "changed_files",
            "review_decision",
            "checks_status",
            "checks",
            "deployments",
            "github_created_at",
            "github_updated_at",
            "merged_at",
            "closed_at",
        }
        assert pr_data["repository"] == {
            "id": str(repo_link.id),
            "full_name": "acme/widgets",
            "html_url": "https://github.com/acme/widgets",
        }
        assert pr_data["checks"][0]["name"] == "CI"
        assert pr_data["deployments"][0]["environment"] == "staging"
        assert data["commits"][0]["short_sha"] == "ccccccc"
        assert data["branches"][0]["name"] == "GIT-feature"
        assert data["deployments"][0]["sha"] == "c" * 40
        assert data["summary"] == {
            "pull_requests": 1,
            "open_pull_requests": 1,
            "merged_pull_requests": 0,
            "checks_status": "success",
            "commits": 1,
            "branches": 1,
            "deployments": 1,
        }

    @pytest.mark.django_db
    def test_issue_development_without_connection_returns_empty(
        self, session_client, project, issue
    ):
        response = session_client.get(
            f"{_issue_base(project.workspace, project, issue)}/github/"
        )
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "integration_connected": False,
            "pull_requests": [],
            "commits": [],
            "branches": [],
            "deployments": [],
            "summary": {
                "pull_requests": 0,
                "open_pull_requests": 0,
                "merged_pull_requests": 0,
                "checks_status": "pending",
                "commits": 0,
                "branches": 0,
                "deployments": 0,
            },
        }

    @pytest.mark.django_db
    def test_issue_development_allows_guest_but_rejects_non_member(
        self, project, issue, db, workspace
    ):
        guest = User.objects.create(
            email="guest@plane.so", username="guest", first_name="G", last_name="U"
        )
        guest.set_password("pw")
        guest.save()
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5)
        ProjectMember.objects.create(project=project, member=guest, workspace=workspace, role=5)
        guest_response = _client_for(guest).get(
            f"{_issue_base(workspace, project, issue)}/github/"
        )
        assert guest_response.status_code == status.HTTP_200_OK

        outsider = User.objects.create(
            email="outsider@plane.so", username="outsider", first_name="O", last_name="U"
        )
        outsider.set_password("pw")
        outsider.save()
        outsider_response = _client_for(outsider).get(
            f"{_issue_base(workspace, project, issue)}/github/"
        )
        assert outsider_response.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_issue_development_issue_must_belong_to_project(
        self, session_client, create_user, project, issue, workspace
    ):
        other_project = Project.objects.create(
            name="Other", identifier="OTH", workspace=workspace
        )
        ProjectMember.objects.create(
            project=other_project, member=create_user, workspace=workspace, role=20
        )
        response = session_client.get(
            f"{_issue_base(workspace, other_project, issue)}/github/"
        )
        assert response.status_code == status.HTTP_404_NOT_FOUND

    @pytest.mark.django_db
    def test_manual_pr_link_validates_repo_and_links_pr(
        self, session_client, project, config, repo_link, issue, states
    ):
        pr_data = _pr_payload(number=123, title=f"GIT-{issue.sequence_id} manual PR")
        pr_data["head"] = {"ref": "feature", "sha": "d" * 40}
        reviews = [{"state": "APPROVED", "user": {"login": "reviewer"}}]

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            if url.endswith("/pulls/123"):
                return FakeResponse(200, pr_data)
            if url.endswith("/pulls/123/reviews"):
                return FakeResponse(200, reviews)
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_issue_base(project.workspace, project, issue)}/github/links/",
                {"url": "https://github.com/acme/widgets/pull/123"},
                format="json",
            )
        assert response.status_code == status.HTTP_201_CREATED
        data = response.json()
        assert data["number"] == 123
        assert data["review_decision"] == "approved"
        pr = GithubPullRequest.objects.get(repository=repo_link, number=123)
        assert issue in pr.issues.all()

        invalid = session_client.post(
            f"{_issue_base(project.workspace, project, issue)}/github/links/",
            {"url": "https://github.com/acme/widgets/issues/1"},
            format="json",
        )
        assert invalid.status_code == status.HTTP_400_BAD_REQUEST

        unlinked = session_client.post(
            f"{_issue_base(project.workspace, project, issue)}/github/links/",
            {"url": "https://github.com/other/repo/pull/5"},
            format="json",
        )
        assert unlinked.status_code == status.HTTP_404_NOT_FOUND

    @pytest.mark.django_db
    def test_delete_issue_links_removes_only_m2m_relation(
        self, session_client, project, config, repo_link, issue
    ):
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=2,
            title="PR",
            state="open",
            html_url="https://github.com/acme/widgets/pull/2",
        )
        pr.issues.add(issue)
        response = session_client.delete(
            f"{_issue_base(project.workspace, project, issue)}/github/links/?kind=pull_request&id={pr.id}"
        )
        assert response.status_code == status.HTTP_204_NO_CONTENT
        assert issue not in pr.issues.all()
        assert GithubPullRequest.objects.filter(id=pr.id).exists()

        missing = session_client.delete(
            f"{_issue_base(project.workspace, project, issue)}/github/links/?kind=pull_request&id={pr.id}"
        )
        assert missing.status_code == status.HTTP_404_NOT_FOUND

        bad_kind = session_client.delete(
            f"{_issue_base(project.workspace, project, issue)}/github/links/?kind=unknown&id={pr.id}"
        )
        assert bad_kind.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_create_branch_from_template_and_conflict(
        self, session_client, project, config, repo_link, issue
    ):
        sha = "e" * 40
        calls = []

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            calls.append((method, url, json))
            if method == "GET" and url.endswith("/git/ref/heads/main"):
                return FakeResponse(200, {"ref": "refs/heads/main", "object": {"sha": sha}})
            if method == "POST" and url.endswith("/git/refs"):
                return FakeResponse(201, {"ref": json["ref"], "object": {"sha": json["sha"]}})
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_issue_base(project.workspace, project, issue)}/github/branches/",
                {},
                format="json",
            )
        assert response.status_code == status.HTTP_201_CREATED
        data = response.json()
        expected_name = f"GIT-{issue.sequence_id}-fix-login-flow"
        assert data["name"] == expected_name
        assert data["head_sha"] == sha
        assert data["repository"]["full_name"] == "acme/widgets"
        branch = GithubBranch.objects.get(repository=repo_link, name=expected_name)
        assert issue in branch.issues.all()
        post_call = [call for call in calls if call[0] == "POST"][0]
        assert post_call[2] == {"ref": f"refs/heads/{expected_name}", "sha": sha}

        def conflict_request(method, url, headers=None, json=None, params=None, timeout=None):
            if method == "GET":
                return FakeResponse(200, {"object": {"sha": sha}})
            return FakeResponse(422, {"message": "Reference already exists"})

        with patch("requests.request", side_effect=conflict_request):
            conflict = session_client.post(
                f"{_issue_base(project.workspace, project, issue)}/github/branches/",
                {"name": expected_name},
                format="json",
            )
        assert conflict.status_code == status.HTTP_409_CONFLICT

        invalid = session_client.post(
            f"{_issue_base(project.workspace, project, issue)}/github/branches/",
            {"name": "bad name..here"},
            format="json",
        )
        assert invalid.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_sync_endpoint_reports_counts(
        self, session_client, project, config, repo_link, issue
    ):
        pr_summary = _pr_payload(number=5, title=f"GIT-{issue.sequence_id} synced")
        pr_summary["head"] = {"ref": "feature", "sha": "f" * 40}
        commit_data = {
            "sha": "f" * 40,
            "html_url": "https://github.com/acme/widgets/commit/" + "f" * 40,
            "commit": {
                "message": f"GIT-{issue.sequence_id} sync commit",
                "author": {"name": "Octo", "email": "octo@example.com", "date": "2026-01-02T10:00:00Z"},
                "committer": {"date": "2026-01-02T10:00:00Z"},
            },
            "author": {"login": "octocat", "avatar_url": "https://avatars.githubusercontent.com/u/1"},
        }

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            if url.endswith("/pulls"):
                return FakeResponse(200, [pr_summary])
            if url.endswith("/pulls/5"):
                return FakeResponse(200, pr_summary)
            if url.endswith("/pulls/5/reviews"):
                return FakeResponse(200, [])
            if url.endswith("/commits"):
                return FakeResponse(200, [commit_data])
            if url.endswith("/branches"):
                return FakeResponse(
                    200, [{"name": "main", "commit": {"sha": "f" * 40}}]
                )
            if "/commits/" in url and url.endswith("/check-runs"):
                return FakeResponse(
                    200,
                    {
                        "check_runs": [
                            {
                                "id": 321,
                                "name": "CI",
                                "status": "completed",
                                "conclusion": "success",
                                "html_url": "https://github.com/acme/widgets/runs/321",
                                "head_sha": "f" * 40,
                                "pull_requests": [{"number": 5}],
                            }
                        ]
                    },
                )
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/sync/",
                {},
                format="json",
            )
        assert response.status_code == status.HTTP_200_OK
        repo_result = response.json()["repositories"][0]
        assert repo_result["pull_requests"] == 1
        assert repo_result["commits"] == 1
        assert repo_result["branches"] == 1
        assert repo_result["checks"] == 1
        assert repo_result["error"] is None
        assert GithubPullRequest.objects.filter(repository=repo_link, number=5).exists()
        assert GithubCommit.objects.filter(repository=repo_link, sha="f" * 40).exists()
        pr = GithubPullRequest.objects.get(repository=repo_link, number=5)
        assert pr.checks_status == "success"
        repo_link.refresh_from_db()
        assert repo_link.last_synced_at is not None


@pytest.mark.contract
class TestGithubSyncPagination:
    @pytest.mark.django_db
    def test_sync_paginates_pull_requests_and_caps_at_90(
        self, session_client, project, config, repo_link, db
    ):
        pull_pages_requested = []

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            params = params or {}
            if url.endswith("/pulls"):
                pull_pages_requested.append((params.get("per_page"), params.get("page")))
                assert params.get("per_page") == 100
                if params.get("page") != 1:
                    raise AssertionError("PR sync should stop after reaching the 90 cap")
                return FakeResponse(
                    200, [_pr_payload(number=number, title=f"PR {number}", state="closed") for number in range(1, 101)]
                )
            if url.endswith("/reviews"):
                return FakeResponse(200, [])
            if url.endswith("/commits") or url.endswith("/branches"):
                return FakeResponse(200, [])
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/sync/",
                {},
                format="json",
            )
        assert response.status_code == status.HTTP_200_OK
        result = response.json()["repositories"][0]
        assert result["pull_requests"] == 90
        assert result["error"] is None
        assert pull_pages_requested == [(100, 1)]
        assert GithubPullRequest.objects.filter(repository=repo_link).count() == 90

    @pytest.mark.django_db
    def test_sync_paginates_commits_branches_and_check_runs_to_caps(
        self, session_client, project, config, repo_link, db
    ):
        head_sha = "f" * 40
        pr_summary = _pr_payload(number=5, title="PR 5")
        pr_summary["head"] = {"ref": "feature", "sha": head_sha}
        pages = {"pulls": [], "commits": [], "branches": [], "check_runs": []}

        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            params = params or {}
            assert params.get("per_page") == 100
            page = params.get("page")
            if url.endswith("/pulls"):
                pages["pulls"].append(page)
                return FakeResponse(200, [pr_summary])
            if url.endswith("/reviews"):
                return FakeResponse(200, [])
            if url.endswith("/commits"):
                pages["commits"].append(page)
                start = (page - 1) * 100
                commits = []
                for index in range(start, start + 100):
                    sha = f"{index:040x}"
                    commits.append(
                        {
                            "sha": sha,
                            "html_url": f"https://github.com/acme/widgets/commit/{sha}",
                            "commit": {
                                "message": f"commit {index}",
                                "author": {
                                    "name": "Octo",
                                    "email": "octo@example.com",
                                    "date": "2026-01-02T10:00:00Z",
                                },
                                "committer": {"date": "2026-01-02T10:00:00Z"},
                            },
                            "author": {
                                "login": "octocat",
                                "avatar_url": "https://avatars.githubusercontent.com/u/1",
                            },
                        }
                    )
                return FakeResponse(200, commits)
            if url.endswith("/branches"):
                pages["branches"].append(page)
                start = (page - 1) * 100
                branches = [
                    {"name": f"branch-{index}", "commit": {"sha": f"{index:040x}"}}
                    for index in range(start, start + 100)
                ]
                return FakeResponse(200, branches)
            if url.endswith("/check-runs"):
                pages["check_runs"].append(page)
                start = (page - 1) * 100
                runs = [
                    {
                        "id": 1000 + index,
                        "name": f"CI {index}",
                        "status": "completed",
                        "conclusion": "success",
                        "html_url": f"https://github.com/acme/widgets/runs/{1000 + index}",
                        "head_sha": head_sha,
                    }
                    for index in range(start, start + 100)
                ]
                return FakeResponse(200, {"total_count": 300, "check_runs": runs})
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/sync/",
                {},
                format="json",
            )
        assert response.status_code == status.HTTP_200_OK
        result = response.json()["repositories"][0]
        assert result["pull_requests"] == 1
        assert result["commits"] == 150
        assert result["branches"] == 300
        assert result["checks"] == 300
        assert result["error"] is None
        assert pages["pulls"] == [1]
        assert pages["commits"] == [1, 2]
        assert pages["branches"] == [1, 2, 3]
        assert pages["check_runs"] == [1, 2, 3]
        assert GithubCommit.objects.filter(repository=repo_link).count() == 150
        assert GithubBranch.objects.filter(repository=repo_link).count() == 300
        assert GithubCheckRun.objects.filter(repository=repo_link).count() == 300
        pr = GithubPullRequest.objects.get(repository=repo_link, number=5)
        assert pr.checks_status == "success"
        assert pr.checks_summary["success"] == 300

    @pytest.mark.django_db
    def test_sync_pagination_page_failure_is_isolated_per_step(
        self, session_client, project, config, repo_link, db
    ):
        def fake_request(method, url, headers=None, json=None, params=None, timeout=None):
            params = params or {}
            page = params.get("page")
            if url.endswith("/pulls"):
                return FakeResponse(200, [])
            if url.endswith("/commits"):
                if page == 1:
                    commits = []
                    for index in range(100):
                        sha = f"{index:040x}"
                        commits.append(
                            {
                                "sha": sha,
                                "html_url": f"https://github.com/acme/widgets/commit/{sha}",
                                "commit": {
                                    "message": f"commit {index}",
                                    "author": {"name": "Octo", "email": "octo@example.com"},
                                    "committer": {"date": "2026-01-02T10:00:00Z"},
                                },
                                "author": {"login": "octocat"},
                            }
                        )
                    return FakeResponse(200, commits)
                return FakeResponse(503, {"message": "unavailable"})
            if url.endswith("/branches"):
                return FakeResponse(
                    200, [{"name": "main", "commit": {"sha": "a" * 40}}]
                )
            raise AssertionError(f"Unexpected request {method} {url}")

        with patch("requests.request", side_effect=fake_request):
            response = session_client.post(
                f"{_project_base(project.workspace, project)}/github/sync/",
                {},
                format="json",
            )
        assert response.status_code == status.HTTP_200_OK
        result = response.json()["repositories"][0]
        assert result["commits"] == 0
        assert result["branches"] == 1
        assert result["error"]
        assert "Unable to reach GitHub" in result["error"] or "unavailable" in result["error"]
        assert GithubBranch.objects.filter(repository=repo_link, name="main").exists()


@pytest.mark.contract
class TestProjectIssuePrStatus:
    def _url(self, workspace, project):
        return f"{_project_base(workspace, project)}/github/issue-pr-status/"

    @pytest.mark.django_db
    def test_aggregates_status_precedence_and_scopes_to_project(
        self, session_client, project, config, repo_link, issue, states, create_user, workspace
    ):
        now = timezone.now()

        def make_issue(name, target_project=None):
            target = target_project or project
            created = Issue(
                name=name,
                workspace=workspace,
                project=target,
                state=states["backlog"],
            )
            created.save(created_by_id=create_user.id)
            return created

        def make_pr(number, target_issue, repo, target_project=None, **overrides):
            target = target_project or project
            fields = {
                "project": target,
                "workspace": workspace,
                "repository": repo,
                "number": number,
                "title": f"PR {number}",
                "state": "open",
                "html_url": f"https://github.com/{repo.full_name}/pull/{number}",
            }
            fields.update(overrides)
            pr = GithubPullRequest.objects.create(**fields)
            pr.issues.add(target_issue)
            return pr

        issue_open = issue
        issue_merged = make_issue("Merged issue")
        issue_closed = make_issue("Closed issue")
        issue_deleted = make_issue("Deleted issue")
        issue_deleted_pr = make_issue("Deleted PR issue")

        make_pr(11, issue_open, repo_link, state="closed", github_updated_at=now)
        make_pr(
            12,
            issue_open,
            repo_link,
            state="closed",
            merged=True,
            github_updated_at=now,
        )
        make_pr(13, issue_open, repo_link, github_updated_at=now - timedelta(hours=1))
        make_pr(14, issue_open, repo_link, github_updated_at=now - timedelta(hours=2))

        make_pr(21, issue_merged, repo_link, state="closed", github_updated_at=now)
        make_pr(
            22,
            issue_merged,
            repo_link,
            state="merged",
            merged=True,
            github_updated_at=now - timedelta(hours=5),
        )

        make_pr(31, issue_closed, repo_link, state="closed", github_updated_at=now)

        make_pr(
            41,
            issue_deleted_pr,
            repo_link,
            deleted_at=now,
        )
        make_pr(51, issue_deleted, repo_link)
        Issue.all_objects.filter(id=issue_deleted.id).update(deleted_at=now)

        other_project = Project.objects.create(
            name="Other", identifier="OTH", workspace=workspace
        )
        other_config = GithubProjectConfig.objects.create(
            project=other_project,
            workspace=workspace,
            access_token=encrypt_data("ghp_other_secret_token_1234"),
        )
        other_link = GithubRepositoryLink.objects.create(
            project=other_project,
            workspace=workspace,
            integration=other_config,
            repo_id=999,
            owner="acme",
            name="other",
            full_name="acme/other",
            html_url="https://github.com/acme/other",
            default_branch="main",
        )
        other_issue = make_issue("Other project issue", target_project=other_project)
        make_pr(61, other_issue, other_link, target_project=other_project)
        make_pr(62, other_issue, repo_link)

        response = session_client.get(self._url(workspace, project))
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["integration_connected"] is True
        assert data["issue_pr_statuses"] == {
            str(issue_open.id): {
                "status": "open",
                "number": 13,
                "html_url": "https://github.com/acme/widgets/pull/13",
            },
            str(issue_merged.id): {
                "status": "merged",
                "number": 22,
                "html_url": "https://github.com/acme/widgets/pull/22",
            },
            str(issue_closed.id): {
                "status": "closed",
                "number": 31,
                "html_url": "https://github.com/acme/widgets/pull/31",
            },
        }

    @pytest.mark.django_db
    def test_aggregation_runs_in_single_query(
        self, session_client, project, config, repo_link, issue, states, create_user
    ):
        for index in range(5):
            extra_issue = Issue(
                name=f"Issue {index}",
                workspace=project.workspace,
                project=project,
                state=states["backlog"],
            )
            extra_issue.save(created_by_id=create_user.id)
            pr = GithubPullRequest.objects.create(
                project=project,
                workspace=project.workspace,
                repository=repo_link,
                number=index + 1,
                title=f"PR {index + 1}",
                state="open",
                html_url=f"https://github.com/acme/widgets/pull/{index + 1}",
            )
            pr.issues.add(issue)
            pr.issues.add(extra_issue)

        with CaptureQueriesContext(connection) as queries:
            response = session_client.get(self._url(project.workspace, project))

        assert response.status_code == status.HTTP_200_OK
        assert len(response.json()["issue_pr_statuses"]) == 6
        pr_queries = [
            query["sql"]
            for query in queries.captured_queries
            if "github_pull_requests_issues" in query["sql"]
        ]
        assert len(pr_queries) == 1

    @pytest.mark.django_db
    def test_returns_empty_when_integration_is_not_connected(
        self, session_client, project, issue
    ):
        response = session_client.get(self._url(project.workspace, project))
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "integration_connected": False,
            "issue_pr_statuses": {},
        }

    @pytest.mark.django_db
    def test_returns_empty_when_integration_is_inactive(
        self, session_client, project, config, repo_link, issue
    ):
        pr = GithubPullRequest.objects.create(
            project=project,
            workspace=project.workspace,
            repository=repo_link,
            number=7,
            title="PR 7",
            state="open",
            html_url="https://github.com/acme/widgets/pull/7",
        )
        pr.issues.add(issue)
        config.is_active = False
        config.save()

        response = session_client.get(self._url(project.workspace, project))
        assert response.status_code == status.HTTP_200_OK
        assert response.json() == {
            "integration_connected": False,
            "issue_pr_statuses": {},
        }

    @pytest.mark.django_db
    def test_permissions_allow_guest_and_reject_non_member(
        self, project, issue, db, workspace
    ):
        guest = User.objects.create(
            email="guest@plane.so", username="guest", first_name="G", last_name="U"
        )
        guest.set_password("pw")
        guest.save()
        WorkspaceMember.objects.create(workspace=workspace, member=guest, role=5)
        ProjectMember.objects.create(project=project, member=guest, workspace=workspace, role=5)
        guest_response = _client_for(guest).get(self._url(workspace, project))
        assert guest_response.status_code == status.HTTP_200_OK

        outsider = User.objects.create(
            email="outsider@plane.so", username="outsider", first_name="O", last_name="U"
        )
        outsider.set_password("pw")
        outsider.save()
        outsider_response = _client_for(outsider).get(self._url(workspace, project))
        assert outsider_response.status_code == status.HTTP_403_FORBIDDEN
