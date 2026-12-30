import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  Flag,
  Link2,
  MessageSquare,
  MoreHorizontal,
  Paperclip,
  Plus,
  Send,
  Share2,
  Tag,
  Trash2,
  User,
  X,
} from "lucide-react";
import { useApp } from "../app/context";
import { readWorkItemsPath } from "../app/router";
import { formatDate, formatRelative, issueKey, parseProjectRoute, priorityLabel, stripScripts } from "../app/util";
import { usePlane } from "../app/workspace";
import {
  createIssue,
  createIssueComment,
  createIssueRelation,
  createProjectLabel,
  getIssueAttachments,
  getIssueByKey,
  getIssueComments,
  getIssueRelations,
  getProjectCore,
  getProjectEstimates,
  getProjectMembers,
  htmlToText,
  invalidateProjectCache,
  patchIssue,
  peekIssueByKey,
  removeIssueRelation,
  takeIssueRelated,
  updateCachedIssueDetail,
  textToHtml,
  uploadIssueAttachment,
} from "../api/data";
import type {
  PlaneComment,
  PlaneEstimate,
  PlaneEstimatePoint,
  PlaneIssue,
  PlaneIssueAttachment,
  PlaneIssueDetail,
  PlaneIssueUserDetail,
  PlaneLabel,
  PlaneProjectMember,
  PlaneRelations,
  PlaneState,
} from "../api/types";
import { AvatarChip, EmptyBlock, ErrorBlock, LoadingBlock, PriorityBadge, StatusBadge } from "../components/ui";
import { GitHubDevelopmentPanel } from "../components/GitHubDevelopmentPanel";
import { TicketTypeIcon } from "../components/TicketTypeIcon";

const PRIORITIES = ["urgent", "high", "medium", "low", "none"];

