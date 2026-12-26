# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

# Python imports

# Django imports
from django.utils import timezone

# Module imports
from plane.db.models import (
    GithubBranch,
    GithubCheckRun,
    GithubCommit,
    GithubDeployment,
    GithubPullRequest,
    GithubRepositoryLink,
)
from plane.utils.exception_logger import log_exception
from plane.utils.github import (
    WEBHOOK_EVENTS,
    GithubAPIError,
    aggregate_check_runs,
    apply_smart_commands,
    build_reviews_map,
    compute_review_decision,
    get_config_token,
    get_webhook_endpoint,
    github_request,
    link_text_to_issues,
    merge_review_into_map,
    parse_github_datetime,
    resolve_configured_state,
    transition_issue_state,
)

_UNSET = object()

SYNC_PAGE_SIZE = 100
SYNC_PR_LIMIT = 90
SYNC_COMMIT_LIMIT = 150
SYNC_BRANCH_LIMIT = 300
SYNC_CHECK_RUN_LIMIT = 300


def _github_paginated_items(path, token, params=None, max_items=100, list_key=None):
    """Fetch up to max_items from a GitHub list endpoint using per_page=100 pages."""
    items = []
    page = 1
    while len(items) < max_items:
        page_params = dict(params or {})
        page_params["per_page"] = SYNC_PAGE_SIZE
        page_params["page"] = page
        payload = github_request("GET", path, token, params=page_params)
        if list_key is not None:
            page_items = payload.get(list_key) if isinstance(payload, dict) else None
        else:
            page_items = payload
        if not isinstance(page_items, list) or not page_items:
            break
        items.extend(page_items)
        if len(page_items) < SYNC_PAGE_SIZE:
            break
        page += 1
    return items[:max_items]


def _to_int(value, default=0):
    if value is None:
        return default
    try:
        return int(value)
    except (ValueError, TypeError):
        return default


def _truncate(value, max_length):
    if value is None:
        return ""
    return str(value)[:max_length]


def _project_defaults(link):
    return {"project": link.project, "workspace": link.project.workspace}


def create_repo_webhook(config, token, owner, name):
    endpoint = get_webhook_endpoint(config)
    payload = {
        "name": "web",
        "active": True,
        "events": list(WEBHOOK_EVENTS),
        "config": {
            "url": endpoint,
            "content_type": "json",
            "secret": config.webhook_secret,
            "insecure_ssl": "0",
        },
    }
    return github_request("POST", f"/repos/{owner}/{name}/hooks", token, json=payload)


def delete_repo_webhook(token, owner, name, hook_id):
    return github_request("DELETE", f"/repos/{owner}/{name}/hooks/{hook_id}", token)


def upsert_commit(link, data, branch=""):
    if not isinstance(data, dict):
        return None
    sha = _truncate(data.get("sha") or data.get("id") or "", 40)
    if not sha:
        return None

    commit_inner = data.get("commit") if isinstance(data.get("commit"), dict) else None
    top_author = data.get("author") if isinstance(data.get("author"), dict) else {}
    existing = GithubCommit.objects.filter(repository=link, sha=sha).first()

    if commit_inner is not None:
        commit_author = commit_inner.get("author") if isinstance(commit_inner.get("author"), dict) else {}
        commit_committer = commit_inner.get("committer") if isinstance(commit_inner.get("committer"), dict) else {}
        message = data.get("message") or commit_inner.get("message") or ""
        author_name = commit_author.get("name") or top_author.get("login") or ""
        author_email = commit_author.get("email") or ""
        author_login = top_author.get("login") or ""
        author_avatar_url = data.get("author_avatar_url") or top_author.get("avatar_url") or ""
        committed_at = parse_github_datetime(
            commit_committer.get("date") or commit_author.get("date") or data.get("committed_at")
        )
        html_url = data.get("html_url") or data.get("url") or ""
    else:
        message = data.get("message") or ""
        author_name = top_author.get("name") or top_author.get("login") or ""
        author_email = top_author.get("email") or ""
        author_login = top_author.get("username") or top_author.get("login") or ""
        author_avatar_url = data.get("author_avatar_url") or top_author.get("avatar_url") or ""
        committed_at = parse_github_datetime(data.get("timestamp") or data.get("committed_at"))
        html_url = data.get("html_url") or data.get("url") or ""

    values = {
        "project": link.project,
        "workspace": link.project.workspace,
        "message": message,
        "author_name": _truncate(author_name, 255),
        "author_email": _truncate(author_email, 255),
        "author_login": _truncate(author_login, 255),
        "author_avatar_url": _truncate(author_avatar_url, 500),
        "html_url": _truncate(html_url, 500),
        "branch": _truncate(branch or (existing.branch if existing else ""), 255),
        "committed_at": committed_at or (existing.committed_at if existing else None),
    }
    if existing is not None:
        for attr, value in values.items():
            setattr(existing, attr, value)
        existing.save()
        commit = existing
    else:
        commit = GithubCommit.objects.create(repository=link, sha=sha, **values)

    if message:
        issues = link_text_to_issues(link.project, message)
        if issues:
            commit.issues.add(*issues)
    return commit


