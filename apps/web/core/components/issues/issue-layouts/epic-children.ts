/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { IIssueLabel, TGroupedIssues, TIssue, TIssueMap, TSubGroupedIssues } from "@plane/types";

export type TEpicChildrenMap = Record<string, string[]>;

export const EPIC_LABEL_NAME = "epic";

export const isEpicIssueByLabel = (
  issue: TIssue | undefined,
  getLabelById: (labelId: string) => IIssueLabel | null
): boolean => {
  if (!issue?.label_ids?.length) return false;

  return issue.label_ids.some((labelId) => {
    const label = getLabelById(labelId);
    return label?.name?.trim().toLowerCase() === EPIC_LABEL_NAME;
  });
};

const isNestedGroupedIssues = (
  groupedIssueIds: TGroupedIssues | TSubGroupedIssues
): groupedIssueIds is TSubGroupedIssues => {
  const values = Object.values(groupedIssueIds);
  if (values.length === 0) return false;
  return values.every((value) => value != null && typeof value === "object" && !Array.isArray(value));
};

const collectDisplayedIssueIds = (groupedIssueIds: TGroupedIssues | TSubGroupedIssues | undefined): string[] => {
  if (!groupedIssueIds) return [];

  const issueIds = new Set<string>();

  if (isNestedGroupedIssues(groupedIssueIds)) {
    Object.values(groupedIssueIds).forEach((group) => {
      Object.values(group ?? {}).forEach((groupIssueIds) => {
        if (Array.isArray(groupIssueIds)) {
          groupIssueIds.forEach((issueId) => issueId && issueIds.add(issueId));
        }
      });
    });
  } else {
    Object.values(groupedIssueIds).forEach((groupIssueIds) => {
      if (Array.isArray(groupIssueIds)) {
        groupIssueIds.forEach((issueId) => issueId && issueIds.add(issueId));
      }
    });
  }

  return Array.from(issueIds);
};

const getEpicChildFilter = (
  displayedIssueIds: string[],
  issuesMap: TIssueMap | undefined,
  getLabelById: (labelId: string) => IIssueLabel | null
): { hiddenIssueIds: Set<string>; epicChildrenMap: TEpicChildrenMap } => {
  const epicIssueIds = new Set<string>();

  displayedIssueIds.forEach((issueId) => {
    if (isEpicIssueByLabel(issuesMap?.[issueId], getLabelById)) {
      epicIssueIds.add(issueId);
    }
  });

  const hiddenIssueIds = new Set<string>();
  const epicChildrenMap: TEpicChildrenMap = {};

  if (epicIssueIds.size > 0) {
    displayedIssueIds.forEach((issueId) => {
      const parentId = issuesMap?.[issueId]?.parent_id;
      if (parentId && parentId !== issueId && epicIssueIds.has(parentId)) {
        hiddenIssueIds.add(issueId);
        if (!epicChildrenMap[parentId]) epicChildrenMap[parentId] = [];
        epicChildrenMap[parentId].push(issueId);
      }
    });
  }

  return { hiddenIssueIds, epicChildrenMap };
};

export const filterEpicChildrenFromGroupedIssueIds = (
  groupedIssueIds: TGroupedIssues | TSubGroupedIssues | undefined,
  issuesMap: TIssueMap | undefined,
  getLabelById: (labelId: string) => IIssueLabel | null
): { groupedIssueIds: TGroupedIssues | TSubGroupedIssues; epicChildrenMap: TEpicChildrenMap } => {
  if (!groupedIssueIds) return { groupedIssueIds: {}, epicChildrenMap: {} };

  const displayedIssueIds = collectDisplayedIssueIds(groupedIssueIds);
  const { hiddenIssueIds, epicChildrenMap } = getEpicChildFilter(displayedIssueIds, issuesMap, getLabelById);

  if (hiddenIssueIds.size === 0) return { groupedIssueIds, epicChildrenMap };

  if (isNestedGroupedIssues(groupedIssueIds)) {
    const filteredGroupedIssues: TSubGroupedIssues = {};

    Object.entries(groupedIssueIds).forEach(([subGroupId, group]) => {
      const filteredGroup: TGroupedIssues = {};

      Object.entries(group ?? {}).forEach(([groupId, groupIssueIds]) => {
        filteredGroup[groupId] = Array.isArray(groupIssueIds)
          ? groupIssueIds.filter((issueId) => !hiddenIssueIds.has(issueId))
          : groupIssueIds;
      });

      filteredGroupedIssues[subGroupId] = filteredGroup;
    });

    return { groupedIssueIds: filteredGroupedIssues, epicChildrenMap };
  }

  const filteredGroupedIssues: TGroupedIssues = {};

  Object.entries(groupedIssueIds).forEach(([groupId, groupIssueIds]) => {
    filteredGroupedIssues[groupId] = Array.isArray(groupIssueIds)
      ? groupIssueIds.filter((issueId) => !hiddenIssueIds.has(issueId))
      : groupIssueIds;
  });

  return { groupedIssueIds: filteredGroupedIssues, epicChildrenMap };
};

export const filterEpicChildrenFromIssueIds = (
  issueIds: string[] | undefined,
  issuesMap: TIssueMap | undefined,
  getLabelById: (labelId: string) => IIssueLabel | null
): { issueIds: string[]; epicChildrenMap: TEpicChildrenMap } => {
  if (!issueIds?.length) return { issueIds: issueIds ?? [], epicChildrenMap: {} };

  const { hiddenIssueIds, epicChildrenMap } = getEpicChildFilter(issueIds, issuesMap, getLabelById);

  if (hiddenIssueIds.size === 0) return { issueIds, epicChildrenMap };

  return { issueIds: issueIds.filter((issueId) => !hiddenIssueIds.has(issueId)), epicChildrenMap };
};
