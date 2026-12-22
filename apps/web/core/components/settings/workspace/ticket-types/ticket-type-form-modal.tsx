/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { useMemo, useState } from "react";
import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { LUCIDE_ICONS_LIST, Logo } from "@plane/propel/emoji-icon-picker";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TTicketType, TTicketTypePayload } from "@plane/types";
import { EModalPosition, EModalWidth, ModalCore, ToggleSwitch } from "@plane/ui";
import { cn } from "@plane/utils";
// helpers
import {
  buildTicketTypeLogoProps,
  ensureTicketTypeLogoProps,
  getApiErrorMessage,
  isTicketTypeLive,
  wouldCreateChildCycle,
} from "@/helpers/ticket-type.helper";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";
// local imports
import { TicketTypeIcon } from "@/components/ticket-types";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  workspaceSlug: string;
  ticketType?: TTicketType | null;
};

const PRESET_COLORS = [
  "#8B5CF6",
  "#10B981",
  "#3B82F6",
  "#F59E0B",
  "#EF4444",
  "#EC4899",
  "#06B6D4",
  "#6D7B8A",
];

export const TicketTypeFormModal = observer(function TicketTypeFormModal(props: Props) {
  const { isOpen, onClose, workspaceSlug, ticketType } = props;
  const { t } = useTranslation();
  const { getLiveTicketTypes, getTicketTypes, createTicketType, updateTicketType } = useTicketType();

  const initialLogo = ensureTicketTypeLogoProps(ticketType?.logo_props);
  const [name, setName] = useState(ticketType?.name ?? "");
  const [description, setDescription] = useState(ticketType?.description ?? "");
  const [iconName, setIconName] = useState(initialLogo.icon?.name ?? "layers");
  const [color, setColor] = useState(initialLogo.icon?.color ?? "#8B5CF6");
  const [iconSearch, setIconSearch] = useState("");
  const [canHaveChildren, setCanHaveChildren] = useState(ticketType?.can_have_children ?? false);
  const [allowedChildIds, setAllowedChildIds] = useState<string[]>(
    ticketType?.allowed_child_type_ids?.length
      ? ticketType.allowed_child_type_ids
      : (ticketType?.allowed_child_types ?? []).map((type) => type.id)
  );
  const [isDefault, setIsDefault] = useState(ticketType?.is_default ?? false);
  const [isSaving, setIsSaving] = useState(false);
  const [nameError, setNameError] = useState("");

  const liveTypes = getLiveTicketTypes(workspaceSlug);
  const allTypes = getTicketTypes(workspaceSlug);
  const logoProps = useMemo(() => buildTicketTypeLogoProps(iconName, color), [iconName, color]);
  const filteredIcons = useMemo(() => {
    const query = iconSearch.trim().toLowerCase();
    if (!query) return LUCIDE_ICONS_LIST;
    return LUCIDE_ICONS_LIST.filter((icon) => icon.name.toLowerCase().includes(query));
  }, [iconSearch]);

  const childCandidates = liveTypes.filter((type) => type.id !== ticketType?.id);

  const toggleChildType = (childId: string) => {
    setAllowedChildIds((previous) =>
      previous.includes(childId) ? previous.filter((id) => id !== childId) : [...previous, childId]
    );
  };

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      setNameError(t("workspace_settings.settings.ticket_types.name_required"));
      return;
    }
    setNameError("");
    const payload: TTicketTypePayload = {
      name: trimmedName,
      description: description.trim(),
      logo_props: logoProps,
      can_have_children: canHaveChildren,
      allowed_child_type_ids: canHaveChildren ? allowedChildIds : [],
      ...(isDefault ? { is_default: true } : {}),
    };
    setIsSaving(true);
    try {
      if (ticketType?.id) await updateTicketType(workspaceSlug, ticketType.id, payload);
      else await createTicketType(workspaceSlug, payload);
      setToast({
        type: TOAST_TYPE.SUCCESS,
        title: t("common.success"),
        message: t(
          ticketType?.id
            ? "workspace_settings.settings.ticket_types.update_success"
            : "workspace_settings.settings.ticket_types.create_success"
        ),
      });
      onClose();
    } catch (error) {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("common.error.label"),
        message: getApiErrorMessage(error, t("workspace_settings.settings.ticket_types.action_failed")),
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <ModalCore isOpen={isOpen} handleClose={onClose} position={EModalPosition.CENTER} width={EModalWidth.XL}>
      <div className="flex max-h-[80vh] w-full flex-col gap-4 overflow-y-auto bg-surface-1 p-5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-h5-medium text-primary">
            {t(
              ticketType?.id
                ? "workspace_settings.settings.ticket_types.edit"
                : "workspace_settings.settings.ticket_types.create"
            )}
          </h3>
        </div>

        <div className="flex items-center gap-3">
          <span className="grid size-10 flex-shrink-0 place-items-center rounded-md border border-subtle bg-layer-1">
            <Logo logo={logoProps} size={20} type="lucide" />
          </span>
          <div className="flex min-w-0 flex-grow flex-col gap-1">
            <label className="text-11 font-medium text-secondary" htmlFor="ticket-type-name">
              {t("workspace_settings.settings.ticket_types.name")}
            </label>
            <input
              id="ticket-type-name"
              type="text"
              value={name}
              onChange={(event) => setName(event.target.value)}
              className="w-full rounded-sm border border-strong bg-surface-1 px-2.5 py-1.5 text-13 text-primary outline-none focus:border-accent-strong"
              placeholder={t("workspace_settings.settings.ticket_types.name")}
            />
            {nameError && <p className="text-11 text-danger-primary">{nameError}</p>}
          </div>
        </div>

        <div className="flex flex-col gap-1">
          <label className="text-11 font-medium text-secondary" htmlFor="ticket-type-description">
            {t("workspace_settings.settings.ticket_types.description_label")}
          </label>
          <textarea
            id="ticket-type-description"
            rows={2}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="w-full rounded-sm border border-strong bg-surface-1 px-2.5 py-1.5 text-13 text-primary outline-none focus:border-accent-strong"
          />
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-11 font-medium text-secondary">
            {t("workspace_settings.settings.ticket_types.color")} /{" "}
            {t("workspace_settings.settings.ticket_types.icon")}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESET_COLORS.map((presetColor) => (
              <button
                key={presetColor}
                type="button"
                aria-label={presetColor}
                className={cn("size-5 rounded-full border-2", {
                  "border-primary": color.toLowerCase() === presetColor.toLowerCase(),
                  "border-transparent": color.toLowerCase() !== presetColor.toLowerCase(),
                })}
                style={{ backgroundColor: presetColor }}
                onClick={() => setColor(presetColor)}
              />
            ))}
            <input
              type="color"
              value={/^#[0-9a-fA-F]{6}$/.test(color) ? color : "#8B5CF6"}
              onChange={(event) => setColor(event.target.value.toUpperCase())}
              className="h-7 w-9 cursor-pointer rounded-sm border border-strong bg-transparent"
              aria-label={t("workspace_settings.settings.ticket_types.color")}
            />
            <input
              type="text"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="w-24 rounded-sm border border-strong bg-surface-1 px-2 py-1 text-11 text-primary outline-none focus:border-accent-strong"
              aria-label={t("workspace_settings.settings.ticket_types.color")}
            />
          </div>
          <input
            type="text"
            value={iconSearch}
            onChange={(event) => setIconSearch(event.target.value)}
            placeholder="Search icons"
            className="w-full rounded-sm border border-strong bg-surface-1 px-2.5 py-1.5 text-11 text-primary outline-none focus:border-accent-strong"
          />
          <div className="grid max-h-36 grid-cols-8 gap-1 overflow-y-auto rounded-sm border border-subtle p-1.5">
            {filteredIcons.map((icon) => {
              const IconComponent = icon.element;
              const isSelected = icon.name === iconName;
              return (
                <button
                  key={icon.name}
                  type="button"
                  title={icon.name}
                  className={cn("grid size-8 place-items-center rounded-sm hover:bg-layer-1", {
                    "bg-layer-1 ring-1 ring-accent-strong": isSelected,
                  })}
                  onClick={() => setIconName(icon.name)}
                >
                  <IconComponent className="size-4" style={{ color }} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-sm border border-subtle px-3 py-2">
          <span className="text-13 text-primary">
            {t("workspace_settings.settings.ticket_types.can_have_children")}
          </span>
          <ToggleSwitch value={canHaveChildren} onChange={(value) => setCanHaveChildren(value)} size="sm" />
        </div>

        {canHaveChildren && (
          <div className="flex flex-col gap-2">
            <span className="text-11 font-medium text-secondary">
              {t("workspace_settings.settings.ticket_types.allowed_child_types")}
            </span>
            <p className="text-11 text-tertiary">
              {t("workspace_settings.settings.ticket_types.allowed_child_types_help")}
            </p>
            <div className="flex max-h-40 flex-col gap-1 overflow-y-auto rounded-sm border border-subtle p-1.5">
              {childCandidates.filter(isTicketTypeLive).length === 0 ? (
                <span className="p-2 text-11 text-placeholder">
                  {t("workspace_settings.settings.ticket_types.no_child_types")}
                </span>
              ) : (
                childCandidates
                  .filter(isTicketTypeLive)
                  .map((candidate) => {
                    const createsCycle = ticketType?.id
                      ? wouldCreateChildCycle(ticketType.id, candidate.id, allTypes)
                      : false;
                    const checked = allowedChildIds.includes(candidate.id);
                    return (
                      <label
                        key={candidate.id}
                        className={cn(
                          "flex items-center gap-2 rounded-sm px-2 py-1.5 text-13",
                          createsCycle ? "cursor-not-allowed opacity-50" : "cursor-pointer hover:bg-layer-1"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={createsCycle}
                          onChange={() => toggleChildType(candidate.id)}
                        />
                        <TicketTypeIcon ticketType={candidate} size={14} />
                        <span className="truncate text-primary">{candidate.name}</span>
                      </label>
                    );
                  })
              )}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-13 text-primary">
          <input
            type="checkbox"
            checked={isDefault}
            disabled={!!ticketType?.is_default}
            onChange={(event) => setIsDefault(event.target.checked)}
          />
          {t("workspace_settings.settings.ticket_types.set_as_default")}
        </label>

        <div className="flex items-center justify-end gap-2 border-t border-subtle pt-3">
          <button
            type="button"
            className="rounded-sm border border-strong px-3 py-1.5 text-13 text-secondary hover:bg-layer-1"
            onClick={onClose}
            disabled={isSaving}
          >
            {t("workspace_settings.settings.ticket_types.cancel")}
          </button>
          <button
            type="button"
            className="rounded-sm bg-accent-primary px-3 py-1.5 text-13 text-on-color hover:opacity-90 disabled:opacity-50"
            onClick={() => {
              void handleSubmit();
            }}
            disabled={isSaving}
          >
            {t("workspace_settings.settings.ticket_types.save")}
          </button>
        </div>
      </div>
    </ModalCore>
  );
});