def upsert_branch(link, name, head_sha="", is_default=False, html_url=None):
    name = _truncate(name, 255)
    if not name:
        return None
    existing = GithubBranch.objects.filter(repository=link, name=name).first()
    if existing is not None:
        if head_sha:
            existing.head_sha = _truncate(head_sha, 64)
        if is_default:
            existing.is_default = True
        if html_url:
            existing.html_url = _truncate(html_url, 500)
        existing.save()
        branch = existing
    else:
        branch = GithubBranch.objects.create(
            repository=link,
            name=name,
            head_sha=_truncate(head_sha, 64),
            is_default=bool(is_default),
            html_url=_truncate(html_url or f"{link.html_url}/tree/{name}", 500),
            **_project_defaults(link),
        )
    issues = link_text_to_issues(link.project, name)
    if issues:
        branch.issues.add(*issues)
    return branch


def upsert_pull_request(link, payload, reviews=_UNSET, requested_reviewers=_UNSET):
    if not isinstance(payload, dict) or payload.get("number") is None:
        return None
    number = _to_int(payload.get("number"), default=None)
    if number is None:
        return None
    existing = GithubPullRequest.objects.filter(repository=link, number=number).first()

    merged = bool(payload.get("merged") or payload.get("merged_at"))
    raw_state = str(payload.get("state") or "").strip().lower()
    if merged:
        state = "merged"
    elif raw_state in ("open", "closed", "merged"):
        state = raw_state
    else:
        state = existing.state if existing is not None else "open"

    title = payload.get("title") if payload.get("title") is not None else (existing.title if existing else "")
    title = _truncate(title or f"#{number}", 500)
    body = payload.get("body") if "body" in payload else (existing.body if existing else "")
    body = body or ""

    user = payload.get("user") if isinstance(payload.get("user"), dict) else {}
    author_login = user.get("login") or (existing.author_login if existing else "")
    author_avatar_url = user.get("avatar_url") or (existing.author_avatar_url if existing else "")

    head = payload.get("head") if isinstance(payload.get("head"), dict) else {}
    base = payload.get("base") if isinstance(payload.get("base"), dict) else {}
    head_ref = head.get("ref") or (existing.head_ref if existing else "")
    base_ref = base.get("ref") or (existing.base_ref if existing else "")

    html_url = payload.get("html_url") or (existing.html_url if existing else "")
    html_url = html_url or f"https://github.com/{link.full_name}/pull/{number}"

    if reviews is _UNSET:
        reviews_value = existing.reviews if existing is not None and isinstance(existing.reviews, dict) else {}
    elif isinstance(reviews, dict):
        reviews_value = reviews
    elif isinstance(reviews, list):
        reviews_value = build_reviews_map(reviews)
    else:
        reviews_value = {}

    if requested_reviewers is _UNSET:
        if "requested_reviewers" in payload:
            requested = payload.get("requested_reviewers") or []
        else:
            requested = None
    else:
        requested = requested_reviewers or []
    review_decision = compute_review_decision(reviews_value, requested)

    created_at = parse_github_datetime(payload.get("created_at"))
    updated_at = parse_github_datetime(payload.get("updated_at") or payload.get("closed_at"))
    merged_at = parse_github_datetime(payload.get("merged_at"))
    closed_at = parse_github_datetime(payload.get("closed_at"))

    values = {
        "project": link.project,
        "workspace": link.project.workspace,
        "node_id": _truncate(payload.get("node_id") or (existing.node_id if existing else ""), 255),
        "title": title,
        "body": body,
        "state": state,
        "is_draft": bool(payload.get("draft", existing.is_draft if existing is not None else False)),
        "merged": merged,
        "html_url": _truncate(html_url, 500),
        "author_login": _truncate(author_login, 255),
        "author_avatar_url": _truncate(author_avatar_url, 500),
        "head_ref": _truncate(head_ref, 255),
        "base_ref": _truncate(base_ref, 255),
        "commits_count": _to_int(
            payload.get("commits"), existing.commits_count if existing is not None else 0
        ),
        "additions": _to_int(payload.get("additions"), existing.additions if existing is not None else 0),
        "deletions": _to_int(payload.get("deletions"), existing.deletions if existing is not None else 0),
        "changed_files": _to_int(
            payload.get("changed_files"), existing.changed_files if existing is not None else 0
        ),
        "review_decision": review_decision,
        "reviews": reviews_value,
        "github_created_at": created_at or (existing.github_created_at if existing is not None else None),
        "github_updated_at": updated_at or (existing.github_updated_at if existing is not None else None),
        "merged_at": merged_at or (existing.merged_at if existing is not None else None),
        "closed_at": closed_at or (existing.closed_at if existing is not None else None),
        "last_synced_at": timezone.now(),
    }
    if existing is not None:
        for attr, value in values.items():
            setattr(existing, attr, value)
        existing.save()
        pr = existing
    else:
        pr = GithubPullRequest.objects.create(repository=link, number=number, **values)

    link_text = "\n".join(part for part in (title, body, head_ref, base_ref) if part)
    issues = link_text_to_issues(link.project, link_text)
    if issues:
        pr.issues.add(*issues)
    return pr


