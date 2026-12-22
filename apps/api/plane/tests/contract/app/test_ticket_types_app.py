# Copyright (c) 2023-present Plane Software, Inc. and contributors
# SPDX-License-Identifier: AGPL-3.0-only
# See the LICENSE file for details.

from uuid import uuid4

import pytest
from rest_framework import status
from rest_framework.test import APIClient

from plane.db.models import (
    DraftIssue,
    Issue,
    IssueType,
    Project,
    ProjectMember,
    State,
    User,
    Workspace,
    WorkspaceMember,
)
from plane.utils.issue_types import ensure_builtin_issue_types

LIST_URL = "/api/workspaces/{slug}/ticket-types/"
DETAIL_URL = "/api/workspaces/{slug}/ticket-types/{pk}/"
RESTORE_URL = "/api/workspaces/{slug}/ticket-types/{pk}/restore/"

EXPECTED_FIELDS = {
    "id",
    "name",
    "description",
    "logo_props",
    "can_have_children",
    "allowed_child_type_ids",
    "allowed_child_types",
    "is_default",
    "is_epic",
    "is_active",
    "is_deleted",
    "deleted_at",
    "created_at",
    "updated_at",
}


@pytest.fixture
def types(db, workspace):
    return ensure_builtin_issue_types(IssueType, workspace.id)


@pytest.fixture
def project(db, workspace, create_user):
    project = Project.objects.create(
        name="Ticket Type Project",
        identifier="TTP",
        workspace=workspace,
        created_by=create_user,
    )
    ProjectMember.objects.create(project=project, member=create_user, role=20, is_active=True)
    return project


@pytest.fixture
def state(db, workspace, project):
    return State.objects.create(
        name="Backlog",
        project=project,
        workspace=workspace,
        group="backlog",
        default=True,
    )


@pytest.fixture
def member_user(db, workspace):
    unique_id = uuid4().hex[:8]
    user = User.objects.create(
        email=f"member-{unique_id}@plane.so",
        username=f"member_{unique_id}",
        first_name="Member",
        last_name="User",
    )
    user.set_password("test-password")
    user.save()
    WorkspaceMember.objects.create(workspace=workspace, member=user, role=15)
    return user


@pytest.fixture
def member_client(member_user):
    client = APIClient()
    client.force_authenticate(user=member_user)
    return client


def _create_type(client, workspace, **payload):
    payload.setdefault("name", f"Custom {uuid4().hex[:6]}")
    return client.post(LIST_URL.format(slug=workspace.slug), payload, format="json")


@pytest.mark.contract
class TestTicketTypeSeedingAndList:
    @pytest.mark.django_db
    def test_builtin_types_match_contract(self, session_client, workspace, types):
        response = session_client.get(LIST_URL.format(slug=workspace.slug))

        assert response.status_code == status.HTTP_200_OK, response.data
        rows = response.data
        assert [row["name"] for row in rows] == ["Epic", "Story", "Task", "Spike", "Bug"]
        for row in rows:
            assert set(row.keys()) == EXPECTED_FIELDS
            assert row["is_deleted"] is False
            assert row["deleted_at"] is None
        by_name = {row["name"]: row for row in rows}
        assert by_name["Epic"]["is_epic"] is True
        assert by_name["Epic"]["can_have_children"] is True
        assert set(by_name["Epic"]["allowed_child_type_ids"]) == {
            str(types[name].id) for name in ("task", "story", "bug", "spike")
        }
        assert by_name["Story"]["can_have_children"] is True
        assert set(by_name["Story"]["allowed_child_type_ids"]) == {str(types[name].id) for name in ("task", "bug")}
        assert by_name["Task"]["is_default"] is True
        assert by_name["Task"]["logo_props"] == {
            "in_use": "icon",
            "icon": {"name": "check-square", "color": "#3B82F6", "background_color": "#3B82F614"},
        }
        for name in ("Task", "Spike", "Bug"):
            assert by_name[name]["can_have_children"] is False
            assert by_name[name]["allowed_child_type_ids"] == []
        assert {col["name"] for col in by_name["Epic"]["allowed_child_types"]} == {"Task", "Story", "Bug", "Spike"}

    @pytest.mark.django_db
    def test_member_can_list_but_cannot_mutate(self, member_client, session_client, workspace, types, project, state):
        list_response = member_client.get(LIST_URL.format(slug=workspace.slug))
        assert list_response.status_code == status.HTTP_200_OK
        assert len(list_response.data) == 5

        create_response = member_client.post(
            LIST_URL.format(slug=workspace.slug), {"name": "Member Type"}, format="json"
        )
        assert create_response.status_code == status.HTTP_403_FORBIDDEN

        custom = _create_type(session_client, workspace)
        assert custom.status_code == status.HTTP_201_CREATED
        detail_url = DETAIL_URL.format(slug=workspace.slug, pk=custom.data["id"])
        patch_response = member_client.patch(detail_url, {"name": "Renamed"}, format="json")
        assert patch_response.status_code == status.HTTP_403_FORBIDDEN
        delete_response = member_client.delete(detail_url)
        assert delete_response.status_code == status.HTTP_403_FORBIDDEN

        assert session_client.delete(detail_url).status_code == status.HTTP_204_NO_CONTENT
        restore_response = member_client.post(
            RESTORE_URL.format(slug=workspace.slug, pk=custom.data["id"]), {}, format="json"
        )
        assert restore_response.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.django_db
    def test_list_deterministic_ordering(self, session_client, workspace, types):
        response = session_client.get(LIST_URL.format(slug=workspace.slug))
        assert response.status_code == status.HTTP_200_OK
        expected = list(
            IssueType.objects.filter(workspace=workspace).order_by("created_at", "id").values_list("id", flat=True)
        )
        assert [row["id"] for row in response.data] == [str(item) for item in expected]


