/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { API_BASE_URL } from "@plane/constants";
import type { TTicketType, TTicketTypePayload } from "@plane/types";
// services
import { APIService } from "@/services/api.service";

export class TicketTypeService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async list(workspaceSlug: string, includeDeleted = false): Promise<TTicketType[]> {
    return this.get(`/api/workspaces/${workspaceSlug}/ticket-types/`, {
      params: includeDeleted ? { include_deleted: "true" } : {},
    })
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async create(workspaceSlug: string, data: TTicketTypePayload): Promise<TTicketType> {
    return this.post(`/api/workspaces/${workspaceSlug}/ticket-types/`, data)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async update(workspaceSlug: string, ticketTypeId: string, data: Partial<TTicketTypePayload>): Promise<TTicketType> {
    return this.patch(`/api/workspaces/${workspaceSlug}/ticket-types/${ticketTypeId}/`, data)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async remove(workspaceSlug: string, ticketTypeId: string): Promise<void> {
    return this.delete(`/api/workspaces/${workspaceSlug}/ticket-types/${ticketTypeId}/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }

  async restore(workspaceSlug: string, ticketTypeId: string): Promise<TTicketType> {
    return this.post(`/api/workspaces/${workspaceSlug}/ticket-types/${ticketTypeId}/restore/`, {})
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data;
      });
  }
}