def find_pr_for_sha(link, sha):
    if not sha:
        return None
    branch = (
        GithubBranch.objects.filter(repository=link, head_sha=sha)
        .order_by("-updated_at")
        .first()
    )
    if branch is not None:
        pr = (
            GithubPullRequest.objects.filter(repository=link, head_ref=branch.name)
            .order_by("-github_updated_at")
            .first()
        )
        if pr is not None:
            return pr
    commit = GithubCommit.objects.filter(repository=link, sha=sha).first()
    if commit is not None:
        issue_ids = list(commit.issues.values_list("id", flat=True))
        if issue_ids:
            return (
                GithubPullRequest.objects.filter(repository=link, issues__id__in=issue_ids)
                .distinct()
                .order_by("-github_updated_at")
                .first()
            )
    return None


def recompute_pr_checks(pr):
    if pr is None:
        return
    runs = list(pr.check_runs.filter(deleted_at__isnull=True))
    status, summary = aggregate_check_runs(runs)
    if pr.checks_status != status or pr.checks_summary != summary:
        pr.checks_status = status
        pr.checks_summary = summary
        pr.save(update_fields=["checks_status", "checks_summary", "updated_at"])


def upsert_check_run(
    link,
    source,
    github_id,
    name,
    status="",
    conclusion="",
    html_url="",
    head_sha="",
    started_at=None,
    completed_at=None,
    pull_request=None,
    metadata=None,
    recompute=True,
):
    if github_id is None:
        return None
    github_id = _to_int(github_id, default=None)
    if github_id is None:
        return None
    values = {
        **_project_defaults(link),
        "name": _truncate(name or source, 255),
        "status": _truncate(status or "", 30),
        "conclusion": _truncate(conclusion or "", 30),
        "html_url": _truncate(html_url or "", 500),
        "head_sha": _truncate(head_sha or "", 64),
        "pull_request": pull_request,
        "started_at": started_at,
        "completed_at": completed_at,
        "metadata": metadata if isinstance(metadata, dict) else {},
    }
    check_run, _ = GithubCheckRun.objects.update_or_create(
        repository=link,
        source=source,
        github_id=github_id,
        defaults=values,
    )
    if recompute and pull_request is not None:
        recompute_pr_checks(pull_request)
    return check_run


