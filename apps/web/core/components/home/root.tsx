/**
 * Copyright (c) 2023-present Plane Software, Inc. and contributors
 * SPDX-License-Identifier: AGPL-3.0-only
 * See the LICENSE file for details.
 */

import { observer } from "mobx-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import useSWR from "swr";
// plane imports
import { Button } from "@plane/propel/button";
import { Logo } from "@plane/propel/emoji-icon-picker";
import { PriorityIcon, StateGroupIcon } from "@plane/propel/icons";
import type { TIssuePriorities, TStateGroups } from "@plane/types";
import { Avatar, AvatarGroup, Loader } from "@plane/ui";
import { calculateTimeAgo, cn, getFileURL, renderFormattedDate } from "@plane/utils";
// components
import { CoverImage } from "@/components/common/cover-image";
// hooks
import { useMember } from "@/hooks/store/use-member";
import { useAppRouter } from "@/hooks/use-app-router";
// services
import type { TControlRoomProject, TControlRoomTicket } from "@/services/control-room.service";
import { ControlRoomService } from "@/services/control-room.service";

const controlRoomService = new ControlRoomService();

const STATE_GROUPS = new Set<TStateGroups>(["backlog", "unstarted", "started", "completed", "cancelled"]);
const ISSUE_PRIORITIES = new Set<TIssuePriorities>(["urgent", "high", "medium", "low", "none"]);

const toStateGroup = (group: string): TStateGroups =>
  STATE_GROUPS.has(group as TStateGroups) ? (group as TStateGroups) : "backlog";

const toIssuePriority = (priority: string): TIssuePriorities =>
  ISSUE_PRIORITIES.has(priority as TIssuePriorities) ? (priority as TIssuePriorities) : "none";

const PROJECT_SKELETON_KEYS = ["project-1", "project-2", "project-3"];
const TICKET_SKELETON_KEYS = ["ticket-1", "ticket-2", "ticket-3", "ticket-4", "ticket-5"];

function SectionMessage({
  message,
  onRetry,
  className,
}: {
  message: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center gap-3 rounded-lg border border-subtle bg-layer-2 px-4 py-10 text-center",
        className
      )}
    >
      <p className="text-13 text-secondary">{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

function ProjectsSkeleton() {
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {PROJECT_SKELETON_KEYS.map((key) => (
        <Loader key={key} className="w-full space-y-3 rounded-lg border border-subtle bg-layer-2 p-4">
          <Loader.Item height="72px" />
          <Loader.Item height="14px" width="70%" />
          <Loader.Item height="12px" width="45%" />
        </Loader>
      ))}
    </div>
  );
}

function TicketsSkeleton() {
  return (
    <Loader className="space-y-3 p-4">
      {TICKET_SKELETON_KEYS.map((key) => (
        <div key={key} className="flex items-center gap-4">
          <Loader.Item height="14px" width="80px" />
          <Loader.Item height="14px" className="flex-1" />
          <Loader.Item height="14px" width="70px" />
          <Loader.Item height="14px" width="60px" />
        </div>
      ))}
    </Loader>
  );
}

const ProjectControlRoomCard = observer(function ProjectControlRoomCard({ project }: { project: TControlRoomProject }) {
  const { getUserDetails } = useMember();
  const members = project.members.flatMap((memberId) => {
    const member = getUserDetails(memberId);
    return member ? [member] : [];
  });
  const updatedAt = renderFormattedDate(project.updated_at);

  return (
    <Link
      href={`/${project.identifier}/`}
      className="group/project-card flex w-full flex-col justify-between overflow-hidden rounded-lg border border-subtle bg-layer-2 transition-all duration-300 hover:border-strong hover:shadow-raised-200"
    >
      <div className="relative h-[118px] w-full rounded-t">
        <CoverImage
          src={project.cover_image_url ?? undefined}
          alt={project.name}
          className="absolute top-0 left-0 h-full w-full rounded-t"
        />
        <div className="absolute inset-0 z-[1] bg-gradient-to-t from-black/60 to-transparent" />
        <div className="absolute bottom-4 z-[1] flex h-10 w-full items-center gap-2.5 px-4">
          <div className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-sm bg-white/10">
            <Logo logo={project.logo_props} size={18} />
          </div>
          <div className="flex min-w-0 flex-col justify-between gap-0.5">
            <h3 className="truncate font-semibold text-on-color">{project.name}</h3>
            <p className="text-11 font-medium text-on-color">{project.identifier}</p>
          </div>
        </div>
      </div>

      <div className="flex w-full flex-col gap-3 p-4">
        <p className="line-clamp-2 min-h-[2.5rem] text-13 break-words text-tertiary">
          {project.description?.trim() ? project.description : "No description"}
        </p>
        <div className="flex items-center justify-between gap-2">
          {members.length > 0 ? (
            <AvatarGroup showTooltip={false} size="sm" max={3}>
              {members.map((member) => (
                <Avatar key={member.id} name={member.display_name} src={getFileURL(member.avatar_url)} />
              ))}
            </AvatarGroup>
          ) : (
            <span className="text-11 text-placeholder italic">No members</span>
          )}
          {project.most_viewed_view && (
            <span className="truncate text-11 text-tertiary">View: {project.most_viewed_view.name}</span>
          )}
        </div>
        <span className="text-11 text-placeholder" title={updatedAt}>
          Updated {calculateTimeAgo(project.updated_at)}
        </span>
      </div>
    </Link>
  );
});