@pytest.mark.contract
class TestTicketTypeValidation:
    @pytest.mark.django_db
    def test_name_is_trimmed_and_validated(self, session_client, workspace, types):
        response = session_client.post(
            LIST_URL.format(slug=workspace.slug),
            {"name": "  Design  ", "description": "Design work"},
            format="json",
        )
        assert response.status_code == status.HTTP_201_CREATED, response.data
        assert response.data["name"] == "Design"

        for name in ["", "   "]:
            blank = session_client.post(LIST_URL.format(slug=workspace.slug), {"name": name}, format="json")
            assert blank.status_code == status.HTTP_400_BAD_REQUEST

        duplicate = session_client.post(LIST_URL.format(slug=workspace.slug), {"name": " EPIC "}, format="json")
        assert duplicate.status_code == status.HTTP_400_BAD_REQUEST

        case_duplicate = session_client.post(LIST_URL.format(slug=workspace.slug), {"name": "design"}, format="json")
        assert case_duplicate.status_code == status.HTTP_400_BAD_REQUEST

        same_name_patch = session_client.patch(
            DETAIL_URL.format(slug=workspace.slug, pk=response.data["id"]),
            {"name": "  design  "},
            format="json",
        )
        assert same_name_patch.status_code == status.HTTP_200_OK

        rename_conflict = session_client.patch(
            DETAIL_URL.format(slug=workspace.slug, pk=response.data["id"]),
            {"name": "Epic"},
            format="json",
        )
        assert rename_conflict.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_logo_props_shape_validation(self, session_client, workspace, types):
        url = LIST_URL.format(slug=workspace.slug)
        invalid_payloads = [
            "not-an-object",
            {"in_use": "bad"},
            {"in_use": "icon"},
            {"in_use": "icon", "icon": {"color": "#fff"}},
            {"in_use": "icon", "icon": {"name": "star"}},
            {"in_use": "icon", "icon": {"name": " ", "color": "#fff"}},
            {"in_use": "emoji", "emoji": "not-an-object"},
        ]
        for index, logo_props in enumerate(invalid_payloads):
            response = session_client.post(
                url, {"name": f"Invalid Logo {index}", "logo_props": logo_props}, format="json"
            )
            assert response.status_code == status.HTTP_400_BAD_REQUEST, logo_props

        valid = session_client.post(
            url,
            {
                "name": "Valid Logo",
                "logo_props": {
                    "in_use": "icon",
                    "icon": {"name": "star", "color": "#123456", "background_color": "#12345614"},
                },
            },
            format="json",
        )
        assert valid.status_code == status.HTTP_201_CREATED, valid.data

        null_description = session_client.post(url, {"name": "Null Description", "description": None}, format="json")
        assert null_description.status_code == status.HTTP_201_CREATED, null_description.data
        assert null_description.data["description"] == ""

    @pytest.mark.django_db
    def test_allowed_children_rules(self, session_client, workspace, types, project):
        other_workspace = Workspace.objects.create(name="Other", slug="other-workspace", owner=workspace.owner)
        other_type = IssueType.objects.create(name="Other Type", workspace=other_workspace)

        deleted_type = _create_type(session_client, workspace, name="Deleted Type")
        assert deleted_type.status_code == status.HTTP_201_CREATED
        assert (
            session_client.delete(DETAIL_URL.format(slug=workspace.slug, pk=deleted_type.data["id"])).status_code
            == status.HTTP_204_NO_CONTENT
        )

        url = LIST_URL.format(slug=workspace.slug)
        cross_workspace = session_client.post(
            url,
            {"name": "Cross", "can_have_children": True, "allowed_child_type_ids": [str(other_type.id)]},
            format="json",
        )
        assert cross_workspace.status_code == status.HTTP_400_BAD_REQUEST

        deleted_child = session_client.post(
            url,
            {
                "name": "Uses Deleted",
                "can_have_children": True,
                "allowed_child_type_ids": [deleted_type.data["id"]],
            },
            format="json",
        )
        assert deleted_child.status_code == status.HTTP_400_BAD_REQUEST

        no_children_with_ids = session_client.post(
            url,
            {"name": "False With Ids", "can_have_children": False, "allowed_child_type_ids": [str(types["task"].id)]},
            format="json",
        )
        assert no_children_with_ids.status_code == status.HTTP_400_BAD_REQUEST

        duplicate_ids = session_client.post(
            url,
            {
                "name": "Dupes",
                "can_have_children": True,
                "allowed_child_type_ids": [str(types["task"].id), str(types["task"].id)],
            },
            format="json",
        )
        assert duplicate_ids.status_code == status.HTTP_400_BAD_REQUEST

        parent = _create_type(
            session_client,
            workspace,
            name="Parent Type",
            can_have_children=True,
            allowed_child_type_ids=[],
        )
        assert parent.status_code == status.HTTP_201_CREATED
        parent_url = DETAIL_URL.format(slug=workspace.slug, pk=parent.data["id"])
        self_child = session_client.patch(parent_url, {"allowed_child_type_ids": [parent.data["id"]]}, format="json")
        assert self_child.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_allowed_children_cycle_rejected(self, session_client, workspace, types):
        a = _create_type(session_client, workspace, name="A", can_have_children=True)
        b = _create_type(session_client, workspace, name="B", can_have_children=True)
        c = _create_type(session_client, workspace, name="C", can_have_children=True)
        a_url = DETAIL_URL.format(slug=workspace.slug, pk=a.data["id"])
        b_url = DETAIL_URL.format(slug=workspace.slug, pk=b.data["id"])
        c_url = DETAIL_URL.format(slug=workspace.slug, pk=c.data["id"])

        assert (
            session_client.patch(a_url, {"allowed_child_type_ids": [b.data["id"]]}, format="json").status_code
            == status.HTTP_200_OK
        )
        assert (
            session_client.patch(b_url, {"allowed_child_type_ids": [c.data["id"]]}, format="json").status_code
            == status.HTTP_200_OK
        )
        cycle = session_client.patch(c_url, {"allowed_child_type_ids": [a.data["id"]]}, format="json")
        assert cycle.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_clears_allowed_children_when_can_have_children_is_false(self, session_client, workspace, types):
        created = _create_type(
            session_client,
            workspace,
            name="Toggle",
            can_have_children=True,
            allowed_child_type_ids=[str(types["task"].id)],
        )
        assert created.status_code == status.HTTP_201_CREATED
        detail_url = DETAIL_URL.format(slug=workspace.slug, pk=created.data["id"])
        patched = session_client.patch(detail_url, {"can_have_children": False}, format="json")
        assert patched.status_code == status.HTTP_200_OK, patched.data
        assert patched.data["can_have_children"] is False
        assert patched.data["allowed_child_type_ids"] == []