def upsert_deployment(
    link,
    github_id,
    environment="",
    state="",
    description="",
    html_url="",
    sha="",
    ref="",
    pull_request=None,
    metadata=None,
):
    if github_id is None:
        return None
    github_id = _to_int(github_id, default=None)
    if github_id is None:
        return None
    values = {
        **_project_defaults(link),
        "environment": _truncate(environment or "", 255),
        "state": _truncate(state or "", 30),
        "description": description or "",
        "html_url": _truncate(html_url or "", 500),
        "sha": _truncate(sha or "", 64),
        "ref": _truncate(ref or "", 255),
        "pull_request": pull_request,
        "metadata": metadata if isinstance(metadata, dict) else {},
    }
    deployment, _ = GithubDeployment.objects.update_or_create(
        repository=link,
        github_id=github_id,
        defaults=values,
    )
    return deployment


def _resolve_repository_link(config, repo_id=None, full_name=None):
    queryset = GithubRepositoryLink.objects.filter(integration=config, is_active=True).select_related(
        "integration", "project", "project__workspace"
    )
    if repo_id is not None:
        link = queryset.filter(repo_id=_to_int(repo_id, default=-1)).first()
        if link is not None:
            return link
    if full_name:
        return queryset.filter(full_name__iexact=full_name).first()
    return None


def _resolve_pr_for_check(link, data):
    numbers = []
    for pr_ref in data.get("pull_requests") or []:
        if isinstance(pr_ref, dict) and pr_ref.get("number") is not None:
            numbers.append(_to_int(pr_ref.get("number"), default=-1))
    numbers = [number for number in numbers if number >= 0]
    if numbers:
        pr = (
            GithubPullRequest.objects.filter(repository=link, number__in=numbers)
            .select_related("repository")
            .first()
        )
        if pr is not None:
            return pr
    head_sha = data.get("head_sha") or ""
    if head_sha:
        return find_pr_for_sha(link, head_sha)
    return None


def _handle_push(config, link, payload):
    ref = payload.get("ref") or ""
    is_branch_ref = isinstance(ref, str) and ref.startswith("refs/heads/")
    branch_name = ref[len("refs/heads/") :] if is_branch_ref else ""
    deleted = bool(payload.get("deleted"))

    commits = payload.get("commits") or []
    for commit_data in commits if isinstance(commits, list) else []:
        try:
            commit = upsert_commit(link, commit_data, branch=branch_name)
            if commit is not None and commit.message:
                apply_smart_commands(link.project, config, commit.message)
        except Exception as exc:
            log_exception(exc)

    if is_branch_ref and branch_name and not deleted:
        try:
            upsert_branch(
                link,
                branch_name,
                head_sha=payload.get("after") or "",
                is_default=(branch_name == link.default_branch),
            )
        except Exception as exc:
            log_exception(exc)


def _handle_pull_request(config, link, payload):
    pr_data = payload.get("pull_request")
    if not isinstance(pr_data, dict):
        return
    action = str(payload.get("action") or "").lower()
    pr = upsert_pull_request(link, pr_data)
    if pr is None:
        return

    is_draft = bool(pr_data.get("draft"))
    merged = bool(pr_data.get("merged") or pr_data.get("merged_at"))
    target_key = None
    if action in ("opened", "reopened", "ready_for_review") and not is_draft:
        target_key = "on_pr_open_state_id"
    elif action == "closed" and merged:
        target_key = "on_pr_merge_state_id"
    elif action == "closed" and not merged:
        target_key = "on_pr_close_state_id"

    if target_key:
        try:
            state = resolve_configured_state(config, link.project, target_key)
            if state is not None:
                for issue in pr.issues.all():
                    transition_issue_state(issue, state)
        except Exception as exc:
            log_exception(exc)

    if action in ("opened", "edited"):
        try:
            title_body = f"{pr_data.get('title') or ''}\n{pr_data.get('body') or ''}"
            apply_smart_commands(link.project, config, title_body)
        except Exception as exc:
            log_exception(exc)


