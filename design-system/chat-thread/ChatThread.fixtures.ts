/** Story data for ChatThread; generated stories read these exports only.
 *  A step is the library's own AgentStep type, keeping both surfaces aligned.
 */
import type { Actor, ThreadState } from '../types';
import type { ChatMessage, ChatStep } from './ChatThread';

const DANA: Actor = { id: 'dana', name: 'Dana Alves', avatar: null };
const COPILOT: Actor = { id: 'copilot', name: 'Copilot', avatar: null };

/** Builds one chat step fixture.
 *  @param id - step id.
 *  @param name - tool name.
 *  @param state - step state.
 *  @param extra - additional step fields.
 *  @returns The chat step.
 */
const step = (id: string, name: string, state: ChatStep['state'], extra: Partial<ChatStep> = {}): ChatStep => ({
  id, label: name, state, output: '', children: [],
  toolCall: { name, args: {}, result: state === 'succeeded' ? 'ok' : null },
  error: state === 'failed' ? 'upstream 502 from Plane API' : null,
  ...extra,
});

const STEPS: ChatStep[] = [
  step('s1', 'search_issues', 'succeeded'),
  step('s2', 'fetch_issue_history', 'succeeded'),
  step('s3', 'summarise', 'succeeded'),
];

/** Builds one chat message fixture.
 *  @param id - message id.
 *  @param author - message author.
 *  @param body - message text.
 *  @param timestamp - ISO timestamp.
 *  @param extra - additional message fields.
 *  @returns The chat message.
 */
const msg = (id: string, author: Actor, body: string, timestamp: string, extra: Partial<ChatMessage> = {}): ChatMessage => ({
  id, author, body, timestamp,
  role: author === DANA ? 'user' : 'assistant',
  unread: false, quote: null, state: null, error: null, steps: [],
  ...extra,
});

const MESSAGES: ChatMessage[] = [
  msg('m1', DANA, 'Which work items are still in Triage for Cycle 12, and how many are assigned to me? I need the split by module before the planning review.', '2026-03-04T09:15:00.000Z'),
  msg('m2', COPILOT, 'Four work items are still in Triage, and two of them are assigned to you.', '2026-03-04T09:15:20.000Z', { steps: STEPS, quote: 'Which work items are still in Triage for Cycle 12' }),
];

const THREAD: ThreadState = { threadId: 'PLANE-142', messageCount: 2, awaitingReply: false, lastError: null };

const base = { id: 'chat-default', messages: MESSAGES, threadState: THREAD };

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: base,
  // partial is the tail of an answer still arriving; the streaming prop flags it.
  'partial': { id: 'chat-partial', streaming: true },
  'running': { id: 'chat-running', streaming: true, streamSteps: [step('live', 'write_plan', 'running')] },
  'failed': { id: 'chat-failed', messages: [...MESSAGES, msg('m3', COPILOT, 'Could not reach the Plane API.', '2026-03-04T09:16:00.000Z', { state: 'failed', error: 'upstream 502 from Plane API', steps: [step('f1', 'fetch_issue_history', 'failed')] })] },
  'unread': { id: 'chat-unread', messages: [MESSAGES[0]!, { ...MESSAGES[1]!, unread: true }] },
  'summarized': { id: 'chat-summarized', messages: MESSAGES },
  'read-only': { id: 'chat-readonly', readOnly: true },
  // awaitingReply with no stream is the other partial route; the tail row must render.
  'awaiting': { id: 'chat-awaiting', streaming: false, threadState: { ...THREAD, awaitingReply: true } },
  // A failed stream step shows its error and a retry; it is the visible tail row.
  'stream-failed': {
    id: 'chat-stream-failed',
    streaming: true,
    messages: [MESSAGES[0]!, { ...MESSAGES[1]!, steps: [] }],
    streamSteps: [step('sf', 'fetch_issue_history', 'failed')],
  },
  // loading is a streaming thread with nothing in it yet.
  'loading': { id: 'chat-loading', streaming: true, messages: [] },
  'empty': { id: 'chat-empty', messages: [] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};

export const countriesArgs: Record<string, Record<string, unknown>> = {};

export const stressArgs: Record<string, Record<string, unknown>> = {
  'long-text': { ...base, id: 'chat-long', messages: [msg('long', COPILOT, 'The tool `reconcile_every_open_supplier_account_against_the_purchase_ledger_and_the_goods_receipt_note` returned before the quarter closed.', '2026-03-04T09:15:00.000Z')] },
  emoji: { ...base, id: 'chat-emoji', messages: [msg('emoji', DANA, '🚀 Ship the migration', '2026-03-04T09:15:00.000Z')] },
  diacritics: { ...base, id: 'chat-dia', messages: [msg('dia', DANA, 'Verificar a configuração — ação', '2026-03-04T09:15:00.000Z')] },
  rtl: { ...base, id: 'chat-rtl', messages: [msg('rtl', DANA, 'تحقق من الإعداد', '2026-03-04T09:15:00.000Z')] },
};