@pytest.mark.contract
class TestTicketTypeDefaultsAndHierarchyGuards:
    @pytest.mark.django_db
    def test_create_or_set_default_unsets_previous_default(self, session_client, workspace, types):
        ops = _create_type(session_client, workspace, name="Ops", is_default=True)
        assert ops.status_code == status.HTTP_201_CREATED
        assert ops.data["is_default"] is True
        types["task"].refresh_from_db()
        assert types["task"].is_default is False

        task_url = DETAIL_URL.format(slug=workspace.slug, pk=types["task"].id)
        set_task_default = session_client.patch(task_url, {"is_default": True}, format="json")
        assert set_task_default.status_code == status.HTTP_200_OK
        assert set_task_default.data["is_default"] is True
        ops_db = IssueType.objects.get(pk=ops.data["id"])
        assert ops_db.is_default is False

    @pytest.mark.django_db
    def test_cannot_unset_default_or_delete_default(self, session_client, workspace, types):
        task_url = DETAIL_URL.format(slug=workspace.slug, pk=types["task"].id)
        unset = session_client.patch(task_url, {"is_default": False}, format="json")
        assert unset.status_code == status.HTTP_400_BAD_REQUEST

        delete_default = session_client.delete(task_url)
        assert delete_default.status_code in (status.HTTP_400_BAD_REQUEST, status.HTTP_409_CONFLICT)

    @pytest.mark.django_db
    def test_rules_edit_blocked_when_existing_hierarchy_breaks(self, session_client, workspace, types, project, state):
        container = _create_type(
            session_client,
            workspace,
            name="Container",
            can_have_children=True,
            allowed_child_type_ids=[str(types["task"].id)],
        )
        assert container.status_code == status.HTTP_201_CREATED
        container_url = DETAIL_URL.format(slug=workspace.slug, pk=container.data["id"])
        container_type = IssueType.objects.get(pk=container.data["id"])

        parent = Issue.objects.create(
            name="Parent",
            workspace=workspace,
            project=project,
            state=state,
            type=container_type,
        )
        Issue.objects.create(
            name="Child",
            workspace=workspace,
            project=project,
            state=state,
            type=types["task"],
            parent=parent,
        )

        disable = session_client.patch(container_url, {"can_have_children": False}, format="json")
        assert disable.status_code == status.HTTP_400_BAD_REQUEST

        remove_used = session_client.patch(container_url, {"allowed_child_type_ids": []}, format="json")
        assert remove_used.status_code == status.HTTP_400_BAD_REQUEST

        add_bug = session_client.patch(
            container_url,
            {"allowed_child_type_ids": [str(types["task"].id), str(types["bug"].id)]},
            format="json",
        )
        assert add_bug.status_code == status.HTTP_200_OK
        assert set(add_bug.data["allowed_child_type_ids"]) == {str(types["task"].id), str(types["bug"].id)}

        unused = _create_type(
            session_client,
            workspace,
            name="Unused",
            can_have_children=True,
            allowed_child_type_ids=[str(types["task"].id)],
        )
        unused_url = DETAIL_URL.format(slug=workspace.slug, pk=unused.data["id"])
        disable_unused = session_client.patch(unused_url, {"can_have_children": False}, format="json")
        assert disable_unused.status_code == status.HTTP_200_OK
        assert disable_unused.data["allowed_child_type_ids"] == []


