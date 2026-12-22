/** Story data for BulkEditPanel read by the generated stories. */
import type { RecordAttribute, RecordRef } from '../types';
import type { BulkEditException, BulkEditPanelProps } from './BulkEditPanel';

export const SELECTION: RecordRef[] = [
  { id: 'r-1', kind: 'record', label: 'Store 14' },
  { id: 'r-2', kind: 'record', label: 'Store 22' },
  { id: 'r-3', kind: 'record', label: 'Store 31' },
];

/** `current` is the value the selected records share; `'mixed'` is the disagreement the panel never guesses. */
export const ATTRIBUTES: RecordAttribute[] = [
  { key: 'owner', label: 'Owner', type: 'text', current: 'Ada Lovelace' },
  { key: 'amount', label: 'Amount', type: 'money', current: 1200 },
  { key: 'status', label: 'Status', type: 'select', current: 'mixed', options: [
    { value: 'open', label: 'Open' }, { value: 'paid', label: 'Paid' }, { value: 'void', label: 'Void' },
  ] },
  { key: 'archived', label: 'Archived', type: 'boolean', current: false },
];

/** Apply handler that succeeds with no exceptions.
 *
 * @returns Empty exception list.
 */
export const applyAll = async (): Promise<readonly BulkEditException[]> => [];
/** 300 of 500 succeeding is the partial state, not an error page.
 *
 * @returns Partial failure exceptions.
 */
export const applyPartial = async (): Promise<readonly BulkEditException[]> => [
  { record: SELECTION[1]!, error: 'The record is locked by an approval.' },
  { record: SELECTION[2]!, error: 'Store 31 is not in this tenant scope.' },
];
/** Apply handler that rejects with a 503 failure.
 *
 * @returns Never resolves; throws a 503 error.
 */
export const applyFails = async (): Promise<readonly BulkEditException[]> => { throw new Error('503'); };
/** Apply handler that stays pending, keeping the panel saving.
 *
 * @returns Promise that never settles.
 */
export const applyPending = (): Promise<readonly BulkEditException[]> => new Promise<readonly BulkEditException[]>(() => {});

export const stateArgs: Record<string, Record<string, unknown>> = {
  default: {
    id: 'bep-default', selection: SELECTION, attributes: ATTRIBUTES, apply: applyAll, onDismiss: () => {},
  } satisfies Partial<BulkEditPanelProps>,
  'loading': { status: ['loading'] },
  'empty': { selection: [] },
  'error': { apply: applyFails },
  'dirty': {},
  'saving': { apply: applyPending },
  'partial': { apply: applyPartial },
  'committed': {},
  'mixed': {},
  'disabled': { status: ['disabled'] },
  'read-only': { status: ['read-only'] },
};

export const optionalArgs: Record<string, { with: Record<string, unknown>; without: Record<string, unknown> }> = {};
export const countriesArgs: Record<string, Record<string, unknown>> = {};

/** Build a record reference fixture.
 *
 * @param id - Record identifier.
 * @param label - Display label.
 * @returns Record reference.
 */
const ref = (id: string, label: string): RecordRef => ({ id, kind: 'record', label });
/** Build an editable attribute fixture.
 *
 * @param key - Attribute key.
 * @param label - Display label.
 * @param type - Attribute value type.
 * @param current - Current shared value.
 * @returns Record attribute.
 */
const attr = (key: string, label: string, type: RecordAttribute['type'], current: unknown): RecordAttribute => ({ key, label, type, current });

/** One entry per declared stress dimension, for the two props whose `stress` list the contract spells out.
 *  Each kind is a whole value for the prop it stresses, which is what the sweep sets through `setArgs`. */
export const stressArgs: Record<string, Record<string, unknown>> = {
  selection: {
    empty: [],
    one: [SELECTION[0]!],
    many: Array.from({ length: 30 }, (_, i) => ref(`s-${i}`, `Store ${i + 1}`)),
    'long-text': [ref('s-long', 'Warehouse and Distribution Centre for the Northern Metropolitan Region')],
    emoji: [ref('s-emoji', 'Store 🏬 Downtown 🚚')],
    diacritics: [ref('s-diac', 'Ação Çedilha Ñandú Übermäßig')],
    rtl: [ref('s-rtl', 'متجر الرياض — חנות תל אביב')],
  },
  attributes: {
    empty: [],
    one: [ATTRIBUTES[0]!],
    many: Array.from({ length: 30 }, (_, i) => attr(`a-${i}`, `Attribute ${i + 1}`, 'text', `Value ${i + 1}`)),
    'long-text': [attr('note', 'Reconciliation note', 'text', 'Supercalifragilisticexpialidocious '.repeat(6).trim())],
    emoji: [attr('note', 'Note', 'text', 'Launch 🚀 Team 👩‍💻 Done ✅')],
    diacritics: [attr('note', 'Note', 'text', 'Ação Çedilha Ñandú Übermäßig Ærø')],
    rtl: [attr('note', 'Note', 'text', 'مرحبا بالعالم — שלום עולם')],
  },
};
// Fixture API base; an Error story with no handler answers every request with a 500.
export const apiBase = '/api';
export const handlers: Record<string, unknown[]> = { data: [], loading: [], empty: [], error: [] };