def _handle_pull_request_review(config, link, payload):
    pr_data = payload.get("pull_request")
    review_data = payload.get("review")
    if not isinstance(pr_data, dict) or pr_data.get("number") is None:
        return
    pr = upsert_pull_request(link, pr_data)
    if pr is None:
        return
    number = pr.number
    token = get_config_token(config)
    reviews_map = None
    if token:
        try:
            fetched = github_request("GET", f"/repos/{link.owner}/{link.name}/pulls/{number}/reviews", token)
            if isinstance(fetched, list):
                reviews_map = build_reviews_map(fetched)
        except Exception as exc:
            log_exception(exc)
    if reviews_map is None:
        reviews_map = merge_review_into_map(pr.reviews, review_data if isinstance(review_data, dict) else {})
    requested = pr_data.get("requested_reviewers") if isinstance(pr_data.get("requested_reviewers"), list) else None
    pr.reviews = reviews_map
    pr.review_decision = compute_review_decision(reviews_map, requested)
    pr.last_synced_at = timezone.now()
    pr.save(update_fields=["reviews", "review_decision", "last_synced_at", "updated_at"])


def _handle_check_run(config, link, payload):
    data = payload.get("check_run")
    if not isinstance(data, dict) or data.get("id") is None:
        return
    pr = _resolve_pr_for_check(link, data)
    upsert_check_run(
        link,
        "check_run",
        data.get("id"),
        name=data.get("name") or "check_run",
        status=data.get("status") or "",
        conclusion=data.get("conclusion") or "",
        html_url=data.get("html_url") or "",
        head_sha=data.get("head_sha") or "",
        started_at=parse_github_datetime(data.get("started_at")),
        completed_at=parse_github_datetime(data.get("completed_at")),
        pull_request=pr,
        metadata={"output": data.get("output") or {}},
    )


def _handle_check_suite(config, link, payload):
    data = payload.get("check_suite")
    if not isinstance(data, dict) or data.get("id") is None:
        return
    pr = _resolve_pr_for_check(link, data)
    conclusion = data.get("conclusion") or ""
    status = data.get("status") or ("completed" if conclusion else "")
    app = data.get("app") if isinstance(data.get("app"), dict) else {}
    head_sha = data.get("head_sha") or ""
    html_url = data.get("html_url") or (
        f"https://github.com/{link.full_name}/commit/{head_sha}/checks" if head_sha else ""
    )
    upsert_check_run(
        link,
        "check_suite",
        data.get("id"),
        name=app.get("name") or "check_suite",
        status=status,
        conclusion=conclusion,
        html_url=html_url,
        head_sha=head_sha,
        started_at=parse_github_datetime(data.get("created_at") or data.get("started_at")),
        completed_at=parse_github_datetime(data.get("updated_at")) if conclusion or status == "completed" else None,
        pull_request=pr,
        metadata={"app": app.get("slug") or "", "head_branch": data.get("head_branch") or ""},
    )


def _handle_workflow_run(config, link, payload):
    data = payload.get("workflow_run")
    if not isinstance(data, dict) or data.get("id") is None:
        return
    pr = _resolve_pr_for_check(link, data)
    status = data.get("status") or ""
    upsert_check_run(
        link,
        "workflow_run",
        data.get("id"),
        name=data.get("name") or "workflow_run",
        status=status,
        conclusion=data.get("conclusion") or "",
        html_url=data.get("html_url") or "",
        head_sha=data.get("head_sha") or "",
        started_at=parse_github_datetime(data.get("run_started_at") or data.get("created_at")),
        completed_at=parse_github_datetime(data.get("updated_at")) if status == "completed" else None,
        pull_request=pr,
        metadata={
            "event": data.get("event") or "",
            "run_number": data.get("run_number"),
        },
    )


