/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { TLogoProps, TTicketType } from "@plane/types";

export const DEFAULT_TICKET_TYPE_LOGO_PROPS: TLogoProps = {
  in_use: "icon",
  icon: {
    name: "layers",
    color: "#6D7B8A",
    background_color: "#6D7B8A26",
  },
};

export const getApiErrorMessage = (error: unknown, fallback: string): string => {
  if (!error) return fallback;
  if (typeof error === "string") return error;
  if (typeof error === "object") {
    const record = error as Record<string, unknown>;
    const candidates = [record.error, record.detail, record.message, record.non_field_errors];
    for (const candidate of candidates) {
      if (typeof candidate === "string" && candidate.trim()) return candidate;
      if (Array.isArray(candidate)) {
        const first = candidate.find((item) => typeof item === "string");
        if (typeof first === "string" && first.trim()) return first;
      }
    }
    for (const value of Object.values(record)) {
      if (typeof value === "string" && value.trim()) return value;
      if (Array.isArray(value)) {
        const first = value.find((item) => typeof item === "string");
        if (typeof first === "string" && first.trim()) return first;
      }
    }
  }
  return fallback;
};

const DEFAULT_ICON_COLOR = DEFAULT_TICKET_TYPE_LOGO_PROPS.icon?.color || "#6D7B8A";
const HEX_COLOR_PATTERN = /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

export const normalizeTicketTypeColor = (color?: string | null): string => {
  const trimmed = color?.trim();
  if (!trimmed || !HEX_COLOR_PATTERN.test(trimmed)) return DEFAULT_ICON_COLOR;
  const normalized = trimmed.toUpperCase();
  return normalized.length === 4
    ? `#${normalized
        .slice(1)
        .split("")
        .map((char) => `${char}${char}`)
        .join("")}`
    : normalized;
};

export const hexToRgba = (hex: string, alpha = 0.15): string => {
  const normalized = normalizeTicketTypeColor(hex).replace("#", "");
  const alphaHex = Math.round(alpha * 255)
    .toString(16)
    .padStart(2, "0")
    .toUpperCase();
  return `#${normalized}${alphaHex}`;
};

export const buildTicketTypeLogoProps = (iconName: string, color: string): TLogoProps => {
  const normalizedColor = normalizeTicketTypeColor(color);
  return {
    in_use: "icon",
    icon: {
      name: iconName || DEFAULT_TICKET_TYPE_LOGO_PROPS.icon?.name || "layers",
      color: normalizedColor,
      background_color: hexToRgba(normalizedColor),
    },
  };
};

export const ensureTicketTypeLogoProps = (logoProps?: TLogoProps | null): TLogoProps => {
  const icon = logoProps?.icon;
  const name = icon?.name?.trim() || DEFAULT_TICKET_TYPE_LOGO_PROPS.icon?.name || "layers";
  const color = normalizeTicketTypeColor(icon?.color);
  const backgroundColor =
    icon?.background_color?.trim() && /^#[0-9a-fA-F]{6}([0-9a-fA-F]{2})?$/.test(icon.background_color.trim())
      ? icon.background_color.trim()
      : hexToRgba(color);
  return {
    in_use: "icon",
    icon: {
      name,
      color,
      background_color: backgroundColor,
    },
  };
};

export const isTicketTypeLive = (type: TTicketType | null | undefined): boolean =>
  !!type && !type.is_deleted && type.is_active !== false;

export const getAllowedChildTypes = (
  parentType: TTicketType | null | undefined,
  types: TTicketType[]
): TTicketType[] => {
  if (!parentType?.can_have_children) return [];
  const allowedIds = new Set(
    parentType.allowed_child_type_ids?.length
      ? parentType.allowed_child_type_ids
      : (parentType.allowed_child_types ?? []).map((type) => type.id)
  );
  return types.filter((type) => isTicketTypeLive(type) && allowedIds.has(type.id));
};

export const getSelectableTicketTypes = ({
  types,
  parentType,
  hasChildren = false,
  currentTypeId,
}: {
  types: TTicketType[];
  parentType?: TTicketType | null;
  hasChildren?: boolean;
  currentTypeId?: string | null;
}): TTicketType[] => {
  const liveTypes = types.filter(isTicketTypeLive);
  let options = liveTypes;
  if (parentType) {
    if (!parentType.can_have_children) return [];
    const allowedIds = new Set(
      parentType.allowed_child_type_ids?.length
        ? parentType.allowed_child_type_ids
        : (parentType.allowed_child_types ?? []).map((type) => type.id)
    );
    options = liveTypes.filter((type) => allowedIds.has(type.id));
  }
  if (hasChildren) {
    options = options.filter((type) => type.can_have_children || type.id === currentTypeId);
  }
  return options;
};

export const getDefaultTicketTypeForParent = ({
  types,
  parentType,
  workspaceDefaultType,
}: {
  types: TTicketType[];
  parentType?: TTicketType | null;
  workspaceDefaultType?: TTicketType | null;
}): TTicketType | null => {
  const options = getSelectableTicketTypes({ types, parentType });
  if (options.length === 0) return null;
  if (workspaceDefaultType && options.some((type) => type.id === workspaceDefaultType.id)) return workspaceDefaultType;
  return options[0];
};

export const wouldCreateChildCycle = (
  ticketTypeId: string,
  candidateChildId: string,
  ticketTypes: TTicketType[]
): boolean => {
  const typesById = new Map(ticketTypes.map((type) => [type.id, type]));
  const visited = new Set<string>();
  const stack = [candidateChildId];
  while (stack.length > 0) {
    const currentId = stack.pop();
    if (!currentId || visited.has(currentId)) continue;
    if (currentId === ticketTypeId) return true;
    visited.add(currentId);
    const current = typesById.get(currentId);
    const currentAllowed = current?.allowed_child_type_ids?.length
      ? current.allowed_child_type_ids
      : (current?.allowed_child_types ?? []).map((type) => type.id);
    currentAllowed.forEach((id) => {
      if (!visited.has(id)) stack.push(id);
    });
  }
  return false;
};

export const isValidParentCandidate = (
  candidateTypeId: string | null | undefined,
  issueTypeId: string | null | undefined,
  ticketTypes: TTicketType[]
): boolean => {
  const typesById = new Map(ticketTypes.map((type) => [type.id, type]));
  if (!candidateTypeId) return true;
  const candidateType = typesById.get(candidateTypeId);
  if (!candidateType) return true;
  if (!candidateType.can_have_children) return false;
  if (!issueTypeId) return true;
  const allowedIds = candidateType.allowed_child_type_ids?.length
    ? candidateType.allowed_child_type_ids
    : (candidateType.allowed_child_types ?? []).map((type) => type.id);
  return allowedIds.includes(issueTypeId);
};