const RecentTicketsTable = observer(function RecentTicketsTable({ tickets }: { tickets: TControlRoomTicket[] }) {
  const router = useAppRouter();
  const { getUserDetails } = useMember();

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] table-fixed border-collapse text-left">
        <colgroup>
          <col className="w-[110px]" />
          <col />
          <col className="w-[130px]" />
          <col className="w-[110px]" />
          <col className="w-[110px]" />
          <col className="w-[120px]" />
        </colgroup>
        <thead>
          <tr className="border-b border-subtle text-11 font-medium text-tertiary">
            <th scope="col" className="px-4 py-2 font-medium">
              Ticket
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Title
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              State
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Priority
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Assignee
            </th>
            <th scope="col" className="px-4 py-2 font-medium">
              Last activity
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-subtle">
          {tickets.map((ticket) => {
            const ticketLink = `/${ticket.project_identifier}-${ticket.sequence_id}/`;
            const assignees = ticket.assignees.flatMap((memberId) => {
              const member = getUserDetails(memberId);
              return member ? [member] : [];
            });
            return (
              <tr
                key={ticket.id}
                className="cursor-pointer transition-colors hover:bg-layer-1"
                onClick={(event) => {
                  if ((event.target as HTMLElement).closest("a")) return;
                  router.push(ticketLink);
                }}
              >
                <td className="px-4 py-2.5 text-13 font-medium whitespace-nowrap text-secondary">
                  {ticket.project_identifier}-{ticket.sequence_id}
                </td>
                <td className="px-4 py-2.5">
                  <Link
                    href={ticketLink}
                    onClick={(event) => event.stopPropagation()}
                    title={ticket.name}
                    className="block truncate text-13 font-medium text-primary hover:underline"
                  >
                    {ticket.name}
                  </Link>
                </td>
                <td className="px-4 py-2.5">
                  {ticket.state ? (
                    <span className="flex items-center gap-1.5">
                      <StateGroupIcon
                        stateGroup={toStateGroup(ticket.state.group)}
                        color={ticket.state.color}
                        className="h-3.5 w-3.5"
                      />
                      <span className="truncate text-13 text-secondary">{ticket.state.name}</span>
                    </span>
                  ) : (
                    <span className="text-13 text-placeholder">--</span>
                  )}
                </td>
                <td className="px-4 py-2.5">
                  <span className="flex items-center gap-1.5">
                    <PriorityIcon priority={toIssuePriority(ticket.priority)} withContainer size={12} />
                    <span className="truncate text-13 text-secondary capitalize">{ticket.priority || "none"}</span>
                  </span>
                </td>
                <td className="px-4 py-2.5">
                  {assignees.length > 0 ? (
                    <AvatarGroup showTooltip={false} size="sm">
                      {assignees.map((member) => (
                        <Avatar key={member.id} name={member.display_name} src={getFileURL(member.avatar_url)} />
                      ))}
                    </AvatarGroup>
                  ) : (
                    <span className="text-13 text-placeholder">--</span>
                  )}
                </td>
                <td className="px-4 py-2.5 text-11 whitespace-nowrap text-tertiary">
                  {calculateTimeAgo(ticket.last_activity_at)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
});

export const WorkspaceHomeView = observer(function WorkspaceHomeView() {
  const { workspaceSlug } = useParams();
  const { data, error, isLoading, mutate } = useSWR(
    workspaceSlug ? `CONTROL_ROOM_${workspaceSlug}` : null,
    workspaceSlug ? () => controlRoomService.getControlRoom(workspaceSlug) : null
  );

  const projects = data?.recent_projects ?? [];
  const tickets = data?.recent_tickets ?? [];

  return (
    <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-8 px-page-x py-6">
      <section className="flex flex-col gap-3">
        <h2 className="text-16 font-semibold text-primary">Recent projects</h2>
        {isLoading ? (
          <ProjectsSkeleton />
        ) : error ? (
          <SectionMessage message="Could not load recent projects." onRetry={() => mutate()} />
        ) : projects.length === 0 ? (
          <SectionMessage message="No projects yet." />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {projects.slice(0, 3).map((project) => (
              <ProjectControlRoomCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-lg border border-subtle bg-layer-2">
        <div className="border-b border-subtle px-4 py-3">
          <h2 className="text-16 font-semibold text-primary">Recent ticket activity</h2>
        </div>
        {isLoading ? (
          <TicketsSkeleton />
        ) : error ? (
          <SectionMessage
            message="Could not load recent ticket activity."
            onRetry={() => mutate()}
            className="border-0"
          />
        ) : tickets.length === 0 ? (
          <SectionMessage message="No recent ticket activity yet." className="border-0" />
        ) : (
          <RecentTicketsTable tickets={tickets.slice(0, 10)} />
        )}
      </section>
    </div>
  );
});
