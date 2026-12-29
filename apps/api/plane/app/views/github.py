# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Python imports
import json
from urllib.parse import quote
from uuid import UUID

# Django imports
from django.utils import timezone

# Third party imports
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

# Module imports
from plane.app.permissions import ROLE, allow_permission
from plane.app.serializers import (
    GithubBranchIssueSerializer,
    GithubPullRequestIssueSerializer,
    GithubRepositoryLinkSerializer,
    serialize_issue_development,
    serialize_issue_pr_statuses,
    serialize_management_payload,
)
from plane.db.models import (
    GithubBranch,
    GithubProjectConfig,
    GithubPullRequest,
    GithubRepositoryLink,
    Issue,
    Project,
    State,
)
from plane.license.utils.encryption import encrypt_data
from plane.services.github import (
    create_repo_webhook,
    delete_repo_webhook,
    process_webhook_event,
    sync_repository,
    upsert_branch,
    upsert_pull_request,
)
from plane.utils.exception_logger import log_exception
from plane.utils.github import (
    GITHUB_PR_URL_RE,
    WEBHOOK_EVENTS,
    GithubAPIError,
    build_branch_name,
    build_reviews_map,
    get_automation_config,
    get_config_token,
    get_webhook_endpoint_for_id,
    github_api_error_status,
    github_request,
    is_valid_branch_name,
    validate_branch_template,
    validate_owner_name,
    verify_webhook_signature,
)
from .base import BaseAPIView


def _parse_uuid(value):
    try:
        return UUID(str(value))
    except (ValueError, TypeError, AttributeError):
        return None


def _get_project(slug, project_id):
    return Project.objects.filter(id=project_id, workspace__slug=slug).select_related("workspace").first()


def _get_issue(slug, project_id, issue_id):
    return (
        Issue.objects.filter(id=issue_id, project_id=project_id, workspace__slug=slug)
        .select_related("project", "project__workspace")
        .first()
    )


def _get_config(project):
    return GithubProjectConfig.objects.filter(project=project).first()


def _get_connected_config(project):
    config = GithubProjectConfig.objects.filter(project=project, is_active=True).first()
    if config is None:
        return None
    if not get_config_token(config):
        return None
    return config


def _github_error_response(exc, not_found_message=None):
    http_status = github_api_error_status(exc)
    if getattr(exc, "status_code", None) == 404 and not_found_message:
        message = not_found_message
    else:
        message = getattr(exc, "message", None) or "Unable to complete the GitHub request."
    return Response({"error": message}, status=http_status)


def _project_not_found():
    return Response({"error": "Project not found."}, status=status.HTTP_404_NOT_FOUND)


def _issue_not_found():
    return Response({"error": "Issue not found."}, status=status.HTTP_404_NOT_FOUND)


def _not_connected():
    return Response(
        {"error": "GitHub integration is not connected."},
        status=status.HTTP_400_BAD_REQUEST,
    )


class GithubIntegrationEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def get(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_config(project)
        return Response(serialize_management_payload(config, project), status=status.HTTP_200_OK)

    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def patch(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_config(project)
        if config is None:
            return _not_connected()
        automation = request.data.get("automation")
        if not isinstance(automation, dict):
            return Response(
                {"error": "automation must be an object."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        current = get_automation_config(config)
        for field in ("on_pr_open_state_id", "on_pr_merge_state_id", "on_pr_close_state_id"):
            if field not in automation:
                continue
            value = automation[field]
            if value in (None, ""):
                current[field] = None
                continue
            state_uuid = _parse_uuid(value)
            state = (
                State.objects.filter(id=state_uuid, project=project).first()
                if state_uuid is not None
                else None
            )
            if state is None:
                return Response(
                    {"error": "Selected state does not belong to this project."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            current[field] = str(state.id)

        if "smart_commands_enabled" in automation:
            value = automation["smart_commands_enabled"]
            if not isinstance(value, bool):
                return Response(
                    {"error": "smart_commands_enabled must be a boolean."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            current["smart_commands_enabled"] = value

        if "branch_template" in automation:
            value = automation["branch_template"]
            error = validate_branch_template(value)
            if error:
                return Response({"error": error}, status=status.HTTP_400_BAD_REQUEST)
            current["branch_template"] = value

        config.automation_config = current
        config.save(update_fields=["automation_config", "updated_at"])
        return Response(serialize_management_payload(config, project), status=status.HTTP_200_OK)

    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def delete(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_config(project)
        if config is None:
            return Response(status=status.HTTP_204_NO_CONTENT)
        token = get_config_token(config)
        links = list(config.repositories.all())
        if token:
            for link in links:
                if not link.webhook_id:
                    continue
                try:
                    delete_repo_webhook(token, link.owner, link.name, link.webhook_id)
                except Exception as exc:
                    log_exception(exc)
        config.delete(soft=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GithubIntegrationConnectEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def post(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        token = request.data.get("token")
        if not isinstance(token, str) or not token.strip():
            return Response(
                {"error": "GitHub token is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        token = token.strip()
        try:
            account = github_request("GET", "/user", token)
        except GithubAPIError as exc:
            if exc.status_code == 401:
                return Response(
                    {"error": "GitHub token is invalid or expired."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if exc.status_code is None:
                return Response(
                    {"error": exc.message},
                    status=status.HTTP_502_BAD_GATEWAY,
                )
            return _github_error_response(exc)
        if not isinstance(account, dict) or not account.get("login"):
            return Response(
                {"error": "Unexpected response from GitHub."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        encrypted_token = encrypt_data(token)
        if not encrypted_token:
            return Response(
                {"error": "Unable to securely store the GitHub token."},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )
        now = timezone.now()
        config = _get_config(project)
        if config is not None:
            config.access_token = encrypted_token
            config.github_login = account.get("login") or ""
            config.github_name = account.get("name") or ""
            config.github_avatar_url = account.get("avatar_url") or ""
            config.last_verified_at = now
            config.last_error = ""
            config.is_active = True
            config.save()
        else:
            config = GithubProjectConfig.objects.create(
                project=project,
                workspace=project.workspace,
                access_token=encrypted_token,
                github_login=account.get("login") or "",
                github_name=account.get("name") or "",
                github_avatar_url=account.get("avatar_url") or "",
                last_verified_at=now,
                last_error="",
                is_active=True,
            )
        return Response(serialize_management_payload(config, project), status=status.HTTP_200_OK)


class GithubRepositoriesEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def get(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_connected_config(project)
        if config is None:
            return _not_connected()
        token = get_config_token(config)
        try:
            repos = github_request(
                "GET",
                "/user/repos",
                token,
                params={
                    "per_page": 100,
                    "sort": "updated",
                    "affiliation": "owner,collaborator,organization_member",
                },
            )
        except GithubAPIError as exc:
            return _github_error_response(exc)
        if not isinstance(repos, list):
            repos = []

        query = (request.query_params.get("q") or "").strip().lower()
        linked_links = config.repositories.all().values_list("repo_id", "full_name")
        linked_repo_ids = set()
        linked_full_names = set()
        for repo_id, full_name in linked_links:
            linked_repo_ids.add(repo_id)
            if full_name:
                linked_full_names.add(full_name.lower())

        results = []
        seen = set()
        for repo in repos:
            if not isinstance(repo, dict):
                continue
            repo_id = repo.get("id")
            full_name = repo.get("full_name") or ""
            if not full_name and repo.get("name"):
                owner_data = repo.get("owner") if isinstance(repo.get("owner"), dict) else {}
                full_name = f"{owner_data.get('login') or ''}/{repo.get('name')}"
            owner_data = repo.get("owner") if isinstance(repo.get("owner"), dict) else {}
            owner = owner_data.get("login") or (full_name.split("/")[0] if "/" in full_name else "")
            name = repo.get("name") or (full_name.split("/")[1] if "/" in full_name else "")
            if query and query not in full_name.lower():
                continue
            dedupe_key = repo_id if repo_id is not None else full_name.lower()
            if dedupe_key in seen:
                continue
            seen.add(dedupe_key)
            results.append(
                {
                    "repo_id": repo_id,
                    "owner": owner,
                    "name": name,
                    "full_name": full_name,
                    "html_url": repo.get("html_url") or "",
                    "default_branch": repo.get("default_branch") or "main",
                    "private": bool(repo.get("private", False)),
                    "description": repo.get("description") or "",
                    "already_linked": (repo_id in linked_repo_ids)
                    or (full_name.lower() in linked_full_names),
                }
            )
            if len(results) >= 100:
                break
        return Response({"repositories": results}, status=status.HTTP_200_OK)

    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def post(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_connected_config(project)
        if config is None:
            return _not_connected()
        owner = request.data.get("owner")
        name = request.data.get("name")
        if not isinstance(owner, str) or not isinstance(name, str) or not owner.strip() or not name.strip():
            return Response(
                {"error": "owner and name are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        owner = owner.strip()
        name = name.strip()
        try:
            validate_owner_name(owner, name)
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        token = get_config_token(config)
        try:
            repo = github_request("GET", f"/repos/{owner}/{name}", token)
        except GithubAPIError as exc:
            if exc.status_code == 404:
                return Response(
                    {"error": "Repository not found or inaccessible."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return _github_error_response(exc)
        if not isinstance(repo, dict):
            return Response(
                {"error": "Unexpected response from GitHub."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        repo_owner_data = repo.get("owner") if isinstance(repo.get("owner"), dict) else {}
        authoritative_owner = repo_owner_data.get("login") or owner
        authoritative_name = repo.get("name") or name
        repo_id = repo.get("id")
        if repo_id is None:
            repo_id = request.data.get("repo_id")
        try:
            repo_id = int(repo_id)
        except (ValueError, TypeError):
            return Response(
                {"error": "Repository id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        full_name = repo.get("full_name") or f"{authoritative_owner}/{authoritative_name}"
        html_url = repo.get("html_url") or f"https://github.com/{full_name}"
        default_branch = repo.get("default_branch") or "main"

        link = GithubRepositoryLink.objects.filter(project=project, repo_id=repo_id).first()
        if link is not None:
            link.integration = config
            link.owner = authoritative_owner
            link.name = authoritative_name
            link.full_name = full_name
            link.html_url = html_url
            link.default_branch = default_branch
            link.is_active = True
            link.save()
        else:
            link = GithubRepositoryLink.objects.create(
                project=project,
                workspace=project.workspace,
                integration=config,
                repo_id=repo_id,
                owner=authoritative_owner,
                name=authoritative_name,
                full_name=full_name,
                html_url=html_url,
                default_branch=default_branch,
                is_active=True,
            )

        webhook_error = None
        try:
            webhook = create_repo_webhook(config, token, link.owner, link.name)
            webhook_id = webhook.get("id") if isinstance(webhook, dict) else None
            if webhook_id is None:
                raise GithubAPIError("GitHub did not return a webhook id.", status_code=502)
            link.webhook_id = int(webhook_id)
            link.webhook_active = True
            link.last_error = ""
            link.save(update_fields=["webhook_id", "webhook_active", "last_error", "updated_at"])
        except GithubAPIError as exc:
            webhook_error = exc.message
            link.webhook_id = None
            link.webhook_active = False
            link.last_error = webhook_error
            link.save(update_fields=["webhook_id", "webhook_active", "last_error", "updated_at"])
        except Exception as exc:
            log_exception(exc)
            webhook_error = "Unable to register the GitHub webhook automatically."
            link.webhook_id = None
            link.webhook_active = False
            link.last_error = webhook_error
            link.save(update_fields=["webhook_id", "webhook_active", "last_error", "updated_at"])

        try:
            sync_repository(link)
        except Exception as exc:
            log_exception(exc)
        link.refresh_from_db()
        if webhook_error and not link.last_error:
            link.last_error = webhook_error
            link.save(update_fields=["last_error", "updated_at"])

        manual_webhook = None
        if webhook_error:
            manual_webhook = {
                "endpoint": get_webhook_endpoint_for_id(config.id),
                "secret": config.webhook_secret,
                "events": list(WEBHOOK_EVENTS),
            }
        payload = {
            "repository": GithubRepositoryLinkSerializer(link, context={"config": config}).data,
            "webhook_error": webhook_error,
            "manual_webhook": manual_webhook,
        }
        return Response(payload, status=status.HTTP_201_CREATED)


class GithubRepositoryDetailEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def delete(self, request, slug, project_id, link_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        link = (
            GithubRepositoryLink.objects.filter(id=link_id, project=project)
            .select_related("integration")
            .first()
        )
        if link is None:
            return Response(
                {"error": "Repository link not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        token = get_config_token(link.integration) if link.integration_id else ""
        if token and link.webhook_id:
            try:
                delete_repo_webhook(token, link.owner, link.name, link.webhook_id)
            except Exception as exc:
                log_exception(exc)
        link.delete(soft=False)
        return Response(status=status.HTTP_204_NO_CONTENT)


class GithubIntegrationSyncEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN], level="PROJECT")
    def post(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_connected_config(project)
        if config is None:
            return _not_connected()
        repository_id = request.data.get("repository_id")
        if repository_id:
            link_uuid = _parse_uuid(repository_id)
            link = (
                GithubRepositoryLink.objects.filter(
                    id=link_uuid, project=project, integration=config
                ).first()
                if link_uuid is not None
                else None
            )
            if link is None:
                return Response(
                    {"error": "Repository link not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            links = [link]
        else:
            links = list(config.repositories.filter(is_active=True).order_by("created_at"))

        results = []
        for link in links:
            try:
                stats = sync_repository(link)
            except Exception as exc:
                log_exception(exc)
                stats = {
                    "pull_requests": 0,
                    "commits": 0,
                    "branches": 0,
                    "checks": 0,
                    "error": "Unable to sync repository.",
                }
            results.append(
                {
                    "id": str(link.id),
                    "full_name": link.full_name,
                    "pull_requests": stats.get("pull_requests", 0),
                    "commits": stats.get("commits", 0),
                    "branches": stats.get("branches", 0),
                    "checks": stats.get("checks", 0),
                    "error": stats.get("error"),
                }
            )
        return Response({"repositories": results}, status=status.HTTP_200_OK)


class IssueGithubDevelopmentEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN, ROLE.MEMBER, ROLE.GUEST], level="PROJECT")
    def get(self, request, slug, project_id, issue_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        issue = _get_issue(slug, project_id, issue_id)
        if issue is None:
            return _issue_not_found()
        config = _get_connected_config(project)
        return Response(serialize_issue_development(issue, config), status=status.HTTP_200_OK)


class ProjectIssuePrStatusEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN, ROLE.MEMBER, ROLE.GUEST], level="PROJECT")
    def get(self, request, slug, project_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        config = _get_connected_config(project)
        return Response(
            serialize_issue_pr_statuses(project, config),
            status=status.HTTP_200_OK,
        )


class IssueGithubLinksEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN, ROLE.MEMBER], level="PROJECT")
    def post(self, request, slug, project_id, issue_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        issue = _get_issue(slug, project_id, issue_id)
        if issue is None:
            return _issue_not_found()
        config = _get_connected_config(project)
        if config is None:
            return _not_connected()
        url = request.data.get("url")
        if not isinstance(url, str) or not url.strip():
            return Response(
                {"error": "Invalid GitHub pull request URL."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        match = GITHUB_PR_URL_RE.match(url.strip())
        if not match:
            return Response(
                {"error": "Invalid GitHub pull request URL."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        owner, name, number = match.group(1), match.group(2), int(match.group(3))
        try:
            validate_owner_name(owner, name)
        except ValueError:
            return Response(
                {"error": "Invalid GitHub pull request URL."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        link = GithubRepositoryLink.objects.filter(
            project=project,
            is_active=True,
            owner__iexact=owner,
            name__iexact=name,
        ).first()
        if link is None:
            link = GithubRepositoryLink.objects.filter(
                project=project,
                is_active=True,
                full_name__iexact=f"{owner}/{name}",
            ).first()
        if link is None:
            return Response(
                {"error": "Repository is not linked to this project."},
                status=status.HTTP_404_NOT_FOUND,
            )
        token = get_config_token(config)
        try:
            pr_data = github_request(
                "GET", f"/repos/{link.owner}/{link.name}/pulls/{number}", token
            )
        except GithubAPIError as exc:
            if exc.status_code == 404:
                return Response(
                    {"error": "Pull request not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return _github_error_response(exc)
        if not isinstance(pr_data, dict):
            return Response(
                {"error": "Unexpected response from GitHub."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        reviews_map = None
        try:
            reviews = github_request(
                "GET", f"/repos/{link.owner}/{link.name}/pulls/{number}/reviews", token
            )
            if isinstance(reviews, list):
                reviews_map = build_reviews_map(reviews)
        except Exception as exc:
            log_exception(exc)
        if reviews_map is not None:
            pr = upsert_pull_request(link, pr_data, reviews=reviews_map)
        else:
            pr = upsert_pull_request(link, pr_data)
        if pr is None:
            return Response(
                {"error": "Unexpected response from GitHub."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        pr.issues.add(issue)
        pr = (
            GithubPullRequest.objects.select_related("repository")
            .prefetch_related("check_runs", "deployments")
            .get(pk=pr.pk)
        )
        return Response(
            GithubPullRequestIssueSerializer(pr).data,
            status=status.HTTP_201_CREATED,
        )

    @allow_permission([ROLE.ADMIN, ROLE.MEMBER], level="PROJECT")
    def delete(self, request, slug, project_id, issue_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        issue = _get_issue(slug, project_id, issue_id)
        if issue is None:
            return _issue_not_found()
        kind = request.query_params.get("kind") or ""
        record_id = request.query_params.get("id")
        manager_names = {
            "pull_request": "github_pull_requests",
            "commit": "github_commits",
            "branch": "github_branches",
            "deployment": "github_deployments",
        }
        manager_name = manager_names.get(kind)
        if manager_name is None:
            return Response(
                {"error": "Invalid link kind."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        record_uuid = _parse_uuid(record_id)
        if record_uuid is None:
            return Response(
                {"error": "Invalid link id."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        manager = getattr(issue, manager_name)
        record = manager.filter(id=record_uuid, repository__project=project).first()
        if record is None:
            return Response(
                {"error": "Link not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        manager.remove(record)
        return Response(status=status.HTTP_204_NO_CONTENT)


class IssueGithubBranchesEndpoint(BaseAPIView):
    @allow_permission([ROLE.ADMIN, ROLE.MEMBER], level="PROJECT")
    def post(self, request, slug, project_id, issue_id):
        project = _get_project(slug, project_id)
        if project is None:
            return _project_not_found()
        issue = _get_issue(slug, project_id, issue_id)
        if issue is None:
            return _issue_not_found()
        config = _get_connected_config(project)
        if config is None:
            return _not_connected()
        token = get_config_token(config)
        if not token:
            return _not_connected()

        repository_id = request.data.get("repository_id")
        if repository_id:
            link_uuid = _parse_uuid(repository_id)
            link = (
                GithubRepositoryLink.objects.filter(
                    id=link_uuid, project=project, is_active=True
                ).select_related("integration", "project", "project__workspace").first()
                if link_uuid is not None
                else None
            )
            if link is None:
                return Response(
                    {"error": "Repository link not found."},
                    status=status.HTTP_404_NOT_FOUND,
                )
        else:
            link = (
                GithubRepositoryLink.objects.filter(project=project, is_active=True)
                .select_related("integration", "project", "project__workspace")
                .order_by("created_at")
                .first()
            )
            if link is None:
                return Response(
                    {"error": "No GitHub repository is linked to this project."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        raw_name = request.data.get("name")
        if raw_name is not None:
            if not isinstance(raw_name, str):
                return Response(
                    {"error": "Invalid branch name."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            branch_name = raw_name.strip()
            if not is_valid_branch_name(branch_name):
                return Response(
                    {"error": "Invalid branch name."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
        else:
            automation = get_automation_config(config)
            branch_name = build_branch_name(automation.get("branch_template"), issue)
            if not is_valid_branch_name(branch_name):
                return Response(
                    {
                        "error": "Unable to generate a valid branch name. Update the branch template."
                    },
                    status=status.HTTP_400_BAD_REQUEST,
                )

        default_branch = link.default_branch or "main"
        try:
            ref_data = github_request(
                "GET",
                f"/repos/{link.owner}/{link.name}/git/ref/heads/{quote(default_branch, safe='/')}",
                token,
            )
        except GithubAPIError as exc:
            if exc.status_code == 404:
                return Response(
                    {"error": "Default branch not found on GitHub."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return _github_error_response(exc)
        base_sha = ""
        if isinstance(ref_data, dict) and isinstance(ref_data.get("object"), dict):
            base_sha = ref_data["object"].get("sha") or ""
        if not base_sha:
            return Response(
                {"error": "Unable to resolve the default branch on GitHub."},
                status=status.HTTP_502_BAD_GATEWAY,
            )
        try:
            github_request(
                "POST",
                f"/repos/{link.owner}/{link.name}/git/refs",
                token,
                json={"ref": f"refs/heads/{branch_name}", "sha": base_sha},
            )
        except GithubAPIError as exc:
            message = (exc.message or "").lower()
            if exc.status_code in (409, 422) and "already exists" in message:
                return Response(
                    {"error": f"Branch '{branch_name}' already exists."},
                    status=status.HTTP_409_CONFLICT,
                )
            if exc.status_code == 422:
                return Response(
                    {"error": exc.message},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if exc.status_code == 409:
                return Response(
                    {"error": f"Branch '{branch_name}' already exists."},
                    status=status.HTTP_409_CONFLICT,
                )
            if exc.status_code == 404:
                return Response(
                    {"error": "Repository not found on GitHub."},
                    status=status.HTTP_404_NOT_FOUND,
                )
            return _github_error_response(exc)

        branch = upsert_branch(
            link,
            branch_name,
            head_sha=base_sha,
            is_default=(branch_name == default_branch),
            html_url=f"{link.html_url}/tree/{branch_name}",
        )
        branch.issues.add(issue)
        branch = GithubBranch.objects.select_related("repository").get(pk=branch.pk)
        return Response(
            GithubBranchIssueSerializer(branch).data,
            status=status.HTTP_201_CREATED,
        )


class GithubWebhookEndpoint(APIView):
    authentication_classes = []
    permission_classes = [AllowAny]
    throttle_classes = []

    def post(self, request, config_id):
        config = GithubProjectConfig.objects.filter(id=config_id).first()
        if config is None:
            return Response(
                {"error": "Webhook endpoint not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        signature = request.headers.get("X-Hub-Signature-256") or request.META.get(
            "HTTP_X_HUB_SIGNATURE_256"
        )
        if not signature:
            return Response(
                {"error": "Missing webhook signature."},
                status=status.HTTP_403_FORBIDDEN,
            )
        body = request.body
        if not verify_webhook_signature(config.webhook_secret, body, signature):
            return Response(
                {"error": "Invalid webhook signature."},
                status=status.HTTP_403_FORBIDDEN,
            )
        event = request.headers.get("X-GitHub-Event") or request.META.get("HTTP_X_GITHUB_EVENT")
        if not event:
            return Response(
                {"error": "Missing GitHub event header."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            payload = json.loads(body.decode("utf-8") or "{}")
        except (ValueError, UnicodeDecodeError):
            return Response(
                {"error": "Malformed webhook payload."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not isinstance(payload, dict):
            return Response(
                {"error": "Malformed webhook payload."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            process_webhook_event(config, str(event).lower(), payload)
        except Exception as exc:
            log_exception(exc)
        return Response({"ok": True}, status=status.HTTP_200_OK)
