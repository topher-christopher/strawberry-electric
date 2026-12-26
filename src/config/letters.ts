import { dayKey } from '@/utils/seededRandom';
import type { ProfileId } from './profiles';

/** Things a letter can have wrapped inside (opened once, kept in the store's `presents`). */
export type PresentId = 'vase';

/**
 * Letters for the mail icon (top bar) and the sticky note on the TV.
 *
 * To send a new one: add an entry to the END of LETTERS and push. Anyone who has
 * not opened it yet gets a yellow "New message!" note on the TV and a dot on the
 * mail icon; once opened, it lives in the inbox for good. Never change an `id`
 * after it has shipped (read state is stored by id). `to: ['lynn']` sends it to one person.
 */
export interface Letter {
  id: string;
  /** Who gets it. Leave it out and everyone does. */
  to?: ProfileId[];
  /** Calendar day it was written, `YYYY-MM-DD`. It arrives that day, so a letter can be pushed early. */
  date: string;
  /** Typed first, in the big pink handwriting (`\n` starts a new line). */
  title: string;
  /** One string per paragraph. */
  body: string[];
  /** Signed at the bottom. */
  signoff: string;
  /** A wrapped present under the letter. The letter stays new until it's opened. */
  present?: PresentId;
}

export const LETTERS: Letter[] = [
  {
    id: 'first-day',
    to: ['kristee'],
    date: '2026-12-01',
    title: 'HAPPY FIRST DAY OF KRISTEE-MAS!\n& Welcome to the Strawberry Electric gaming HQ!',
    body: [
      'This whole app was built and curated just for you. Inside are 9 mini-games designed for mindless tapping. It also includes daily challenges & little easter eggs for you to find along the way. It works solo or we can play any game together because everything is better with you & I am beyond thankful to experience life with you by my side.',
    ],
    signoff: 'Love, Chris',
  },
  {
    id: 'christmas-2026',
    to: ['kristee'],
    date: '2026-12-25',
    title: 'BOM DIA! MERRY CHRISTMAS!',
    body: [
      'Kristee,',
      "It's crazy to sit back and think about this year, it was truly our best yet. The amount of unbelievable memories we made across 8 states and 3 countries still doesn't feel real. Somehow we managed to pack so much adventure into twelve months, and I've loved every second of getting to do it with you.",
      'As amazing as all the trips were, the part that means the most to me is the life we are building in between them. Moving into our place, turning regular things into little traditions, and having someone to share all the quiet, ordinary moments with at the end of a long day.',
      "Someday, when I'm old, I'll look back on these moments and realize it was the happiest time of my life. That's exactly how I feel with you. Whether we're waking up somewhere brand new or buying another bag of gnocchi at Trader Joe's together, you're the reason this whole year felt so effortless and full.",
      "Thank you for making me laugh, supporting me through all my crazy ideas, and for being my home. Here's to another year of passport stamps (lets just stamp our own), cozy nights in, & a million more everyday moments I'll never want to forget.",
      'Merry Christmas, I love you so much.',
    ],
    signoff: '- Chris',
  },
  {
    id: 'welcome-lynn',
    to: ['lynn'],
    date: '2026-12-25',
    title: 'Merry Christmas!',
    body: ['Your very own personal gaming app as a thank you for everything you do and for simply being the best mom I could ever ask for. & we can play together!'],
    signoff: 'Love lots, -CTH',
  },
  {
    id: 'welcome-paula',
    to: ['paula'],
    date: '2026-12-25',
    title: 'Welcome to your very own Mahjong studio!',
    body: [],
    signoff: '- Chris',
  },
  {
    id: 'v1-11-chris',
    to: ['chris'],
    date: '2026-12-25',
    title: 'Version 1.11: now with profiles!',
    body: [
      'Kristee, Chris, Lynn and Paula each have their own profile as of today, December 25th, 2026. Names and icons show on the Daily receipt.',
      'You are the master admin: every decoration made for anyone is yours to earn too. New this time: Tesla (you, Kristee, Paula), and golden retrievers, Mississippi, Ole Miss and blue crab (Lynn and you).',
      'Also new: a mahjong menu with suggested hands, a word game of your own, a proper traffic jam in Next Train, one-color Tall Orders in Cafe Fizz, a swapping Pop Them! 2, a clearer Ten Crush, and an easier Christmas pack.',
      'To add your own words, open src/config/words.ts. To write someone a letter, open src/config/letters.ts.',
    ],
    signoff: '- Claude',
  },
  {
    id: 'vase-present-2026',
    date: '2026-12-26',
    title: 'PSST... You got one more present!',
    body: ['It was hiding behind the TV. Go ahead, open it!'],
    signoff: 'Love, Chris',
    present: 'vase',
  },
];

/** The letters this person has got by `today` (nobody signed in yet = none). */
export function lettersFor(who: ProfileId | null, today = dayKey()): Letter[] {
  return who ? LETTERS.filter((l) => (!l.to || l.to.includes(who)) && l.date <= today) : [];
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

/** `2026-12-01` → `December 1st, 2026`. */
export function letterDate(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  const suffix = d % 100 >= 11 && d % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][d % 10 > 3 ? 0 : d % 10];
  return `${MONTHS[m - 1]} ${d}${suffix}, ${y}`;
}

/** Not read yet, or read with the present inside still wrapped. */
export const isNewLetter = (l: Letter, read: string[], presents: PresentId[]): boolean => !read.includes(l.id) || Boolean(l.present && !presents.includes(l.present));

/** Newest first. */
export function lettersNewestFirst(who: ProfileId | null): Letter[] {
  return lettersFor(who).reverse();
}
