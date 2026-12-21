/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import type { IIssueLabel, TIssue } from "@plane/types";

export const EPIC_LABEL_NAME = "epic";

export const isEpicIssueByLabel = (
  issue: Pick<TIssue, "label_ids"> | undefined,
  getLabelById: (labelId: string) => IIssueLabel | null | undefined
): boolean => {
  if (!issue?.label_ids?.length) return false;

  return issue.label_ids.some((labelId) => {
    const label = getLabelById(labelId);
    return label?.name?.trim().toLowerCase() === EPIC_LABEL_NAME;
  });
};
