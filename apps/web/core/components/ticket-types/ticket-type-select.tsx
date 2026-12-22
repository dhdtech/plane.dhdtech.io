/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
// plane imports
import { useTranslation } from "@plane/i18n";
import { TOAST_TYPE, setToast } from "@plane/propel/toast";
import type { TTicketType } from "@plane/types";
import { CustomMenu } from "@plane/ui";
import { cn } from "@plane/utils";
// helpers
import {
  getApiErrorMessage,
  getSelectableTicketTypes,
  isTicketTypeLive,
} from "@/helpers/ticket-type.helper";
// hooks
import { useTicketType } from "@/hooks/store/use-ticket-type";
// local imports
import { TicketTypeBadge } from "./ticket-type-badge";
import { TicketTypeIcon } from "./ticket-type-icon";

type Props = {
  value?: string | null;
  onChange?: (ticketTypeId: string) => Promise<void> | void;
  workspaceSlug?: string;
  parentTypeId?: string | null;
  hasChildren?: boolean;
  disabled?: boolean;
  placeholder?: string;
  className?: string;
  buttonClassName?: string;
  showName?: boolean;
  placement?: "top-start" | "top-end" | "bottom-start" | "bottom-end";
  size?: number;
  hideChevron?: boolean;
  options?: TTicketType[];
};

export const TicketTypeSelect = observer(function TicketTypeSelect(props: Props) {
  const {
    value,
    onChange,
    workspaceSlug,
    parentTypeId,
    hasChildren = false,
    disabled = false,
    placeholder,
    className,
    buttonClassName,
    showName = true,
    placement = "bottom-start",
    size = 14,
    hideChevron = false,
    options,
  } = props;
  const { t } = useTranslation();
  const { getLiveTicketTypes, getTypeById, getTicketTypes } = useTicketType();

  const liveTypes = getLiveTicketTypes(workspaceSlug);
  const parentType = parentTypeId ? getTypeById(parentTypeId) : null;
  const selectableTypes =
    options ??
    getSelectableTicketTypes({
      types: liveTypes.length > 0 ? liveTypes : getTicketTypes(workspaceSlug),
      parentType,
      hasChildren,
      currentTypeId: value,
    });
  const selectedType = value ? getTypeById(value) : null;

  const handleSelect = async (ticketTypeId: string) => {
    if (!onChange || ticketTypeId === value) return;
    try {
      await onChange(ticketTypeId);
    } catch (error) {
      setToast({
        type: TOAST_TYPE.ERROR,
        title: t("common.error.label"),
        message: getApiErrorMessage(error, t("common.something_went_wrong")),
      });
    }
  };

  return (
    <CustomMenu
      placement={placement}
      closeOnSelect
      className={className}
      customButtonClassName={cn("w-full", buttonClassName)}
      disabled={disabled}
      customButton={
        <div
          className={cn(
            "flex h-5 min-w-0 items-center gap-1 rounded-sm px-1.5 py-0.5 text-caption-sm-regular",
            disabled ? "cursor-not-allowed opacity-60" : "cursor-pointer hover:bg-layer-1",
            buttonClassName
          )}
        >
          {selectedType ? (
            <TicketTypeBadge ticketType={selectedType} showName={showName} size={size} className="min-w-0" />
          ) : (
            <span className="truncate text-placeholder">{placeholder ?? t("common.ticket_type")}</span>
          )}
          {!hideChevron && <span className="ml-auto text-placeholder">▾</span>}
        </div>
      }
    >
      {selectableTypes.length === 0 ? (
        <CustomMenu.MenuItem disabled>
          <span className="text-11 text-placeholder">{t("workspace_settings.settings.ticket_types.no_children")}</span>
        </CustomMenu.MenuItem>
      ) : (
        selectableTypes
          .filter((type) => isTicketTypeLive(type))
          .map((type) => (
            <CustomMenu.MenuItem
              key={type.id}
              onClick={() => {
                void handleSelect(type.id);
              }}
            >
              <div className="flex w-full items-center gap-2">
                <TicketTypeIcon ticketType={type} size={size} />
                <span className="truncate text-13">{type.name}</span>
                {type.is_default && (
                  <span className="ml-auto rounded-xs bg-layer-1 px-1 text-10 text-tertiary">
                    {t("workspace_settings.settings.ticket_types.default_badge")}
                  </span>
                )}
              </div>
            </CustomMenu.MenuItem>
          ))
      )}
    </CustomMenu>
  );
});
