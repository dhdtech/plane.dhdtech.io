/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { TGroupedIssues, TIssueMap, TSubGroupedIssues } from "@plane/types";

export type TIssueChildrenMap = Record<string, string[]>;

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

const isStateGroupBy = (groupBy: string | null | undefined) => groupBy === "state" || groupBy === "state_detail.group";

export type TIssueHierarchyFilterOptions = {
  group_by?: string | null;
  sub_group_by?: string | null;
};

const shouldNestChildUnderParent = (
  parentId: string,
  childId: string,
  issuesMap: TIssueMap | undefined,
  options: TIssueHierarchyFilterOptions
): boolean => {
  const parent = issuesMap?.[parentId];
  const child = issuesMap?.[childId];
  if (!parent || !child) return false;
  const groupBy = options.group_by;
  const subGroupBy = options.sub_group_by;
  if (groupBy === "state" || subGroupBy === "state") {
    return child.state_id === parent.state_id;
  }
  if (groupBy === "state_detail.group" || subGroupBy === "state_detail.group") {
    if (parent.state__group !== undefined && child.state__group !== undefined) {
      return parent.state__group === child.state__group;
    }
    return child.state_id === parent.state_id;
  }
  return true;
};

const getChildrenFilter = (
  displayedIssueIds: string[],
  issuesMap: TIssueMap | undefined,
  options: TIssueHierarchyFilterOptions = {}
): { hiddenIssueIds: Set<string>; childrenMap: TIssueChildrenMap } => {
  const displayedSet = new Set(displayedIssueIds);
  const hiddenIssueIds = new Set<string>();
  const childrenMap: TIssueChildrenMap = {};

  displayedIssueIds.forEach((issueId) => {
    const parentId = issuesMap?.[issueId]?.parent_id;
    if (!parentId || parentId === issueId || !displayedSet.has(parentId)) return;
    if (!shouldNestChildUnderParent(parentId, issueId, issuesMap, options)) return;
    hiddenIssueIds.add(issueId);
    if (!childrenMap[parentId]) childrenMap[parentId] = [];
    childrenMap[parentId].push(issueId);
  });

  return { hiddenIssueIds, childrenMap };
};

export const filterChildrenFromGroupedIssueIds = (
  groupedIssueIds: TGroupedIssues | TSubGroupedIssues | undefined,
  issuesMap: TIssueMap | undefined,
  options: TIssueHierarchyFilterOptions = {}
): { groupedIssueIds: TGroupedIssues | TSubGroupedIssues; childrenMap: TIssueChildrenMap } => {
  if (!groupedIssueIds) return { groupedIssueIds: {}, childrenMap: {} };

  const displayedIssueIds = collectDisplayedIssueIds(groupedIssueIds);
  const { hiddenIssueIds, childrenMap } = getChildrenFilter(displayedIssueIds, issuesMap, options);

  if (hiddenIssueIds.size === 0) return { groupedIssueIds, childrenMap };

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
    return { groupedIssueIds: filteredGroupedIssues, childrenMap };
  }

  const filteredGroupedIssues: TGroupedIssues = {};
  Object.entries(groupedIssueIds).forEach(([groupId, groupIssueIds]) => {
    filteredGroupedIssues[groupId] = Array.isArray(groupIssueIds)
      ? groupIssueIds.filter((issueId) => !hiddenIssueIds.has(issueId))
      : groupIssueIds;
  });
  return { groupedIssueIds: filteredGroupedIssues, childrenMap };
};

export const filterChildrenFromIssueIds = (
  issueIds: string[] | undefined,
  issuesMap: TIssueMap | undefined,
  options: TIssueHierarchyFilterOptions = {}
): { issueIds: string[]; childrenMap: TIssueChildrenMap } => {
  if (!issueIds?.length) return { issueIds: issueIds ?? [], childrenMap: {} };
  const { hiddenIssueIds, childrenMap } = getChildrenFilter(issueIds, issuesMap, options);
  if (hiddenIssueIds.size === 0) return { issueIds, childrenMap };
  return { issueIds: issueIds.filter((issueId) => !hiddenIssueIds.has(issueId)), childrenMap };
};

export const isStateGroupedLayout = (options: TIssueHierarchyFilterOptions = {}): boolean =>
  isStateGroupBy(options.group_by) || isStateGroupBy(options.sub_group_by);
