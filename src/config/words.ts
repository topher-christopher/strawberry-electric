/**
 * Your own words for Wordberry (CH 19). This is the only file to touch.
 *
 * To add a word, copy a line and change it:
 *   { word: 'AMBER', hint: 'A clue only we would get', after: 'Shown once it is solved' },
 *
 *   - word:  exactly five letters
 *   - hint:  pops up by itself when only one guess is left
 *   - after: optional, a little message on the win card
 *   - day:   optional, 'YYYY-MM-DD': makes it the Word of the Day on that date
 *
 * Words with no day are mixed into the everyday ones. The more you add, the
 * more often one comes up (up to one game in three).
 */
export interface CustomWord {
  word: string;
  hint: string;
  after?: string;
  day?: string;
}

export const CUSTOM_WORDS: CustomWord[] = [
  { word: 'MAGOO', hint: '🐾', after: 'The very first Wordberry. Merry Christmas!', day: '2026-12-25' },
  { word: 'AMBER', hint: 'One of ours. Also the color of a traffic light that can’t decide.' },
];
