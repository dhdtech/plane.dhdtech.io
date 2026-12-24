/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { API_BASE_URL } from "@plane/constants";
import type { TLogoProps } from "@plane/types";
// services
import { APIService } from "@/services/api.service";

export type TControlRoomView = {
  id: string;
  name: string;
};

export type TControlRoomProject = {
  id: string;
  name: string;
  identifier: string;
  description: string;
  logo_props: TLogoProps;
  cover_image_url: string | null;
  updated_at: string;
  members: string[];
  most_viewed_view: TControlRoomView | null;
};

export type TControlRoomTicketState = {
  id: string;
  name: string;
  color: string;
  group: string;
};

export type TControlRoomTicket = {
  id: string;
  sequence_id: number;
  project_id: string;
  project_identifier: string;
  name: string;
  is_epic: boolean;
  state: TControlRoomTicketState | null;
  priority: string;
  assignees: string[];
  updated_at: string;
  last_activity_at: string;
};

export type TControlRoomResponse = {
  recent_projects: TControlRoomProject[];
  recent_tickets: TControlRoomTicket[];
};

export class ControlRoomService extends APIService {
  constructor() {
    super(API_BASE_URL);
  }

  async getControlRoom(workspaceSlug: string): Promise<TControlRoomResponse> {
    return this.get(`/api/workspaces/${workspaceSlug}/control-room/`)
      .then((response) => response?.data)
      .catch((error) => {
        throw error?.response?.data ?? error;
      });
  }
}
