/**
 * The video store's stock (v1.8): real movies and shows on the rental tapes in
 * Tape Return and Tape Jam. Each tape belongs to one of six shelves; the shelf
 * decides its label colors (and, in Tape Jam, which return slot it fits), and
 * the deal picks a title from that shelf.
 *
 * Append new titles at the end of a shelf: a saved board stores the title's
 * index in `MOVIES`, so reordering would relabel tapes on boards in progress.
 */
export const SHELVES = ['COMEDY', 'HORROR', 'ROMANCE', 'REALITY TV', 'DRAMA', 'FAMILY'] as const;
export type ShelfName = (typeof SHELVES)[number];

export interface Movie {
  title: string;
  /** What fits on the label (short; two lines when it's long). */
  label: string;
  shelf: number;
}

const shelf = (n: number, list: [title: string, label?: string][]): Movie[] => list.map(([title, label]) => ({ title, label: label ?? title, shelf: n }));

export const MOVIES: Movie[] = [
  ...shelf(0, [
    ['Drake & Josh'],
    ["Bob's Burgers"],
    ['Family Guy'],
    ['New Girl'],
    ['Friends'],
    ['The Office'],
    ['SpongeBob SquarePants · Season 1', 'SpongeBob Season 1'],
    ['SpongeBob SquarePants · Season 2', 'SpongeBob Season 2'],
    ['SpongeBob SquarePants · Season 3', 'SpongeBob Season 3'],
  ]),
  ...shelf(1, [
    ['The Ring Two'],
    ['The Exorcist'],
    ['The Silence of the Lambs', 'Silence of the Lambs'],
    ['Red Dragon'],
    ['Stranger Things'],
    ["Widow's Bay"],
  ]),
  ...shelf(2, [
    ['Twilight'],
    ['The Twilight Saga: New Moon', 'New Moon'],
    ['The Twilight Saga: Eclipse', 'Eclipse'],
    ['Breaking Dawn – Part 1', 'Breaking Dawn Part 1'],
    ['Breaking Dawn – Part 2', 'Breaking Dawn Part 2'],
    ['People We Meet on Vacation'],
    ['When Harry Met Sally...', 'When Harry Met Sally'],
  ]),
  ...shelf(3, [
    ['Love Island UK'],
    ['Love Island USA'],
    ['Love Island: All Stars', 'Love Island All Stars'],
    ['Love Is Blind'],
    ['The Secret Lives of Mormon Wives', 'Secret Lives of Mormon Wives'],
  ]),
  ...shelf(4, [
    ['Gone Girl'],
    ['The Housemaid'],
    ['Breaking Bad'],
    ['Game of Thrones'],
    ['Gilmore Girls'],
    ['Project Hail Mary'],
  ]),
  ...shelf(5, [
    ['Wallace & Gromit: The Wrong Trousers', 'Wallace & Gromit'],
    ['Wallace & Gromit: The Curse of the Were-Rabbit', 'Curse of the Were-Rabbit'],
    ['The SpongeBob SquarePants Movie', 'The SpongeBob Movie'],
    ['The SpongeBob Movie: Sponge Out of Water', 'Sponge Out of Water'],
    ['The SpongeBob Movie: Sponge on the Run', 'Sponge on the Run'],
    ['The SpongeBob Movie: Search for SquarePants', 'Search for SquarePants'],
    ['Zenon: Girl of the 21st Century', 'Zenon'],
    ["A Christmas Carol (Ford's Theatre)", 'A Christmas Carol'],
    ['Hamilton'],
  ]),
];

/** Indexes into `MOVIES` for one shelf. */
export function moviesOn(shelfIndex: number): number[] {
  return MOVIES.flatMap((m, i) => (m.shelf === shelfIndex % SHELVES.length ? [i] : []));
}

/**
 * Pick titles for a board's tapes (one per tape, by shelf), avoiding repeats
 * on the same shelf until that shelf runs out. `pick` is the deal's seeded RNG.
 */
export function dealTitles(shelves: number[], pick: (n: number) => number): number[] {
  const used = new Map<number, number[]>();
  return shelves.map((s) => {
    const all = moviesOn(s);
    const taken = used.get(s) ?? [];
    const left = all.filter((i) => !taken.includes(i));
    const pool = left.length ? left : all;
    const title = pool[pick(pool.length)];
    used.set(s, [...taken, title]);
    return title;
  });
}

/** A label split onto at most two lines, near the middle. */
export function labelLines(label: string, maxOneLine = 14): string[] {
  if (label.length <= maxOneLine || !label.includes(' ')) return [label];
  const words = label.split(' ');
  let best = [label];
  let bestDiff = Infinity;
  for (let i = 1; i < words.length; i++) {
    const a = words.slice(0, i).join(' ');
    const b = words.slice(i).join(' ');
    const diff = Math.abs(a.length - b.length);
    if (diff < bestDiff) {
      best = [a, b];
      bestDiff = diff;
    }
  }
  return best;
}
