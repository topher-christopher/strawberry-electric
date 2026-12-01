/**
 * Letters for the mail icon (top bar) and the sticky note on the TV.
 *
 * To send a new one: add an entry to the END of LETTERS and push. Anyone who has
 * not opened it yet gets a yellow "New message!" note on the TV and a dot on the
 * mail icon; once opened, it lives in the inbox for good. Never change an `id`
 * after it has shipped (read state is stored by id).
 */
export interface Letter {
  id: string;
  /** Calendar day it was written, `YYYY-MM-DD`. */
  date: string;
  /** Typed first, in the big pink handwriting (`\n` starts a new line). */
  title: string;
  /** One string per paragraph. */
  body: string[];
  /** Signed at the bottom. */
  signoff: string;
}

export const LETTERS: Letter[] = [
  {
    id: 'first-day',
    date: '2026-12-01',
    title: 'HAPPY FIRST DAY OF KRISTEE-MAS!\n& Welcome to the Strawberry Electric gaming HQ!',
    body: [
      'This whole app was built and curated just for you. Inside are 9 mini-games designed for mindless tapping. It also includes daily challenges & little easter eggs for you to find along the way. It works solo or we can play any game together because everything is better with you & I am beyond thankful to experience life with you by my side.',
    ],
    signoff: 'Love, Chris',
  },
];

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `2026-12-01` → `December 1st, 2026`. */
export function letterDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const suffix = d % 100 >= 11 && d % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10 > 3 ? 0 : d % 10];
  return `${MONTHS[m - 1]} ${d}${suffix}, ${y}`;
}

/** Newest first. */
export function lettersNewestFirst(): Letter[] {
  return [...LETTERS].reverse();
}