export function IssueDetailPage({
  issueKeyOverride,
  peek = false,
  onClose,
  onStateChanged,
}: {
  issueKeyOverride?: string;
  peek?: boolean;
  onClose?: () => void;
  onStateChanged?: (issueId: string, stateId: string, group?: string) => void;
} = {}) {
  const { path, navigate, previewState, setPreviewState } = useApp();
  const { workspace, projects, membersById, ticketTypesById } = usePlane();
  const route = parseProjectRoute(path);
  const keyValue = issueKeyOverride ?? route.issueKeyValue ?? "";
  const projectFromRoute = projects.find((p) => p.id === route.projectId) ?? projects[0] ?? null;

  const workspaceSlug = workspace?.slug ?? null;
  const initialCached = workspaceSlug ? peekIssueByKey(workspaceSlug, keyValue) : null;
  const initialDescriptionHtml = initialCached ? stripScripts(initialCached.description_html || "") : "";
  const [projectId, setProjectId] = useState<string | null>(route.projectId ?? initialCached?.project_id ?? null);
  const [issue, setIssue] = useState<PlaneIssueDetail | null>(initialCached);
  const [states, setStates] = useState<PlaneState[]>([]);
  const [labels, setLabels] = useState<PlaneLabel[]>([]);
  const [projectIssues, setProjectIssues] = useState<PlaneIssue[]>([]);
  const [estimates, setEstimates] = useState<PlaneEstimate[]>([]);
  const [attachments, setAttachments] = useState<PlaneIssueAttachment[]>([]);
  const [comments, setComments] = useState<PlaneComment[]>([]);
  const [relations, setRelations] = useState<PlaneRelations>({});
  const [projectMembers, setProjectMembers] = useState<PlaneProjectMember[]>([]);
  const [loading, setLoading] = useState(!initialCached);
  const [failure, setFailure] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [copied, setCopied] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commentError, setCommentError] = useState(false);
  const [postingComment, setPostingComment] = useState(false);
  const [titleDraft, setTitleDraft] = useState(initialCached?.name ?? "");
  const [descriptionDraft, setDescriptionDraft] = useState(
    initialCached ? htmlToText(initialCached.description_html || "").replace(/\n\n+/g, "\n\n") : ""
  );
  const [descriptionHtmlDraft, setDescriptionHtmlDraft] = useState(initialDescriptionHtml);
  const [descriptionInitialHtml, setDescriptionInitialHtml] = useState(initialDescriptionHtml);
  const requestIdRef = useRef(0);
  const loadedDetailKeyRef = useRef<string | null>(null);
  const [descriptionExpanded, setDescriptionExpanded] = useState(false);
  const [descriptionDirty, setDescriptionDirty] = useState(false);
  const [descriptionDraftAvailable, setDescriptionDraftAvailable] = useState(false);
  const [editingDescription, setEditingDescription] = useState(false);
  const [savingField, setSavingField] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [relationOpen, setRelationOpen] = useState(false);
  const [relationType, setRelationType] = useState("blocking");
  const [relationTargetId, setRelationTargetId] = useState("");
  const [relationBusy, setRelationBusy] = useState(false);
  const [subIssueTitle, setSubIssueTitle] = useState("");
  const [subIssueBusy, setSubIssueBusy] = useState(false);
  const [attachmentBusy, setAttachmentBusy] = useState(false);
  const [estimateUndo, setEstimateUndo] = useState<string | number | null | undefined>(undefined);
  const [editingProp, setEditingProp] = useState<string | null>(null);
  const [labelQuery, setLabelQuery] = useState("");
  const [labelBusy, setLabelBusy] = useState(false);
  const [labelError, setLabelError] = useState<string | null>(null);
  const labelPickerRef = useRef<HTMLDivElement | null>(null);
  const descriptionEditorRef = useRef<HTMLDivElement | null>(null);

  const project = projects.find((p) => p.id === (issue?.project_id ?? projectId)) ?? projectFromRoute;
  const workItemsFallback = project ? `/app/projects/${project.id}/work-items` : "/app/projects";
  const workItemsPath = project ? (readWorkItemsPath(project.id) ?? workItemsFallback) : "/app/projects";
  const backToWorkItems = () => {
    if (peek && onClose) {
      onClose();
      return;
    }
    const historyState = window.history.state as { planeReturnTo?: string; planeReturnDepth?: number } | null;
    if (historyState?.planeReturnTo && historyState.planeReturnTo.includes("/work-items")) {
      const depth =
        typeof historyState.planeReturnDepth === "number" && historyState.planeReturnDepth > 0
          ? historyState.planeReturnDepth
          : 0;
      if (depth > 0) window.history.go(-(depth + 1));
      else window.history.back();
      return;
    }
    navigate(workItemsPath, { replace: true });
  };
  const openRelatedWorkItem = (target: string) => {
    const historyState = window.history.state as { planeReturnTo?: string; planeReturnDepth?: number } | null;
    if (historyState?.planeReturnTo) {
      const depth =
        typeof historyState.planeReturnDepth === "number" && historyState.planeReturnDepth >= 0
          ? historyState.planeReturnDepth + 1
          : 1;
      navigate(target, { state: { planeReturnTo: historyState.planeReturnTo, planeReturnDepth: depth } });
      return;
    }
    navigate(target);
  };

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  useEffect(() => {
    if (!peek || !onClose) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !editingDescription && !editingProp) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [peek, onClose, editingDescription, editingProp]);

  useEffect(() => {
    setEditingProp(null);
    setLabelQuery("");
    setLabelError(null);
  }, [keyValue]);

  useEffect(() => {
    if (editingProp !== "labels") return;
    const onDown = (event: MouseEvent) => {
      if (labelPickerRef.current && !labelPickerRef.current.contains(event.target as Node)) {
        setEditingProp(null);
        setLabelQuery("");
        setLabelError(null);
      }
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [editingProp]);

  useEffect(() => {
    if (!editingDescription && !descriptionDirty && !commentDraft.trim()) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [editingDescription, descriptionDirty, commentDraft]);

  const storedDescriptionDraft = useCallback(() => {
    if (!issue) return "";
    try {
      return localStorage.getItem(`plane:desc-draft:${issue.id}`) ?? "";
    } catch {
      return "";
    }
  }, [issue]);

  const saveDescriptionLocalDraft = (html: string) => {
    if (!issue) return;
    try {
      localStorage.setItem(`plane:desc-draft:${issue.id}`, html);
    } catch {
      /* storage unavailable */
    }
  };

  const clearDescriptionLocalDraft = () => {
    if (!issue) return;
    try {
      localStorage.removeItem(`plane:desc-draft:${issue.id}`);
    } catch {
      /* storage unavailable */
    }
    setDescriptionDraftAvailable(false);
  };

  const beginDescriptionEdit = (html?: string) => {
    const next = stripScripts(html ?? (issue?.description_html || ""));
    setDescriptionHtmlDraft(next);
    setDescriptionInitialHtml(next);
    setDescriptionDirty(false);
    setEditingDescription(true);
    window.setTimeout(() => {
      if (descriptionEditorRef.current) descriptionEditorRef.current.innerHTML = next;
    }, 0);
  };

  const cancelDescriptionEdit = () => {
    if (descriptionDirty && !window.confirm("Discard unsaved description changes?")) return;
    setEditingDescription(false);
    setDescriptionDirty(false);
    if (issue) setDescriptionHtmlDraft(stripScripts(issue.description_html || ""));
  };

  const applyDetail = useCallback((detail: PlaneIssueDetail, syncDrafts: boolean) => {
    setIssue(detail);
    setProjectId(detail.project_id);
    if (!syncDrafts) return;
    setTitleDraft(detail.name);
    setDescriptionExpanded(false);
    setDescriptionDraft(htmlToText(detail.description_html || "").replace(/\n\n+/g, "\n\n"));
    const safeDescription = stripScripts(detail.description_html || "");
    setDescriptionHtmlDraft(safeDescription);
    setDescriptionInitialHtml(safeDescription);
    try {
      const savedComment = localStorage.getItem(`plane:comment-draft:${detail.id}`);
      if (savedComment) setCommentDraft(savedComment);
    } catch {
      /* storage unavailable */
    }
    try {
      const savedDraft = localStorage.getItem(`plane:desc-draft:${detail.id}`);
      setDescriptionDraftAvailable(Boolean(savedDraft && savedDraft !== safeDescription));
    } catch {
      setDescriptionDraftAvailable(false);
    }
  }, []);

  const routeProjectId = route.projectId;
  const fallbackProjectId = projectFromRoute?.id ?? null;

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    const isCurrent = () => requestIdRef.current === requestId;
    if (!workspaceSlug || !keyValue) {
      setLoading(false);
      setFailure("Work item key is missing from the URL.");
      return;
    }
    setFailure(null);
    setNotFound(false);
    const normalizedKey = keyValue.trim().toUpperCase();
    const cached = peekIssueByKey(workspaceSlug, keyValue);
    const sameKeyAsLoaded = loadedDetailKeyRef.current === normalizedKey;
    if (!sameKeyAsLoaded) {
      setComments([]);
      setRelations({});
      setAttachments([]);
      if (!cached) {
        setIssue(null);
        setTitleDraft("");
        setDescriptionDraft("");
        setDescriptionHtmlDraft("");
        setDescriptionInitialHtml("");
      }
    }
    if (cached) {
      applyDetail(cached, !sameKeyAsLoaded);
      loadedDetailKeyRef.current = normalizedKey;
      setLoading(false);
    } else {
      setLoading(true);
    }

    const projectDataRequests = new Set<string>();
    const requestProjectData = (pid: string | null | undefined) => {
      if (!pid || projectDataRequests.has(pid)) return;
      projectDataRequests.add(pid);
      void Promise.all([
        getProjectCore(workspaceSlug, pid),
        getProjectMembers(workspaceSlug, pid).catch(() => [] as PlaneProjectMember[]),
        getProjectEstimates(workspaceSlug, pid),
      ])
        .then(([core, members, projectEstimates]) => {
          if (!isCurrent()) return;
          setStates(core.states);
          setLabels(core.labels ?? []);
          setProjectIssues(core.issues);
          setProjectMembers(members);
          setEstimates(projectEstimates);
        })
        .catch((err) => {
          if (isCurrent()) {
            setFailure(err instanceof Error ? err.message : "Could not load project details.");
            setLoading(false);
          }
        });
    };

    let relatedRequestId: string | null = null;
    const requestRelated = (detail: PlaneIssueDetail) => {
      if (!isCurrent() || relatedRequestId === detail.id) return;
      relatedRequestId = detail.id;
      const related = takeIssueRelated(workspaceSlug, detail.project_id, detail.id);
      related.comments.then((list) => {
        if (isCurrent() && relatedRequestId === detail.id) setComments(list);
      });
      related.relations.then((map) => {
        if (isCurrent() && relatedRequestId === detail.id) setRelations(map);
      });
      related.attachments.then((list) => {
        if (isCurrent() && relatedRequestId === detail.id) setAttachments(list);
      });
    };

    const knownProjectId = routeProjectId ?? fallbackProjectId ?? cached?.project_id ?? null;
    requestProjectData(knownProjectId);
    if (cached) requestRelated(cached);

    try {
      const detail = await getIssueByKey(workspaceSlug, keyValue, cached ? { force: true } : undefined);
      if (!isCurrent()) return;
      const syncDrafts = loadedDetailKeyRef.current !== normalizedKey;
      applyDetail(detail, syncDrafts);
      loadedDetailKeyRef.current = normalizedKey;
      setLoading(false);
      requestProjectData(detail.project_id);
      requestRelated(detail);
    } catch (err) {
      if (!isCurrent()) return;
      const status = (err as { status?: number } | null)?.status;
      if (status === 404) {
        setNotFound(true);
        setLoading(false);
      } else if (!cached) {
        setFailure(err instanceof Error ? err.message : "Could not load this work item.");
        setLoading(false);
      }
    }
  }, [workspaceSlug, keyValue, routeProjectId, fallbackProjectId, applyDetail]);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!copied) return;
    const t = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(t);
  }, [copied]);

  const updateIssue = async (
    field: string,
    patch: Partial<PlaneIssue>,
    optimistic: Partial<PlaneIssueDetail>,
    successText: string
  ): Promise<boolean> => {
    if (!workspace || !issue) return false;
    setSavingField(field);
    setIssue((prev) => (prev ? { ...prev, ...optimistic } : prev));
    try {
      await patchIssue(workspace.slug, issue.project_id, issue.id, patch);
      updateCachedIssueDetail(workspace.slug, keyValue, optimistic);
      invalidateProjectCache(issue.project_id);
      setNotice({ tone: "ok", text: successText });
      return true;
    } catch (err) {
      setIssue((prev) =>
        prev
          ? {
              ...prev,
              ...({
                name: issue.name,
                state_id: issue.state_id,
                state__group: issue.state__group,
                priority: issue.priority,
                assignee_ids: issue.assignee_ids,
                start_date: issue.start_date,
                target_date: issue.target_date,
                label_ids: issue.label_ids,
                qa_engineer_id: issue.qa_engineer_id,
                qa_engineer_detail: issue.qa_engineer_detail,
                description_html: issue.description_html,
                estimate_point: issue.estimate_point,
              } as Partial<PlaneIssueDetail>),
            }
          : prev
      );
      setTitleDraft(issue.name);
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Update failed." });
      return false;
    } finally {
      setSavingField(null);
    }
  };

  const state = useMemo(() => states.find((s) => s.id === issue?.state_id), [states, issue?.state_id]);
  const subIssues = useMemo(
    () => (issue ? projectIssues.filter((entry) => entry.parent_id === issue.id) : []),
    [projectIssues, issue?.id]
  );
  const assigneeId = (issue?.assignee_ids ?? [])[0];
  const assigneeMember = assigneeId ? membersById[assigneeId] : undefined;
  const assigneeName = assigneeMember
    ? assigneeMember.member.display_name ||
      `${assigneeMember.member.first_name ?? ""} ${assigneeMember.member.last_name ?? ""}`.trim() ||
      assigneeMember.member.email ||
      ""
    : "";
  const projectMemberEntries = useMemo(() => {
    const ids = new Set(projectMembers.map((m) => m.member));
    const list = Object.values(membersById).filter((m) => ids.has(m.member.id));
    return list.length ? list : Object.values(membersById);
  }, [projectMembers, membersById]);
  const labelMap = useMemo(() => new Map(labels.map((label) => [label.id, label.name])), [labels]);
  const estimatePoints = useMemo<PlaneEstimatePoint[]>(
    () => estimates.flatMap((estimate) => estimate.points ?? []),
    [estimates]
  );
  const estimatePointById = useMemo(() => new Map(estimatePoints.map((point) => [point.id, point])), [estimatePoints]);
  const ticketIcon = (typeId: string | null | undefined, size = 14) => (
    <TicketTypeIcon typeId={typeId} ticketTypesById={ticketTypesById} size={size} />
  );
  const estimateLabel = (value: string | number | null | undefined) => {
    if (value === null || value === undefined || value === "") return "No points";
    const point = typeof value === "string" ? estimatePointById.get(value) : undefined;
    return `${point?.value ?? String(value)} pts`;
  };
  const formatDateOnly = (value: string | null | undefined) =>
    value ? formatDate(value, { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }) : "";
  const userDetailName = (detail: PlaneIssueUserDetail | null | undefined) => {
    if (!detail) return "";
    return detail.display_name || `${detail.first_name ?? ""} ${detail.last_name ?? ""}`.trim() || detail.email || "";
  };
  const memberNameForId = (id: string | null | undefined) => {
    if (!id) return "";
    const entry = membersById[id];
    if (!entry) return "";
    const m = entry.member;
    return m.display_name || `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() || m.email || "";
  };
  const reporterId = issue?.created_by ?? issue?.created_by_detail?.id ?? null;
  const reporterName = userDetailName(issue?.created_by_detail) || memberNameForId(reporterId);
  const qaEngineerId = issue?.qa_engineer_id ?? issue?.qa_engineer_detail?.id ?? null;
  const qaEngineerName = userDetailName(issue?.qa_engineer_detail) || memberNameForId(qaEngineerId);
  const memberDetailFor = (id: string | null): PlaneIssueUserDetail | null => {
    if (!id) return null;
    const entry = membersById[id];
    if (!entry) {
      if (issue?.qa_engineer_detail?.id === id) return issue.qa_engineer_detail;
      return { id };
    }
    const m = entry.member;
    return {
      id: m.id,
      display_name: m.display_name ?? null,
      first_name: m.first_name ?? null,
      last_name: m.last_name ?? null,
      email: m.email ?? null,
      avatar_url: m.avatar_url ?? null,
    };
  };
  const filteredLabels = useMemo(() => {
    const needle = labelQuery.trim().toLowerCase();
    if (!needle) return labels;
    return labels.filter((label) => label.name.toLowerCase().includes(needle));
  }, [labels, labelQuery]);
  const exactLabelMatch = useMemo(() => {
    const needle = labelQuery.trim().toLowerCase();
    if (!needle) return null;
    return labels.find((label) => label.name.trim().toLowerCase() === needle) ?? null;
  }, [labels, labelQuery]);

  const toggleIssueLabel = async (labelId: string) => {
    if (!issue) return;
    const current = issue.label_ids ?? [];
    const next = current.includes(labelId) ? current.filter((id) => id !== labelId) : [...current, labelId];
    await updateIssue(
      "labels",
      { label_ids: next },
      { label_ids: next },
      next.length ? "Labels updated." : "Labels cleared."
    );
  };

  const createAndAttachLabel = async (rawName: string) => {
    if (!workspace || !issue || labelBusy) return;
    const name = rawName.trim();
    if (!name) return;
    setLabelError(null);
    if (exactLabelMatch) {
      if (!(issue.label_ids ?? []).includes(exactLabelMatch.id)) {
        await toggleIssueLabel(exactLabelMatch.id);
      }
      setLabelQuery("");
      return;
    }
    setLabelBusy(true);
    try {
      const created = await createProjectLabel(workspace.slug, issue.project_id, { name });
      if (!created || !created.id) throw new Error("The label was not created.");
      const newLabel: PlaneLabel = {
        ...created,
        id: String(created.id),
        name: created.name || name,
        color: created.color || "var(--color-text-muted)",
      };
      setLabels((previous) =>
        previous.some((label) => label.id === newLabel.id) ? previous : [...previous, newLabel]
      );
      invalidateProjectCache(issue.project_id);
      if (typeof window !== "undefined") {
        window.dispatchEvent(
          new CustomEvent("plane:project-labels-updated", {
            detail: { projectId: issue.project_id, label: newLabel },
          })
        );
      }
      const current = issue.label_ids ?? [];
      if (!current.includes(newLabel.id)) {
        const next = [...current, newLabel.id];
        await updateIssue(
          "labels",
          { label_ids: next },
          { label_ids: next },
          `Label “${newLabel.name}” added.`
        );
      }
      setLabelQuery("");
    } catch (err) {
      setLabelError(err instanceof Error ? err.message : "Could not create label.");
    } finally {
      setLabelBusy(false);
    }
  };

  const relationsList = useMemo(() => {
    const labels: Array<[string, string]> = [
      ["blocking", "blocks"],
      ["blocked_by", "blocked by"],
      ["relates_to", "relates to"],
      ["duplicate", "duplicates"],
      ["duplicated_by", "duplicated by"],
    ];
    const rows: Array<{ typeKey: string; type: string; issue: PlaneIssue }> = [];
    for (const [key, label] of labels) {
      for (const item of (relations as Record<string, PlaneIssue[] | undefined>)[key] ?? []) {
        if (item && item.id) rows.push({ typeKey: key, type: label, issue: item });
      }
    }
    return rows;
  }, [relations]);

  const copyLink = () => {
    const shortKey = project && issue ? issueKey(project, issue) : keyValue;
    const url = shortKey ? `${window.location.origin}/${shortKey}` : window.location.origin;
    navigator.clipboard?.writeText(url).catch(() => undefined);
    setCopied(true);
  };

  const submitComment = async () => {
    if (!workspace || !issue) return;
    if (!commentDraft.trim()) {
      setCommentError(true);
      return;
    }
    setCommentError(false);
    setPostingComment(true);
    try {
      await createIssueComment(workspace.slug, issue.project_id, issue.id, textToHtml(commentDraft.trim()));
      const fresh = await getIssueComments(workspace.slug, issue.project_id, issue.id);
      setComments(fresh);
      setCommentDraft("");
      try {
        localStorage.removeItem(`plane:comment-draft:${issue.id}`);
      } catch {
        /* storage unavailable */
      }
      setNotice({ tone: "ok", text: "Comment posted." });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not post comment." });
    } finally {
      setPostingComment(false);
    }
  };

  const addRelation = async () => {
    if (!workspace || !issue || !relationTargetId) return;
    setRelationBusy(true);
    try {
      await createIssueRelation(workspace.slug, issue.project_id, issue.id, relationType, relationTargetId);
      const fresh = await getIssueRelations(workspace.slug, issue.project_id, issue.id);
      setRelations(fresh);
      setRelationOpen(false);
      setRelationTargetId("");
      setNotice({ tone: "ok", text: "Relation added." });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not add relation." });
    } finally {
      setRelationBusy(false);
    }
  };

  const removeRelation = async (typeKey: string, relatedIssueId: string) => {
    if (!workspace || !issue) return;
    setRelationBusy(true);
    try {
      await removeIssueRelation(workspace.slug, issue.project_id, issue.id, typeKey, relatedIssueId);
      const fresh = await getIssueRelations(workspace.slug, issue.project_id, issue.id);
      setRelations(fresh);
      setNotice({ tone: "ok", text: "Relation removed." });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not remove relation." });
    } finally {
      setRelationBusy(false);
    }
  };

  const addSubIssue = async () => {
    if (!workspace || !issue || !subIssueTitle.trim()) return;
    setSubIssueBusy(true);
    try {
      const created = await createIssue(workspace.slug, issue.project_id, {
        name: subIssueTitle.trim(),
        parent_id: issue.id,
        state_id: issue.state_id,
      });
      setProjectIssues((prev) => [...prev, created]);
      setSubIssueTitle("");
      invalidateProjectCache(issue.project_id);
      setNotice({ tone: "ok", text: "Sub-issue created." });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not create sub-issue." });
    } finally {
      setSubIssueBusy(false);
    }
  };

  const uploadAttachment = async (file: File | null | undefined) => {
    if (!workspace || !issue || !file) return;
    setAttachmentBusy(true);
    try {
      const uploaded = await uploadIssueAttachment(workspace.slug, issue.project_id, issue.id, file);
      const fresh = await getIssueAttachments(workspace.slug, issue.project_id, issue.id);
      setAttachments(fresh.length ? fresh : [...attachments, uploaded]);
      setNotice({ tone: "ok", text: "Attachment uploaded." });
    } catch (err) {
      setNotice({ tone: "error", text: err instanceof Error ? err.message : "Could not upload attachment." });
    } finally {
      setAttachmentBusy(false);
    }
  };

  const changeEstimate = async (nextEstimate: string | number, trackUndo = true) => {
    if (!workspace || !issue) return;
    const previous = issue.estimate_point ?? null;
    await updateIssue(
      "estimate",
      { estimate_point: nextEstimate || null },
      { estimate_point: nextEstimate || null },
      nextEstimate ? `Points set to ${estimateLabel(nextEstimate)}.` : "Points cleared."
    );
    if (trackUndo) setEstimateUndo(previous);
  };

  const renderPropSelect = (
    field: string,
    label: React.ReactNode,
    ariaLabel: string,
    value: string,
    options: Array<{ value: string; label: string }>,
    onCommit: (next: string) => void,
    display: React.ReactNode,
    disabled = false
  ) => (
    <div className="prop-row">
      <span className="prop-label">{label}</span>
      {editingProp === field ? (
        <select
          className="prop-select prop-edit-control"
          aria-label={ariaLabel}
          autoFocus
          value={value}
          disabled={disabled || savingField === field}
          onChange={(event) => {
            const next = event.target.value;
            setEditingProp(null);
            onCommit(next);
          }}
          onBlur={() => setEditingProp(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setEditingProp(null);
            }
          }}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      ) : (
        <button
          type="button"
          className="prop-value-btn"
          aria-label={`Edit ${ariaLabel}`}
          onClick={() => setEditingProp(field)}
        >
          {display}
          <ChevronDown size={12} className="prop-edit-caret" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const renderPropDate = (
    field: string,
    label: React.ReactNode,
    ariaLabel: string,
    value: string,
    onCommit: (next: string) => void,
    display: React.ReactNode
  ) => (
    <div className="prop-row">
      <span className="prop-label">{label}</span>
      {editingProp === field ? (
        <input
          type="date"
          className="prop-date prop-edit-control"
          aria-label={ariaLabel}
          autoFocus
          value={value}
          disabled={savingField === field}
          onChange={(event) => {
            const next = event.target.value;
            setEditingProp(null);
            onCommit(next);
          }}
          onBlur={() => setEditingProp(null)}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              event.stopPropagation();
              setEditingProp(null);
            }
          }}
        />
      ) : (
        <button
          type="button"
          className="prop-value-btn"
          aria-label={`Edit ${ariaLabel}`}
          onClick={() => setEditingProp(field)}
        >
          {display}
          <ChevronDown size={12} className="prop-edit-caret" aria-hidden="true" />
        </button>
      )}
    </div>
  );

  const relationTarget = (rel: PlaneIssue): string | null => {
    const targetProject = projects.find((p) => p.id === rel.project_id);
    if (!targetProject) return null;
    return `/app/projects/${targetProject.id}/issues/${issueKey(targetProject, rel)}`;
  };
  const subIssueTarget = (sub: PlaneIssue): string | null => {
    const targetProject = projects.find((p) => p.id === sub.project_id) ?? project;
    if (!targetProject) return null;
    return `/app/projects/${targetProject.id}/issues/${issueKey(targetProject, sub)}`;
  };

  if (previewState === "loading" || loading) {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={backToWorkItems}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <LoadingBlock label="Loading work item…" rows={8} />
      </div>
    );
  }

  if (notFound || previewState === "empty") {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={backToWorkItems}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <EmptyBlock
          title="Work item not found"
          description={`The work item ${keyValue} does not exist or you do not have access to it.`}
          actionLabel="Back to work items"
          onAction={backToWorkItems}
        />
      </div>
    );
  }

  if (previewState === "error" || failure || !issue) {
    return (
      <div className="page">
        <button type="button" className="link-btn" onClick={backToWorkItems}>
          <ArrowLeft size={13} aria-hidden="true" /> Work items
        </button>
        <ErrorBlock
          message={failure ?? "Could not load this work item."}
          onRetry={() => {
            setPreviewState("ready");
            void load();
          }}
        />
      </div>
    );
  }

  const displayProject = project;
  const descriptionHtml = stripScripts(issue.description_html || "");
  const descriptionText = htmlToText(descriptionHtml);
  const descriptionLong = descriptionText.length > 500;
  const relationsTargets = projectIssues.filter((candidate) => {
    if (!issue || candidate.id === issue.id) return false;
    return !relationsList.some((row) => row.issue.id === candidate.id);
  });

  return (
    <div className={`page issue-page${peek ? " issue-page--peek" : ""}`}>
      <div className={`issue-nav${peek ? " issue-nav--peek" : ""}`}>
        {!peek ? (
          <button type="button" className="link-btn" onClick={backToWorkItems}>
            <ArrowLeft size={13} aria-hidden="true" /> Back
          </button>
        ) : null}
        {peek && onClose ? (
          <button
            type="button"
            className="issue-peek-close"
            aria-label="Close work item detail"
            onClick={onClose}
          >
            <X size={14} aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {notice ? (
        <div
          className="notice-bar"
          role="status"
          style={
            notice.tone === "error"
              ? {
                  borderColor: "var(--color-error)",
                  background: "color-mix(in srgb, var(--color-error) 10%, transparent)",
                }
              : undefined
          }
        >
          <span>{notice.text}</span>
        </div>
      ) : null}

      <div className="issue-layout">
        <div className="stack" style={{ gap: 16, minWidth: 0 }}>
          <header className="card issue-head">
            <div className="row" style={{ gap: 8 }}>
              <span className="mono muted ticket-key" style={{ fontSize: 12 }}>
                {ticketIcon(issue.type_id, 16)}
                {keyValue}
              </span>
              <StatusBadge status={state?.name ?? "Backlog"} />
              <PriorityBadge priority={priorityLabel(issue.priority)} />
              {savingField ? <span className="muted">Saving…</span> : null}
            </div>
            <input
              className="issue-title-input"
              aria-label="Work item title"
              value={titleDraft}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={() => {
                const next = titleDraft.trim();
                if (next && next !== issue.name)
                  void updateIssue("name", { name: next }, { name: next }, "Title updated.");
                else setTitleDraft(issue.name);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") (e.target as HTMLInputElement).blur();
              }}
            />
            <div className="row" style={{ gap: 8 }}>
              <button type="button" className="btn-secondary" onClick={copyLink}>
                {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
                {copied ? "Link copied" : "Copy link"}
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(`${issueKey(displayProject ?? undefined, issue)} ${issue.name}`)
                    .catch(() => undefined);
                  setNotice({ tone: "ok", text: "Copied work item reference." });
                }}
              >
                <Share2 size={14} aria-hidden="true" /> Share
              </button>
              <button type="button" className="icon-btn" aria-label="More actions">
                <MoreHorizontal size={16} aria-hidden="true" />
              </button>
            </div>
          </header>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">Description</h2>
              <button
                type="button"
                className="link-btn"
                onClick={() => (editingDescription ? cancelDescriptionEdit() : beginDescriptionEdit())}
              >
                {editingDescription ? "Cancel" : "Edit"}
              </button>
            </div>
            {descriptionDraftAvailable && !editingDescription ? (
              <div className="notice-bar" role="status" style={{ marginBottom: 10 }}>
                <span>Saved draft found for this description.</span>
                <span className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="link-btn"
                    onClick={() => {
                      const saved = storedDescriptionDraft();
                      beginDescriptionEdit(saved);
                      setDescriptionDraftAvailable(false);
                    }}
                  >
                    Restore draft
                  </button>
                  <button type="button" className="link-btn" onClick={clearDescriptionLocalDraft}>
                    Discard draft
                  </button>
                </span>
              </div>
            ) : null}
            {editingDescription ? (
              <div className="stack" style={{ gap: 8 }}>
                <div
                  id="issue-description"
                  ref={descriptionEditorRef}
                  className="description-editor doc-content"
                  contentEditable
                  suppressContentEditableWarning
                  role="textbox"
                  aria-multiline="true"
                  aria-label="Description"
                  dangerouslySetInnerHTML={{ __html: descriptionInitialHtml }}
                  onInput={(e) => {
                    const html = (e.currentTarget as HTMLDivElement).innerHTML;
                    setDescriptionHtmlDraft(html);
                    setDescriptionDirty(true);
                    saveDescriptionLocalDraft(html);
                  }}
                />
                <div className="row">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={savingField === "description"}
                    onClick={async () => {
                      const html =
                        stripScripts(descriptionEditorRef.current?.innerHTML ?? descriptionHtmlDraft) || "<p></p>";
                      const saved = await updateIssue(
                        "description",
                        { description_html: html },
                        { description_html: html },
                        "Description updated."
                      );
                      if (!saved) return;
                      setDescriptionHtmlDraft(html);
                      setDescriptionInitialHtml(html);
                      setDescriptionDirty(false);
                      setEditingDescription(false);
                      clearDescriptionLocalDraft();
                    }}
                  >
                    {savingField === "description" ? "Saving…" : "Save description"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={cancelDescriptionEdit}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : descriptionText ? (
              <>
                <div
                  className="description-clamp"
                  data-collapsed={descriptionLong && !descriptionExpanded ? "true" : "false"}
                  style={{ maxHeight: descriptionLong && !descriptionExpanded ? "80dvh" : undefined }}
                >
                  <div className="doc-content" dangerouslySetInnerHTML={{ __html: descriptionHtml }} />
                </div>
                {descriptionLong ? (
                  <button
                    type="button"
                    className="link-btn description-toggle"
                    aria-expanded={descriptionExpanded}
                    onClick={() => setDescriptionExpanded((v) => !v)}
                  >
                    {descriptionExpanded ? (
                      <ChevronUp size={14} aria-hidden="true" />
                    ) : (
                      <ChevronDown size={14} aria-hidden="true" />
                    )}
                    {descriptionExpanded ? "Show less" : "Read more"}
                  </button>
                ) : null}
              </>
            ) : (
              <p className="muted" style={{ margin: 0 }}>
                No description yet. Click Edit to add context and acceptance criteria.
              </p>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">
                Sub-issues <span className="muted">{subIssues.length}</span>
              </h2>
              {displayProject ? (
                <button type="button" className="link-btn" onClick={backToWorkItems}>
                  Open project board
                </button>
              ) : null}
            </div>
            {subIssues.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No sub-issues. Break this item down when the scope grows.
              </p>
            ) : (
              <div className="stack" style={{ gap: 2 }}>
                {subIssues.map((sub) => {
                  const target = subIssueTarget(sub);
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      className="list-row"
                      onClick={() => target && openRelatedWorkItem(target)}
                    >
                      <span className="mono muted ticket-key" style={{ fontSize: 11, minWidth: 78, flex: "none" }}>
                        {ticketIcon(sub.type_id, 14)}
                        {displayProject?.identifier}-{sub.sequence_id}
                      </span>
                      <span className="row-main">
                        <span className="row-title">{sub.name}</span>
                      </span>
                      <StatusBadge status={states.find((s) => s.id === sub.state_id)?.name ?? "Backlog"} />
                    </button>
                  );
                })}
              </div>
            )}
            <div className="row" style={{ gap: 8, marginTop: 10 }}>
              <input
                className="field-input"
                aria-label="New sub-issue title"
                placeholder="Add a sub-issue…"
                value={subIssueTitle}
                onChange={(e) => setSubIssueTitle(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    void addSubIssue();
                  }
                }}
              />
              <button
                type="button"
                className="btn-secondary"
                disabled={subIssueBusy || !subIssueTitle.trim()}
                onClick={() => {
                  void addSubIssue();
                }}
              >
                <Plus size={14} aria-hidden="true" /> {subIssueBusy ? "Adding…" : "Add sub-issue"}
              </button>
            </div>
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">
                <Paperclip size={14} aria-hidden="true" /> Attachments{" "}
                <span className="muted">{attachments.length}</span>
              </h2>
              <label className="btn-secondary" style={{ cursor: attachmentBusy ? "wait" : "pointer" }}>
                <Paperclip size={14} aria-hidden="true" /> {attachmentBusy ? "Uploading…" : "Attach file"}
                <input
                  type="file"
                  hidden
                  disabled={attachmentBusy}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    void uploadAttachment(file);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            </div>
            {attachments.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No attachments on this work item yet.
              </p>
            ) : (
              <div className="stack" style={{ gap: 6 }}>
                {attachments.map((attachment) => {
                  const name = attachment.attributes?.name || attachment.asset || attachment.id;
                  return (
                    <div key={attachment.id} className="row" style={{ justifyContent: "space-between", gap: 8 }}>
                      <span className="row" style={{ gap: 6, minWidth: 0 }}>
                        <Paperclip size={13} aria-hidden="true" />
                        {attachment.asset_url ? (
                          <a href={attachment.asset_url} target="_blank" rel="noreferrer" className="link-btn">
                            {name}
                          </a>
                        ) : (
                          <span>{name}</span>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">
                <MessageSquare size={14} aria-hidden="true" /> Activity <span className="muted">{comments.length}</span>
              </h2>
            </div>
            <div className="comment-composer">
              <AvatarChip name={assigneeName || userDisplayName(membersById)} size="md" />
              <div style={{ flex: 1, minWidth: 0 }}>
                <label
                  htmlFor="comment-box"
                  className="sr-only"
                  style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }}
                >
                  Add a comment
                </label>
                <textarea
                  id="comment-box"
                  className="field-input"
                  rows={3}
                  value={commentDraft}
                  aria-invalid={commentError}
                  onChange={(e) => {
                    const value = e.target.value;
                    setCommentDraft(value);
                    setCommentError(false);
                    if (!issue) return;
                    try {
                      if (value.trim()) localStorage.setItem(`plane:comment-draft:${issue.id}`, value);
                      else localStorage.removeItem(`plane:comment-draft:${issue.id}`);
                    } catch {
                      /* storage unavailable */
                    }
                  }}
                  placeholder="Leave a comment or update the team…"
                />
                {commentError ? <span className="field-error">Write a comment before posting.</span> : null}
                <div className="row" style={{ marginTop: 8, justifyContent: "space-between" }}>
                  <span className="muted">Markdown supported</span>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => {
                      void submitComment();
                    }}
                    disabled={postingComment}
                  >
                    <Send size={13} aria-hidden="true" /> {postingComment ? "Posting…" : "Comment"}
                  </button>
                </div>
              </div>
            </div>
            <div className="divider" style={{ margin: "14px 0" }} />
            <div className="stack" style={{ gap: 14 }}>
              {comments.length === 0 ? (
                <p className="muted" style={{ margin: 0 }}>
                  No comments yet. Start the conversation above.
                </p>
              ) : (
                comments.map((comment) => {
                  const actor = comment.actor_detail;
                  const name = actor
                    ? actor.display_name || `${actor.first_name ?? ""} ${actor.last_name ?? ""}`.trim() || "Member"
                    : "Member";
                  return (
                    <div key={comment.id} className="comment">
                      <AvatarChip name={name} />
                      <div className="row-main">
                        <div className="row" style={{ gap: 8 }}>
                          <strong style={{ fontSize: 13, color: "var(--color-text-heading)" }}>{name}</strong>
                          <span className="muted">{formatRelative(comment.created_at)}</span>
                          {comment.edited_at ? <span className="muted">· edited</span> : null}
                        </div>
                        {comment.comment_html ? (
                          <div
                            className="doc-content"
                            style={{ marginTop: 4 }}
                            dangerouslySetInnerHTML={{ __html: stripScripts(comment.comment_html) }}
                          />
                        ) : (
                          <p style={{ margin: "4px 0 0", fontSize: 13, lineHeight: 1.55 }}>
                            {comment.comment_stripped}
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <aside className="issue-side stack" aria-label="Work item properties">
          <section className="card">
            <h2 className="card-title" style={{ marginBottom: 10 }}>
              Properties
            </h2>
            {renderPropSelect(
              "state",
              "State",
              "State",
              issue.state_id,
              states.map((entry) => ({ value: entry.id, label: entry.name })),
              (next) => {
                const nextState = states.find((entry) => entry.id === next);
                if (!nextState) return;
                void (async () => {
                  const saved = await updateIssue(
                    "state",
                    { state_id: nextState.id },
                    { state_id: nextState.id, state__group: nextState.group },
                    `State changed to ${nextState.name}.`
                  );
                  if (saved) {
                    setProjectIssues((prev) =>
                      prev.map((sub) =>
                        sub.parent_id === issue.id
                          ? { ...sub, state_id: nextState.id, state__group: nextState.group }
                          : sub
                      )
                    );
                    onStateChanged?.(issue.id, nextState.id, nextState.group);
                  }
                })();
              },
              <StatusBadge status={state?.name ?? "Backlog"} />
            )}
            {renderPropSelect(
              "priority",
              <>
                <Flag size={14} aria-hidden="true" />
                <span>Priority</span>
              </>,
              "Priority",
              (issue.priority || "none").toLowerCase(),
              PRIORITIES.map((entry) => ({ value: entry, label: priorityLabel(entry) })),
              (next) => {
                void updateIssue(
                  "priority",
                  { priority: next },
                  { priority: next },
                  `Priority set to ${priorityLabel(next)}.`
                );
              },
              <PriorityBadge priority={priorityLabel(issue.priority)} />
            )}
            {renderPropSelect(
              "assignee",
              <>
                <User size={14} aria-hidden="true" />
                <span>Assignee</span>
              </>,
              "Assignee",
              assigneeId ?? "",
              [
                { value: "", label: "Unassigned" },
                ...projectMemberEntries.map((entry) => {
                  const m = entry.member;
                  return {
                    value: m.id,
                    label:
                      m.display_name ||
                      `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() ||
                      m.email ||
                      m.id,
                  };
                }),
              ],
              (next) => {
                const value = next || null;
                void updateIssue(
                  "assignee",
                  { assignee_ids: value ? [value] : [] },
                  { assignee_ids: value ? [value] : [] },
                  value ? "Assignee updated." : "Work item unassigned."
                );
              },
              <span className={assigneeName ? undefined : "muted"}>{assigneeName || "Unassigned"}</span>
            )}
            <div className="prop-row">
              <span className="prop-label">
                <User size={14} aria-hidden="true" />
                <span>Reporter</span>
              </span>
              <span className="prop-value prop-user-value">
                {reporterName ? (
                  <>
                    <AvatarChip name={reporterName} />
                    <span>{reporterName}</span>
                  </>
                ) : (
                  <span className="muted">None</span>
                )}
              </span>
            </div>
            {renderPropSelect(
              "qa_engineer",
              <>
                <User size={14} aria-hidden="true" />
                <span>QA Engineer</span>
              </>,
              "QA Engineer",
              qaEngineerId ?? "",
              [
                { value: "", label: "Unassigned" },
                ...projectMemberEntries.map((entry) => {
                  const m = entry.member;
                  return {
                    value: m.id,
                    label:
                      m.display_name ||
                      `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() ||
                      m.email ||
                      m.id,
                  };
                }),
              ],
              (next) => {
                const value = next || null;
                void updateIssue(
                  "qa_engineer",
                  { qa_engineer_id: value },
                  { qa_engineer_id: value, qa_engineer_detail: memberDetailFor(value) },
                  value ? "QA Engineer updated." : "QA Engineer cleared."
                );
              },
              <span className={qaEngineerName ? undefined : "muted"}>{qaEngineerName || "Unassigned"}</span>
            )}
            {renderPropDate(
              "start_date",
              <>
                <CalendarDays size={14} aria-hidden="true" />
                <span>Start date</span>
              </>,
              "Start date",
              issue.start_date ? issue.start_date.slice(0, 10) : "",
              (next) => {
                const value = next || null;
                void updateIssue(
                  "start_date",
                  { start_date: value },
                  { start_date: value },
                  value ? "Start date updated." : "Start date cleared."
                );
              },
              issue.start_date ? formatDateOnly(issue.start_date) : <span className="muted">None</span>
            )}
            {renderPropDate(
              "target_date",
              <>
                <CalendarDays size={14} aria-hidden="true" />
                <span>Target date</span>
              </>,
              "Target date",
              issue.target_date ? issue.target_date.slice(0, 10) : "",
              (next) => {
                const value = next || null;
                void updateIssue(
                  "target_date",
                  { target_date: value },
                  { target_date: value },
                  value ? "Target date updated." : "Target date cleared."
                );
              },
              issue.target_date ? formatDateOnly(issue.target_date) : <span className="muted">None</span>
            )}
            {estimateUndo !== undefined ? (
              <div className="prop-row prop-row--undo">
                <span className="prop-label" />
                <button
                  type="button"
                  className="link-btn"
                  onClick={() => {
                    const restore = estimateUndo;
                    setEstimateUndo(undefined);
                    void changeEstimate(restore ?? "", false);
                  }}
                >
                  Undo previous points
                </button>
              </div>
            ) : null}
            {renderPropSelect(
              "estimate",
              <>
                <Clock size={14} aria-hidden="true" />
                <span>Points</span>
              </>,
              "Points",
              issue.estimate_point !== null && issue.estimate_point !== undefined ? String(issue.estimate_point) : "",
              [
                { value: "", label: "No points" },
                ...estimatePoints.map((point) => ({ value: point.id, label: `${point.value} pts` })),
              ],
              (next) => {
                if (
                  !next &&
                  issue.estimate_point !== null &&
                  issue.estimate_point !== undefined &&
                  issue.estimate_point !== ""
                ) {
                  if (!window.confirm("Clear points from this work item?")) return;
                }
                void changeEstimate(next);
              },
              <span className={issue.estimate_point ? undefined : "muted"}>{estimateLabel(issue.estimate_point)}</span>,
              estimatePoints.length === 0
            )}
            <div className="prop-row prop-row--labels">
              <span className="prop-label">
                <Tag size={14} aria-hidden="true" />
                <span>Labels</span>
              </span>
              <div className="prop-edit-anchor" ref={labelPickerRef}>
                <button
                  type="button"
                  className="prop-value-btn prop-value-btn--labels"
                  aria-label="Edit Labels"
                  aria-haspopup="dialog"
                  aria-expanded={editingProp === "labels"}
                  onClick={() => {
                    if (editingProp === "labels") {
                      setEditingProp(null);
                      setLabelQuery("");
                      setLabelError(null);
                    } else {
                      setEditingProp("labels");
                      setLabelError(null);
                    }
                  }}
                >
                  {(issue.label_ids ?? []).length ? (
                    <span className="prop-label-chips">
                      {(issue.label_ids ?? []).map((labelId) => {
                        const label = labels.find((entry) => entry.id === labelId);
                        return (
                          <span
                            key={labelId}
                            className="label-chip"
                            style={
                              label?.color
                                ? {
                                    background: `color-mix(in srgb, ${label.color} 18%, transparent)`,
                                    color: "var(--color-text-heading)",
                                  }
                                : undefined
                            }
                          >
                            {label?.name ?? labelMap.get(labelId) ?? "Unavailable label"}
                          </span>
                        );
                      })}
                    </span>
                  ) : (
                    <span className="muted">None</span>
                  )}
                  <ChevronDown size={12} className="prop-edit-caret" aria-hidden="true" />
                </button>
                {editingProp === "labels" ? (
                  <div
                    className="prop-label-picker"
                    role="dialog"
                    aria-label="Choose or create labels"
                    onKeyDown={(event) => {
                      if (event.key === "Escape") {
                        event.preventDefault();
                        event.stopPropagation();
                        setEditingProp(null);
                        setLabelQuery("");
                        setLabelError(null);
                      }
                    }}
                    onBlur={(event) => {
                      if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
                        setEditingProp(null);
                        setLabelQuery("");
                        setLabelError(null);
                      }
                    }}
                  >
                    <input
                      className="prop-label-search"
                      aria-label="Search or create a label"
                      placeholder="Search or create a label…"
                      autoFocus
                      value={labelQuery}
                      disabled={labelBusy}
                      onChange={(event) => {
                        setLabelQuery(event.target.value);
                        setLabelError(null);
                      }}
                      onKeyDown={(event) => {
                        event.stopPropagation();
                        if (event.key === "Escape") {
                          event.preventDefault();
                          setEditingProp(null);
                          setLabelQuery("");
                          setLabelError(null);
                        } else if (event.key === "Enter") {
                          event.preventDefault();
                          void createAndAttachLabel(labelQuery);
                        }
                      }}
                    />
                    <div
                      className="prop-label-options"
                      role="listbox"
                      aria-multiselectable="true"
                      aria-label="Project labels"
                    >
                      {filteredLabels.map((label) => {
                        const selected = (issue.label_ids ?? []).includes(label.id);
                        return (
                          <button
                            key={label.id}
                            type="button"
                            role="option"
                            aria-selected={selected}
                            className="prop-label-option"
                            disabled={labelBusy}
                            onClick={() => {
                              void toggleIssueLabel(label.id);
                            }}
                          >
                            <span
                              className="prop-label-dot"
                              aria-hidden="true"
                              style={{ background: label.color || "var(--color-text-muted)" }}
                            />
                            <span className="prop-label-name">{label.name}</span>
                            {selected ? <Check size={13} aria-hidden="true" /> : null}
                          </button>
                        );
                      })}
                      {!filteredLabels.length && !labelQuery.trim() ? (
                        <span className="prop-label-empty muted">
                          No labels yet. Type a name and press Enter to create one.
                        </span>
                      ) : null}
                      {labelQuery.trim() && !exactLabelMatch ? (
                        <button
                          type="button"
                          className="prop-label-option prop-label-create"
                          disabled={labelBusy}
                          onClick={() => {
                            void createAndAttachLabel(labelQuery);
                          }}
                        >
                          <Plus size={13} aria-hidden="true" />
                          <span>{labelBusy ? "Creating…" : `Create “${labelQuery.trim()}”`}</span>
                        </button>
                      ) : null}
                    </div>
                    {labelError ? (
                      <span className="field-error" role="alert">
                        {labelError}
                      </span>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
            <div className="prop-row">
              <span className="prop-label">Created</span>
              <span className="prop-value">{formatDate(issue.created_at)}</span>
            </div>
            <div className="prop-row">
              <span className="prop-label">Updated</span>
              <span className="prop-value">{formatRelative(issue.updated_at)}</span>
            </div>
          </section>

          <section className="card">
            <div className="section-row">
              <h2 className="card-title">
                <Link2 size={14} aria-hidden="true" /> Relations
              </h2>
              <button type="button" className="link-btn" onClick={() => setRelationOpen((v) => !v)}>
                <Plus size={13} aria-hidden="true" /> Add relation
              </button>
            </div>
            {relationsList.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No linked work items yet.
              </p>
            ) : (
              <div className="stack" style={{ gap: 8 }}>
                {relationsList.map(({ typeKey, type, issue: rel }) => {
                  const target = relationTarget(rel);
                  return (
                    <div key={`${typeKey}-${rel.id}`} className="row" style={{ gap: 6 }}>
                      <button
                        type="button"
                        className="relation-row"
                        style={{ flex: 1, minWidth: 0 }}
                        onClick={() => target && openRelatedWorkItem(target)}
                        disabled={!target}
                      >
                        <span className="relation-type">
                          {type === "blocks" ? (
                            <ArrowRight size={12} aria-hidden="true" />
                          ) : type === "blocked by" ? (
                            <ArrowLeft size={12} aria-hidden="true" />
                          ) : (
                            <Link2 size={12} aria-hidden="true" />
                          )}
                          {type}
                        </span>
                        <span className="mono muted ticket-key" style={{ fontSize: 11 }}>
                          {ticketIcon(rel.type_id, 14)}
                          {issueKey(
                            projects.find((p) => p.id === rel.project_id),
                            rel
                          )}
                        </span>
                        <span className="relation-title">{rel.name}</span>
                      </button>
                      <button
                        type="button"
                        className="icon-btn"
                        aria-label={`Remove relation to ${rel.name}`}
                        disabled={relationBusy}
                        onClick={() => {
                          void removeRelation(typeKey, rel.id);
                        }}
                      >
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
            {relationOpen ? (
              <div className="stack" style={{ gap: 8, marginTop: 10 }}>
                <select
                  className="state-select"
                  aria-label="Relation type"
                  value={relationType}
                  onChange={(e) => setRelationType(e.target.value)}
                >
                  <option value="blocking">blocks</option>
                  <option value="blocked_by">blocked by</option>
                  <option value="relates_to">relates to</option>
                  <option value="duplicate">duplicates</option>
                  <option value="duplicated_by">duplicated by</option>
                </select>
                <div className="relation-picker" role="radiogroup" aria-label="Related work item">
                  {relationsTargets.length === 0 ? (
                    <span className="muted" style={{ padding: "6px 8px" }}>
                      No other work items available to link.
                    </span>
                  ) : (
                    relationsTargets.map((candidate) => {
                      const checked = relationTargetId === candidate.id;
                      return (
                        <label
                          key={candidate.id}
                          className="relation-pick-row"
                          data-selected={checked ? "true" : undefined}
                        >
                          <input
                            type="radio"
                            name="relation-target"
                            value={candidate.id}
                            checked={checked}
                            onChange={() => setRelationTargetId(candidate.id)}
                          />
                          {ticketIcon(candidate.type_id, 14)}
                          <span className="mono muted relation-pick-key" style={{ fontSize: 11 }}>
                            {displayProject?.identifier}-{candidate.sequence_id}
                          </span>
                          <span className="relation-pick-title">{candidate.name}</span>
                        </label>
                      );
                    })
                  )}
                </div>
                <div className="row" style={{ gap: 6 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={relationBusy || !relationTargetId}
                    onClick={() => {
                      void addRelation();
                    }}
                  >
                    {relationBusy ? "Adding…" : "Add relation"}
                  </button>
                  <button type="button" className="btn-secondary" onClick={() => setRelationOpen(false)}>
                    Cancel
                  </button>
                </div>
              </div>
            ) : null}
          </section>

          <GitHubDevelopmentPanel
            workspaceSlug={workspace?.slug ?? ""}
            projectId={issue.project_id}
            issueId={issue.id}
            issueKeyValue={keyValue || issueKey(displayProject ?? undefined, issue)}
            typeId={issue.type_id}
          />
        </aside>
      </div>
    </div>
  );
}

function userDisplayName(
  membersById: Record<
    string,
    { member: { display_name?: string; first_name?: string; last_name?: string; email?: string } }
  >
): string {
  const first = Object.values(membersById)[0];
  if (!first) return "You";
  return (
    first.member.display_name ||
    `${first.member.first_name ?? ""} ${first.member.last_name ?? ""}`.trim() ||
    first.member.email ||
    "You"
  );
}