def _handle_deployment(config, link, payload):
    data = payload.get("deployment")
    if not isinstance(data, dict) or data.get("id") is None:
        return
    status_data = payload.get("deployment_status") if isinstance(payload.get("deployment_status"), dict) else {}
    environment = status_data.get("environment") or data.get("environment") or ""
    state = status_data.get("state") or data.get("state") or "created"
    description = status_data.get("description") or data.get("description") or ""
    html_url = (
        status_data.get("target_url")
        or status_data.get("environment_url")
        or data.get("html_url")
        or ""
    )
    sha = data.get("sha") or ""
    ref = data.get("ref") or ""
    pr = find_pr_for_sha(link, sha) if sha else None
    deployment = upsert_deployment(
        link,
        data.get("id"),
        environment=environment,
        state=state,
        description=description,
        html_url=html_url,
        sha=sha,
        ref=ref,
        pull_request=pr,
        metadata={
            "environment_url": status_data.get("environment_url") or "",
            "log_url": status_data.get("log_url") or "",
        },
    )
    if deployment is None:
        return
    issues = list(link_text_to_issues(link.project, ref))
    if sha:
        commit = GithubCommit.objects.filter(repository=link, sha=sha).first()
        if commit is not None:
            issues.extend(list(commit.issues.all()))
    if issues:
        unique_issues = {issue.id: issue for issue in issues}
        deployment.issues.add(*unique_issues.values())


def _handle_create(config, link, payload):
    if payload.get("ref_type") != "branch":
        return
    ref = payload.get("ref") or ""
    if not ref:
        return
    try:
        upsert_branch(link, ref, head_sha="", is_default=False, html_url=f"{link.html_url}/tree/{ref}")
    except Exception as exc:
        log_exception(exc)


_HANDLERS = {
    "push": _handle_push,
    "pull_request": _handle_pull_request,
    "pull_request_review": _handle_pull_request_review,
    "check_run": _handle_check_run,
    "check_suite": _handle_check_suite,
    "workflow_run": _handle_workflow_run,
    "deployment": _handle_deployment,
    "deployment_status": _handle_deployment,
    "create": _handle_create,
}


def process_webhook_event(config, event, payload):
    if not isinstance(payload, dict):
        return
    if event == "ping":
        return
    handler = _HANDLERS.get(event)
    if handler is None:
        return
    repo_data = payload.get("repository") if isinstance(payload.get("repository"), dict) else {}
    link = _resolve_repository_link(
        config,
        repo_id=repo_data.get("id"),
        full_name=repo_data.get("full_name"),
    )
    if link is None:
        return
    try:
        handler(config, link, payload)
    except Exception as exc:
        log_exception(exc)


def _sync_error_message(exc):
    if isinstance(exc, GithubAPIError):
        return exc.message
    return "Unexpected error while syncing with GitHub."


