export type Suit = 'S' | 'H' | 'D' | 'C';

export interface Card {
  id: number;
  /** 1 = Ace … 13 = King */
  rank: number;
  suit: Suit;
  faceUp: boolean;
}

export const RANK_LABEL = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
export const SUIT_GLYPH: Record<Suit, string> = { S: '♠', H: '♥', D: '♦', C: '♣' };
export const SUIT_NAME: Record<Suit, string> = { S: 'spades', H: 'hearts', D: 'diamonds', C: 'clubs' };
export const SUITS: Suit[] = ['S', 'H', 'D', 'C'];

export const isRed = (s: Suit) => s === 'H' || s === 'D';

export function standardDeck(idOffset = 0): Card[] {
  const out: Card[] = [];
  let id = idOffset;
  for (const suit of SUITS) for (let rank = 1; rank <= 13; rank++) out.push({ id: id++, rank, suit, faceUp: false });
  return out;
}

export function cardLabel(c: Card): string {
  return `${RANK_LABEL[c.rank]} of ${SUIT_NAME[c.suit]}`;
}
