/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { API_BASE_URL } from "@plane/constants";
// services
import { APIService } from "@/services/api.service";

export type TResolvedWorkItem = {
  type: "work_item";
  workspace_slug: string;
  project_id: string;
  project_identifier: string;
  sequence_id: number;
  issue_id: string;
};

export type TResolvedProject = {
  type: "project";
  workspace_slug: string;
  project_id: string;
  project_identifier: string;
  view_id: string | null;
};

export type TResolvedUrlKey = TResolvedWorkItem | TResolvedProject;

export class ResolveService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async resolveKey(key: string): Promise<TResolvedUrlKey> {
    return this.get(`/api/resolve/${encodeURIComponent(key)}/`).then((response) => response?.data);
  }
}