def sync_repository(link):
    stats = {
        "pull_requests": 0,
        "commits": 0,
        "branches": 0,
        "checks": 0,
        "error": None,
    }
    errors = []
    config = link.integration
    token = get_config_token(config)
    if not token:
        message = "GitHub integration is not connected."
        link.last_error = message
        link.save(update_fields=["last_error", "updated_at"])
        stats["error"] = message
        return stats

    owner, name = link.owner, link.name
    default_branch = link.default_branch or "main"
    open_pr_heads = []

    try:
        pulls = _github_paginated_items(
            f"/repos/{owner}/{name}/pulls",
            token,
            params={"state": "all", "sort": "updated", "direction": "desc"},
            max_items=SYNC_PR_LIMIT,
        )
        for summary in pulls:
            try:
                if not isinstance(summary, dict) or summary.get("number") is None:
                    continue
                number = summary.get("number")
                pr_payload = summary
                has_detail = all(
                    key in summary
                    for key in ("additions", "deletions", "changed_files", "commits", "head", "base", "body")
                )
                if not has_detail:
                    pr_payload = github_request("GET", f"/repos/{owner}/{name}/pulls/{number}", token)
                reviews_map = None
                try:
                    fetched_reviews = github_request(
                        "GET", f"/repos/{owner}/{name}/pulls/{number}/reviews", token
                    )
                    if isinstance(fetched_reviews, list):
                        reviews_map = build_reviews_map(fetched_reviews)
                except Exception as exc:
                    log_exception(exc)
                if reviews_map is not None:
                    pr = upsert_pull_request(link, pr_payload, reviews=reviews_map)
                else:
                    pr = upsert_pull_request(link, pr_payload)
                if pr is None:
                    continue
                stats["pull_requests"] += 1
                head_sha = ""
                if isinstance(pr_payload.get("head"), dict):
                    head_sha = pr_payload["head"].get("sha") or ""
                if pr.state == "open" and head_sha:
                    open_pr_heads.append((pr, head_sha))
            except Exception as exc:
                log_exception(exc)
                errors.append(_sync_error_message(exc))
    except Exception as exc:
        log_exception(exc)
        errors.append(_sync_error_message(exc))

    try:
        commits = _github_paginated_items(
            f"/repos/{owner}/{name}/commits",
            token,
            max_items=SYNC_COMMIT_LIMIT,
        )
        for commit_data in commits:
            try:
                if not isinstance(commit_data, dict):
                    continue
                commit = upsert_commit(link, commit_data, branch=default_branch)
                if commit is not None:
                    stats["commits"] += 1
            except Exception as exc:
                log_exception(exc)
                errors.append(_sync_error_message(exc))
    except Exception as exc:
        log_exception(exc)
        errors.append(_sync_error_message(exc))

    try:
        branches = _github_paginated_items(
            f"/repos/{owner}/{name}/branches",
            token,
            max_items=SYNC_BRANCH_LIMIT,
        )
        for branch_data in branches:
            try:
                if not isinstance(branch_data, dict) or not branch_data.get("name"):
                    continue
                head_sha = ""
                if isinstance(branch_data.get("commit"), dict):
                    head_sha = branch_data["commit"].get("sha") or ""
                upsert_branch(
                    link,
                    branch_data["name"],
                    head_sha=head_sha,
                    is_default=(branch_data["name"] == default_branch),
                )
                stats["branches"] += 1
            except Exception as exc:
                log_exception(exc)
                errors.append(_sync_error_message(exc))
    except Exception as exc:
        log_exception(exc)
        errors.append(_sync_error_message(exc))

    for pr, head_sha in open_pr_heads:
        try:
            runs = _github_paginated_items(
                f"/repos/{owner}/{name}/commits/{head_sha}/check-runs",
                token,
                max_items=SYNC_CHECK_RUN_LIMIT,
                list_key="check_runs",
            )
            for run in runs:
                try:
                    if not isinstance(run, dict) or run.get("id") is None:
                        continue
                    upsert_check_run(
                        link,
                        "check_run",
                        run.get("id"),
                        name=run.get("name") or "check_run",
                        status=run.get("status") or "",
                        conclusion=run.get("conclusion") or "",
                        html_url=run.get("html_url") or "",
                        head_sha=run.get("head_sha") or head_sha,
                        started_at=parse_github_datetime(run.get("started_at")),
                        completed_at=parse_github_datetime(run.get("completed_at")),
                        pull_request=pr,
                        metadata={"output": run.get("output") or {}},
                        recompute=False,
                    )
                    stats["checks"] += 1
                except Exception as exc:
                    log_exception(exc)
                    errors.append(_sync_error_message(exc))
            recompute_pr_checks(pr)
        except Exception as exc:
            log_exception(exc)
            errors.append(_sync_error_message(exc))

    link.last_synced_at = timezone.now()
    link.last_error = "; ".join(dict.fromkeys(error for error in errors if error))[:2000]
    link.save(update_fields=["last_synced_at", "last_error", "updated_at"])
    stats["error"] = link.last_error or None
    return stats
