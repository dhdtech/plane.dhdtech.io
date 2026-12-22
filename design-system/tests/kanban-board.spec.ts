// A REAL pointer drag, never a play that dispatches actions.
//
// The defect this covers is exactly the one a play cannot see: `onMove` fires, the live region announces
// "moved to In progress", and the board does not change, because the board is CONTROLLED -- `cards` is the
// page's and the emitted move is a notification, not a mutation. The stories mount the board through the
// fixtures' `mount` wrapper, which re-lists the moved card. Delete that wrapper from
// `kanban-board/KanbanBoard.fixtures.ts` and this test goes red on the column assertion.
import { test, expect, type Page } from '@playwright/test';

const BASE = process.env.SB_URL ?? 'http://127.0.0.1:6007';
const STORY = 'planning-kanbanboard--default';
/** px the board's own pointer machine waits for before a press becomes a drag (`KanbanBoard.tsx` LIFT_DISTANCE). */
const LIFT_DISTANCE = 4;

async function openBoard(page: Page) {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`${BASE}/iframe.html?id=${STORY}&viewMode=story&globals=theme:light`);
  await expect(page.locator('body.sb-show-preparing-story'), 'the story never finished preparing').toHaveCount(0, { timeout: 30_000 });
  await expect(page.locator('vite-error-overlay'), 'build overlay').toHaveCount(0);
  // The board's own root -- every composed primitive carries `data-part="root"` of its own.
  await expect(page.locator('[data-ui="kanban-board"][data-part="root"]')).toBeAttached();
}

/** The card ids a column holds, read off the frame. */
async function columnCards(page: Page, columnId: string): Promise<(string | null)[]> {
  return page
    .locator(`[data-part="board-column"][data-column-id="${columnId}"] [data-card-id]`)
    .evaluateAll((els) => els.map((el) => el.getAttribute('data-card-id')));
}

test('a real pointer drag lands the card in the column it is dropped on', async ({ page }) => {
  await openBoard(page);

  // The resting board: c1 is in `backlog` and nowhere else.
  expect(await columnCards(page, 'backlog'), 'c1 starts in backlog').toContain('c1');
  expect(await columnCards(page, 'doing'), 'and is not in doing').not.toContain('c1');

  const card = page.locator('[data-part="card"][data-card-id="c1"]');
  const from = (await card.boundingBox())!;
  const target = (await page.locator('[data-part="board-column"][data-column-id="doing"]').boundingBox())!;
  const x = from.x + from.width / 2;
  const y = from.y + from.height / 2;
  const toX = target.x + target.width / 2;
  const toY = target.y + target.height * 0.8;

  // The pointer really lands on the card: no overlay, no `pointer-events: none` in the way. Without this a
  // mis-aimed drag fails later as "the card did not move", which hides the cause.
  expect(
    await page.evaluate(([px, py]) => document.elementFromPoint(px, py)?.closest('[data-part]')?.getAttribute('data-part'), [x, y]),
    'the pointer starts on the card',
  ).toBe('card');

  await page.mouse.move(x, y);
  await page.mouse.down();
  // Past the lift distance FIRST -- below it the gesture is still a click, and no drag is ever armed.
  await page.mouse.move(x + LIFT_DISTANCE + 1, y, { steps: 4 });
  await page.mouse.move(x + 40, y + 12, { steps: 8 });
  await page.mouse.move(toX, toY, { steps: 16 });
  await page.mouse.up();

  // THE ASSERTION THE BUG FAILS: the card is in the column it was dropped on...
  await expect(
    page.locator('[data-part="board-column"][data-column-id="doing"] [data-card-id="c1"]'),
    'the dropped card is in the target column',
  ).toBeAttached();
  // ...and gone from the one it started in.
  expect(await columnCards(page, 'backlog'), 'and has left the column it came from').not.toContain('c1');
  // The board's own account of the move agrees with the frame. This one passes with the board inert too --
  // the announcement is the emit, not the move -- which is why the column assertion above carries the test.
  await expect(page.locator('[data-part="status"]'), 'the live region reports the move').toHaveText(/moved to In progress/);
});
