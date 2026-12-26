import type { PlaneIssue, PlaneProject, PlaneState, PlaneWorkspaceMember } from "../api/types";

export function initialsOf(name: string | null | undefined): string {
  const trimmed = (name ?? "").trim();
  if (!trimmed) return "?";
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function memberName(member: PlaneWorkspaceMember | undefined, fallback = "Unassigned"): string {
  if (!member) return fallback;
  const m = member.member;
  const full = `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim();
  return m.display_name || full || m.email || fallback;
}

export function userName(
  user: { first_name?: string; last_name?: string; display_name?: string; email?: string } | null | undefined
): string {
  if (!user) return "Account";
  const full = `${user.first_name ?? ""} ${user.last_name ?? ""}`.trim();
  return full || user.display_name || user.email || "Account";
}

export function userInitials(
  user: { first_name?: string; last_name?: string; display_name?: string; email?: string } | null | undefined
): string {
  return initialsOf(userName(user));
}

export function issueKey(project: PlaneProject | undefined, issue: Pick<PlaneIssue, "sequence_id">): string {
  return `${project?.identifier ?? "ITEM"}-${issue.sequence_id}`;
}

export function formatDate(value: string | null | undefined, options?: Intl.DateTimeFormatOptions): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, options ?? { month: "short", day: "numeric", year: "numeric" }).format(
    date
  );
}

export function formatRelative(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = Date.now() - date.getTime();
  const mins = Math.round(diff / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function priorityLabel(priority: string | undefined | null): string {
  if (!priority) return "None";
  const map: Record<string, string> = { urgent: "Urgent", high: "High", medium: "Medium", low: "Low", none: "None" };
  return map[priority.toLowerCase()] ?? priority;
}

export function priorityTone(priority: string | undefined | null): "error" | "warning" | "info" | "neutral" {
  switch ((priority ?? "").toLowerCase()) {
    case "urgent":
    case "high":
      return "error";
    case "medium":
      return "warning";
    case "low":
      return "info";
    default:
      return "neutral";
  }
}

export function statusTone(group: string | undefined): "neutral" | "info" | "warning" | "success" | "error" {
  switch (group) {
    case "started":
      return "info";
    case "completed":
      return "success";
    case "cancelled":
      return "error";
    case "unstarted":
      return "warning";
    default:
      return "neutral";
  }
}

export function statusLabel(state: PlaneState | undefined): string {
  return state?.name ?? "Backlog";
}

export interface SameStateParentGroups {
  visible: PlaneIssue[];
  childrenByParent: Map<string, PlaneIssue[]>;
}

/**
 * Group child work items under their top-most visible ancestor when both share a status.
 * Children whose parent is filtered out or in another status stay standalone.
 */
export function groupBySameStateParent(issues: readonly PlaneIssue[]): SameStateParentGroups {
  const byId = new Map(issues.map((issue) => [issue.id, issue]));
  const hidden = new Set<string>();
  const childrenByParent = new Map<string, PlaneIssue[]>();

  for (const issue of issues) {
    let ancestor = issue;
    let parentId = issue.parent_id;
    const seen = new Set<string>([issue.id]);
    while (parentId && !seen.has(parentId)) {
      const parent = byId.get(parentId);
      if (!parent || parent.state_id !== issue.state_id) break;
      seen.add(parentId);
      ancestor = parent;
      parentId = parent.parent_id;
    }
    if (ancestor.id === issue.id) continue;
    hidden.add(issue.id);
    const siblings = childrenByParent.get(ancestor.id);
    if (siblings) siblings.push(issue);
    else childrenByParent.set(ancestor.id, [issue]);
  }

  return {
    visible: issues.filter((issue) => !hidden.has(issue.id)),
    childrenByParent,
  };
}

export function isOverdue(issue: PlaneIssue): boolean {
  if (!issue.target_date) return false;
  if (issue.state__group === "completed" || issue.state__group === "cancelled") return false;
  const target = new Date(`${issue.target_date}T23:59:59`);
  return !Number.isNaN(target.getTime()) && target.getTime() < Date.now();
}

export function parseProjectRoute(path: string): {
  projectId: string | null;
  issueKeyValue: string | null;
  isWorkItems: boolean;
  isIssue: boolean;
} {
  const issueMatch = /^\/app\/projects\/([^/]+)\/issues\/([^/]+)/.exec(path);
  if (issueMatch) {
    return {
      projectId: decodeURIComponent(issueMatch[1]),
      issueKeyValue: decodeURIComponent(issueMatch[2]),
      isWorkItems: false,
      isIssue: true,
    };
  }
  const workItemsMatch = /^\/app\/projects\/([^/]+)\/work-items/.exec(path);
  if (workItemsMatch) {
    return { projectId: decodeURIComponent(workItemsMatch[1]), issueKeyValue: null, isWorkItems: true, isIssue: false };
  }
  const reportsMatch = /^\/app\/projects\/([^/]+)\/reports(?:\/|\?|$)/.exec(path);
  if (reportsMatch) {
    let projectId = reportsMatch[1];
    try {
      projectId = decodeURIComponent(projectId);
    } catch {
      /* keep the raw segment */
    }
    return { projectId, issueKeyValue: null, isWorkItems: false, isIssue: false };
  }
  return { projectId: null, issueKeyValue: null, isWorkItems: false, isIssue: false };
}

const SAFE_HTML_TAGS = new Set([
  "p",
  "br",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "strike",
  "del",
  "ins",
  "mark",
  "small",
  "sub",
  "sup",
  "ul",
  "ol",
  "li",
  "a",
  "code",
  "pre",
  "blockquote",
  "hr",
  "span",
  "div",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "table",
  "thead",
  "tbody",
  "tfoot",
  "tr",
  "th",
  "td",
  "img",
  "figure",
  "figcaption",
]);
const SAFE_HTML_ATTRS = new Set(["href", "src", "alt", "title", "target", "rel", "colspan", "rowspan"]);

export function stripScripts(html: string): string {
  if (!html) return "";
  if (typeof DOMParser === "undefined") {
    return html
      .replace(/<script[\s\S]*?<\/script>/gi, "")
      .replace(/<iframe[\s\S]*?<\/iframe>/gi, "")
      .replace(/\son\w+="[^"]*"/gi, "")
      .replace(/\son\w+='[^']*'/gi, "");
  }
  const doc = new DOMParser().parseFromString(html, "text/html");
  doc
    .querySelectorAll(
      "script,iframe,object,embed,style,link,meta,base,form,input,button,textarea,select,svg,math,template"
    )
    .forEach((node) => node.remove());
  doc.body.querySelectorAll("*").forEach((element) => {
    const tag = element.tagName.toLowerCase();
    if (!SAFE_HTML_TAGS.has(tag)) {
      element.replaceWith(...Array.from(element.childNodes));
      return;
    }
    for (const attr of Array.from(element.attributes)) {
      const name = attr.name.toLowerCase();
      if (!SAFE_HTML_ATTRS.has(name)) {
        element.removeAttribute(attr.name);
        continue;
      }
      if (name === "href" || name === "src") {
        const value = attr.value
          .trim()
          .toLowerCase()
          .replace(/[\u0000-\u0020]+/g, "");
        if (value.startsWith("javascript:") || value.startsWith("vbscript:") || value.startsWith("data:text/html")) {
          element.removeAttribute(attr.name);
        }
      }
    }
    if (tag === "a") {
      element.setAttribute("rel", "noopener noreferrer");
      if (element.getAttribute("target") === "_blank") element.setAttribute("rel", "noopener noreferrer");
    }
    if (tag === "img") {
      element.removeAttribute("target");
    }
  });
  return doc.body.innerHTML;
}

/** Return an http(s) URL unchanged and anything else as undefined, so external hrefs are allowlisted. */
export function safeExternalUrl(url: string | null | undefined): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : undefined;
  } catch {
    return undefined;
  }
}
