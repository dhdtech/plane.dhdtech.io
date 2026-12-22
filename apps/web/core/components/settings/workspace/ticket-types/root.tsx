/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useEffect, useState } from "react";
import { observer } from "mobx-react";
// plane imports
import { EUserPermissions, EUserPermissionsLevel } from "@plane/constants";
import { useTranslation } from "@plane/i18n";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TTicketType } from "@plane/types";
import { ToggleSwitch } from "@plane/ui";
import { cn } from "@plane/utils";
// components
import { EmptyStateCompact } from "@plane/propel/empty-state";
import { TicketTypeIcon } from "@/components/ticket-types";
import { SettingsHeading } from "@/components/settings/heading";
// helpers
import { ensureTicketTypeLogoProps, getApiErrorMessage } from "@/helpers/ticket-type.helper";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";
import { useUserPermissions } from "@/hooks/store/user";
// local imports
import { TicketTypeFormModal } from "./ticket-type-form-modal";

type Props = {
  workspaceSlug: string;
};

export const WorkspaceTicketTypesSettings = observer(function WorkspaceTicketTypesSettings(props: Props) {
  const { workspaceSlug } = props;
  const { t } = useTranslation();
  const { allowPermissions } = useUserPermissions();
  const {
    fetchedMap,
    fetchTicketTypes,
    getLiveTicketTypes,
    getDeletedTicketTypes,
    getTypeById,
    deleteTicketType,
    restoreTicketType,
    updateTicketType,
  } = useTicketType();
  const [showDeleted, setShowDeleted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingType, setEditingType] = useState<TTicketType | null>(null);

  const canManage = allowPermissions([EUserPermissions.ADMIN], EUserPermissionsLevel.WORKSPACE, workspaceSlug);
  const isLoaded = !!fetchedMap[workspaceSlug];
  const liveTypes = getLiveTicketTypes(workspaceSlug);
  const deletedTypes = getDeletedTicketTypes(workspaceSlug);

  useEffect(() => {
    if (workspaceSlug && !fetchedMap[workspaceSlug]) {
      void fetchTicketTypes(workspaceSlug, true).catch(() => []);
    }
  }, [workspaceSlug, fetchedMap, fetchTicketTypes]);

  const handleCreate = () => {
    setEditingType(null);
    setIsModalOpen(true);
  };

  const handleEdit = (ticketType: TTicketType) => {
    setEditingType(ticketType);
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setEditingType(null);
  };

  const handleSetDefault = async (ticketType: TTicketType) => {
    try {
      await updateTicketType(workspaceSlug, ticketType.id, { is_default: true });
      setToast({
        type: TOAST_TYPE.SUCCESS,
        title: t("common.success"),
        message: t("workspace_settings.settings.ticket_types.default_success"),
      });
    } catch (error) {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("common.error.label"),
        message: getApiErrorMessage(error, t("workspace_settings.settings.ticket_types.action_failed")),
      });
    }
  };

  const handleDelete = async (ticketType: TTicketType) => {
    try {
      await deleteTicketType(workspaceSlug, ticketType.id);
      setToast({
        type: TOAST_TYPE.SUCCESS,
        title: t("common.success"),
        message: t("workspace_settings.settings.ticket_types.delete_success"),
      });
    } catch (error) {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("common.error.label"),
        message: getApiErrorMessage(error, t("workspace_settings.settings.ticket_types.action_failed")),
      });
    }
  };

  const handleRestore = async (ticketType: TTicketType) => {
    try {
      await restoreTicketType(workspaceSlug, ticketType.id);
      setToast({
        type: TOAST_TYPE.SUCCESS,
        title: t("common.success"),
        message: t("workspace_settings.settings.ticket_types.restore_success"),
      });
    } catch (error) {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("common.error.label"),
        message: getApiErrorMessage(error, t("workspace_settings.settings.ticket_types.action_failed")),
      });
    }
  };

  const renderTypeRow = (ticketType: TTicketType) => {
    const childTypeNames = (ticketType.allowed_child_types?.length
      ? ticketType.allowed_child_types.map((type) => type.name)
      : (ticketType.allowed_child_type_ids ?? [])
          .map((id) => getTypeById(id)?.name)
          .filter((value): value is string => !!value)
    ).filter(Boolean);
    const rulesSummary = ticketType.can_have_children
      ? childTypeNames.length > 0
        ? t("workspace_settings.settings.ticket_types.child_rules", { types: childTypeNames.join(", ") })
        : t("workspace_settings.settings.ticket_types.no_child_types")
      : t("workspace_settings.settings.ticket_types.no_children");

    return (
      <div
        key={ticketType.id}
        className={cn("flex flex-col gap-2 border-b border-subtle px-4 py-3 md:flex-row md:items-center md:justify-between", {
          "opacity-70": ticketType.is_deleted,
        })}
      >
        <div className="flex min-w-0 items-start gap-3">
          <TicketTypeIcon
            ticketType={{
              ...ticketType,
              logo_props: ensureTicketTypeLogoProps(ticketType.logo_props),
            }}
            size={18}
            className="mt-0.5 flex-shrink-0"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="truncate text-14 font-medium text-primary">{ticketType.name}</span>
              {ticketType.is_default && (
                <span className="rounded-xs bg-accent-primary/10 px-1.5 py-0.5 text-10 font-medium text-accent-primary">
                  {t("workspace_settings.settings.ticket_types.default_badge")}
                </span>
              )}
              {ticketType.is_deleted && (
                <span className="rounded-xs bg-layer-1 px-1.5 py-0.5 text-10 font-medium text-tertiary">
                  {t("workspace_settings.settings.ticket_types.deleted_badge")}
                </span>
              )}
            </div>
            {ticketType.description && (
              <p className="text-12 text-tertiary">{ticketType.description}</p>
            )}
            <p className="text-11 text-placeholder">{rulesSummary}</p>
          </div>
        </div>
        {canManage && (
          <div className="flex flex-shrink-0 flex-wrap items-center gap-2">
            {ticketType.is_deleted ? (
              <button
                type="button"
                className="rounded-sm border border-strong px-2.5 py-1 text-12 text-secondary hover:bg-layer-1"
                onClick={() => {
                  void handleRestore(ticketType);
                }}
              >
                {t("workspace_settings.settings.ticket_types.restore")}
              </button>
            ) : (
              <>
                {!ticketType.is_default && (
                  <button
                    type="button"
                    className="rounded-sm border border-strong px-2.5 py-1 text-12 text-secondary hover:bg-layer-1"
                    onClick={() => {
                      void handleSetDefault(ticketType);
                    }}
                  >
                    {t("workspace_settings.settings.ticket_types.set_default")}
                  </button>
                )}
                <button
                  type="button"
                  className="rounded-sm border border-strong px-2.5 py-1 text-12 text-secondary hover:bg-layer-1"
                  onClick={() => handleEdit(ticketType)}
                >
                  {t("workspace_settings.settings.ticket_types.edit")}
                </button>
                <button
                  type="button"
                  className="rounded-sm border border-danger-subtle px-2.5 py-1 text-12 text-danger-primary hover:bg-danger-subtle"
                  onClick={() => {
                    void handleDelete(ticketType);
                  }}
                >
                  {t("workspace_settings.settings.ticket_types.delete")}
                </button>
              </>
            )}
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="w-full">
      <TicketTypeFormModal
        key={editingType?.id ?? "create"}
        isOpen={isModalOpen}
        onClose={handleCloseModal}
        workspaceSlug={workspaceSlug}
        ticketType={editingType}
      />
      <SettingsHeading
        title={t("workspace_settings.settings.ticket_types.heading")}
        description={t("workspace_settings.settings.ticket_types.description")}
        control={
          canManage ? (
            <button
              type="button"
              className="rounded-sm bg-accent-primary px-3 py-1.5 text-13 text-on-color hover:opacity-90"
              onClick={handleCreate}
            >
              {t("workspace_settings.settings.ticket_types.create")}
            </button>
          ) : undefined
        }
      />
      <div className="mt-5 flex items-center justify-between gap-4 border-b border-subtle pb-3">
        <span className="text-12 text-tertiary">
          {t("workspace_settings.settings.ticket_types.title")} ({liveTypes.length})
        </span>
        <label className="flex items-center gap-2 text-12 text-secondary">
          {t("workspace_settings.settings.ticket_types.show_deleted")}
          <ToggleSwitch value={showDeleted} onChange={(value) => setShowDeleted(value)} size="sm" />
        </label>
      </div>

      {!isLoaded ? (
        <div className="py-10 text-center text-13 text-tertiary">Loading...</div>
      ) : liveTypes.length === 0 && (!showDeleted || deletedTypes.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-20">
          <EmptyStateCompact
            assetKey="work-item"
            title={t("workspace_settings.settings.ticket_types.empty_state_title")}
            description={t("workspace_settings.settings.ticket_types.empty_state_description")}
          />
        </div>
      ) : (
        <div className="mt-2 flex flex-col rounded-sm border border-subtle">
          {liveTypes.map(renderTypeRow)}
          {showDeleted && deletedTypes.length > 0 && (
            <>
              <div className="border-b border-subtle bg-layer-1 px-4 py-2 text-11 font-medium text-tertiary uppercase">
                {t("workspace_settings.settings.ticket_types.deleted_badge")}
              </div>
              {deletedTypes.map(renderTypeRow)}
            </>
          )}
        </div>
      )}
    </div>
  );
});