@pytest.mark.contract
class TestTicketTypeDeleteRestore:
    @pytest.mark.django_db
    def test_delete_blocked_when_used_by_issue_or_draft(self, session_client, workspace, types, project, state):
        used = _create_type(session_client, workspace, name="Used")
        used_url = DETAIL_URL.format(slug=workspace.slug, pk=used.data["id"])
        Issue.objects.create(
            name="Typed issue",
            workspace=workspace,
            project=project,
            state=state,
            type=IssueType.objects.get(pk=used.data["id"]),
        )
        response = session_client.delete(used_url)
        assert response.status_code in (status.HTTP_400_BAD_REQUEST, status.HTTP_409_CONFLICT)
        assert "used" in str(response.data).lower()

        draft_used = _create_type(session_client, workspace, name="Draft Used")
        draft_url = DETAIL_URL.format(slug=workspace.slug, pk=draft_used.data["id"])
        DraftIssue.objects.create(
            name="Draft",
            workspace=workspace,
            project=project,
            state=state,
            type=IssueType.objects.get(pk=draft_used.data["id"]),
        )
        draft_response = session_client.delete(draft_url)
        assert draft_response.status_code in (status.HTTP_400_BAD_REQUEST, status.HTTP_409_CONFLICT)

    @pytest.mark.django_db
    def test_soft_delete_list_include_deleted_and_restore(self, session_client, workspace, types):
        created = _create_type(session_client, workspace, name="Temporary")
        assert created.status_code == status.HTTP_201_CREATED
        type_id = created.data["id"]
        detail_url = DETAIL_URL.format(slug=workspace.slug, pk=type_id)

        deleted = session_client.delete(detail_url)
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        assert IssueType.all_objects.filter(pk=type_id, deleted_at__isnull=False).exists()
        assert not IssueType.objects.filter(pk=type_id).exists()

        live_list = session_client.get(LIST_URL.format(slug=workspace.slug))
        assert type_id not in [row["id"] for row in live_list.data]

        include_deleted = session_client.get(LIST_URL.format(slug=workspace.slug), {"include_deleted": "true"})
        assert include_deleted.status_code == status.HTTP_200_OK
        row = next(item for item in include_deleted.data if item["id"] == type_id)
        assert row["is_deleted"] is True
        assert row["deleted_at"] is not None

        detail_deleted = session_client.get(detail_url)
        assert detail_deleted.status_code == status.HTTP_200_OK
        assert detail_deleted.data["is_deleted"] is True

        restored = session_client.post(RESTORE_URL.format(slug=workspace.slug, pk=type_id), {}, format="json")
        assert restored.status_code == status.HTTP_200_OK, restored.data
        assert restored.data["id"] == type_id
        assert restored.data["is_deleted"] is False
        assert restored.data["deleted_at"] is None
        assert IssueType.objects.filter(pk=type_id).exists()

        restore_again = session_client.post(RESTORE_URL.format(slug=workspace.slug, pk=type_id), {}, format="json")
        assert restore_again.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_restore_rejects_name_conflict(self, session_client, workspace, types):
        created = _create_type(session_client, workspace, name="Conflict")
        type_id = created.data["id"]
        assert session_client.delete(DETAIL_URL.format(slug=workspace.slug, pk=type_id)).status_code == 204

        replacement = _create_type(session_client, workspace, name=" conflict ")
        assert replacement.status_code == status.HTTP_201_CREATED

        restored = session_client.post(RESTORE_URL.format(slug=workspace.slug, pk=type_id), {}, format="json")
        assert restored.status_code == status.HTTP_400_BAD_REQUEST

    @pytest.mark.django_db
    def test_delete_removes_type_from_parent_allowed_children(self, session_client, workspace, types):
        child = _create_type(session_client, workspace, name="Removable Child")
        parent = _create_type(
            session_client,
            workspace,
            name="Parent Of Removable",
            can_have_children=True,
            allowed_child_type_ids=[child.data["id"]],
        )
        assert parent.status_code == status.HTTP_201_CREATED
        deleted = session_client.delete(DETAIL_URL.format(slug=workspace.slug, pk=child.data["id"]))
        assert deleted.status_code == status.HTTP_204_NO_CONTENT
        parent_detail = session_client.get(DETAIL_URL.format(slug=workspace.slug, pk=parent.data["id"]))
        assert parent_detail.status_code == status.HTTP_200_OK
        assert parent_detail.data["allowed_child_type_ids"] == []

    @pytest.mark.django_db
    def test_member_cannot_retrieve_deleted_type(self, member_client, session_client, workspace, types):
        created = _create_type(session_client, workspace, name="Deleted Detail")
        type_id = created.data["id"]
        assert session_client.delete(DETAIL_URL.format(slug=workspace.slug, pk=type_id)).status_code == 204
        response = member_client.get(DETAIL_URL.format(slug=workspace.slug, pk=type_id))
        assert response.status_code == status.HTTP_404_NOT_FOUND
