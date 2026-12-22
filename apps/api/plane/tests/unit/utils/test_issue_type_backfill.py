# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

import pytest
from plane.db.models import Issue, IssueLabel, IssueType, Label, Project, ProjectMember
from plane.utils.issue_types import backfill_workspace_issue_types, ensure_builtin_issue_types


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Backfill Project",
        identifier="BF",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


def _make_issue(name, workspace, project, parent=None):
    return Issue.objects.create(
        name=name,
        workspace=workspace,
        project=project,
        parent=parent,
    )


def _run_backfill(workspace):
    return backfill_workspace_issue_types(IssueType, Issue, Label, IssueLabel, workspace.id)


@pytest.mark.unit
class TestIssueTypeBackfill:
    @pytest.mark.django_db
    def test_backfill_maps_labels_parents_spikes_and_types_every_issue(self, workspace, project):
        epic_label = Label.objects.create(name="  EpIc  ", project=project, workspace=workspace)
        epic_parent = _make_issue("Epic parent", workspace, project)
        epic_child = _make_issue("Epic child", workspace, project, parent=epic_parent)
        IssueLabel.objects.create(issue=epic_parent, label=epic_label, project=project, workspace=workspace)
        IssueLabel.objects.create(issue=epic_child, label=epic_label, project=project, workspace=workspace)

        spike_child = _make_issue("Spike: investigate cache", workspace, project)
        spike_parent = _make_issue("Parent with spike", workspace, project)
        spike_child.parent = spike_parent
        spike_child.save()

        task_child = _make_issue("Task child", workspace, project)
        story_parent = _make_issue("Parent with task", workspace, project)
        task_child.parent = story_parent
        task_child.save()

        untyped_leaf = _make_issue("Regular work", workspace, project)
        prefixed_leaf = _make_issue("  SPIKE: investigate", workspace, project)
        typed_leaf = _make_issue("Already typed", workspace, project)
        custom_type = IssueType.objects.create(name="Custom", workspace=workspace)
        typed_leaf.type = custom_type
        typed_leaf.save()

        _run_backfill(workspace)

        types = {
            issue_type.name.strip().lower(): issue_type for issue_type in IssueType.objects.filter(workspace=workspace)
        }
        assert set(types) >= {"epic", "story", "task", "spike", "bug"}
        assert types["task"].is_default is True

        def type_name(issue):
            issue.refresh_from_db()
            return {value.id: key for key, value in types.items()}.get(issue.type_id, "custom")

        assert type_name(epic_parent) == "epic"
        assert type_name(epic_child) == "epic"
        assert type_name(spike_child) == "spike"
        assert type_name(spike_parent) == "epic"
        assert type_name(task_child) == "task"
        assert type_name(story_parent) == "story"
        assert type_name(untyped_leaf) == "task"
        assert type_name(prefixed_leaf) == "spike"
        assert type_name(typed_leaf) == "custom"

        for issue in Issue.objects.filter(workspace=workspace):
            assert issue.type_id is not None

        assert not IssueLabel.objects.filter(issue=epic_parent).exists()
        assert not IssueLabel.objects.filter(issue=epic_child).exists()
        assert not Label.objects.filter(pk=epic_label.pk).exists()
        assert Label.all_objects.filter(pk=epic_label.pk, deleted_at__isnull=False).exists()

        for parent in (epic_parent, spike_parent, story_parent):
            parent.refresh_from_db()
            allowed = set(parent.type.allowed_child_types.values_list("id", flat=True))
            for child in Issue.objects.filter(parent=parent):
                assert child.type_id in allowed

    @pytest.mark.django_db
    def test_backfill_handles_nested_parents_without_invalid_hierarchy(self, workspace, project):
        leaf = _make_issue("Leaf", workspace, project)
        middle = _make_issue("Middle", workspace, project, parent=leaf)
        top = _make_issue("Top", workspace, project, parent=middle)

        _run_backfill(workspace)

        types = {
            issue_type.name.strip().lower(): issue_type for issue_type in IssueType.objects.filter(workspace=workspace)
        }
        leaf.refresh_from_db()
        middle.refresh_from_db()
        top.refresh_from_db()
        assert top.type_id == types["task"].id
        assert middle.type_id == types["story"].id
        assert leaf.type_id == types["epic"].id
        assert top.type_id in set(middle.type.allowed_child_types.values_list("id", flat=True))
        assert middle.type_id in set(leaf.type.allowed_child_types.values_list("id", flat=True))

    @pytest.mark.django_db
    def test_backfill_is_idempotent(self, workspace, project):
        parent = _make_issue("Parent", workspace, project)
        _make_issue("Child", workspace, project, parent=parent)
        leaf = _make_issue("Spike: one", workspace, project)

        _run_backfill(workspace)
        first_types = list(
            IssueType.objects.filter(workspace=workspace).order_by("name").values_list("id", "name", "is_default")
        )
        first_issues = list(
            Issue.objects.filter(workspace=workspace).order_by("id").values_list("id", "type_id", "parent_id")
        )

        _run_backfill(workspace)
        second_types = list(
            IssueType.objects.filter(workspace=workspace).order_by("name").values_list("id", "name", "is_default")
        )
        second_issues = list(
            Issue.objects.filter(workspace=workspace).order_by("id").values_list("id", "type_id", "parent_id")
        )

        assert first_types == second_types
        assert first_issues == second_issues
        assert len(first_types) == 5
        assert Issue.objects.get(pk=leaf.pk).type_id is not None

    @pytest.mark.django_db
    def test_ensure_builtin_matches_live_type_by_trimmed_case_insensitive_name(self, workspace):
        existing = IssueType.objects.create(name="  ePiC ", workspace=workspace)
        existing_story = IssueType.objects.create(name="Story", workspace=workspace)

        resolved = ensure_builtin_issue_types(IssueType, workspace.id)

        assert resolved["epic"].id == existing.id
        assert resolved["story"].id == existing_story.id
        assert IssueType.objects.filter(workspace=workspace).count() == 5
        existing.refresh_from_db()
        assert existing.name == "ePiC"
        assert existing.can_have_children is True
        assert existing.is_epic is True
        assert resolved["task"].is_default is True
        assert resolved["epic"].allowed_child_types.filter(pk=resolved["spike"].id).exists()
        assert not resolved["story"].allowed_child_types.filter(pk=resolved["spike"].id).exists()
