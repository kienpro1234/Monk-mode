export type TarotArcana = 'MAJOR' | 'MINOR';

export type TarotSuit = 'MAJOR' | 'WANDS' | 'CUPS' | 'SWORDS' | 'PENTACLES';

export type TarotElement = 'FIRE' | 'WATER' | 'AIR' | 'EARTH';

export type TarotYesNo = 'YES' | 'NO' | 'MAYBE';

export interface TarotCardData {
  id: string;
  number: number; // 0..21 for Major, 1..14 for Minor (11=Page, 12=Knight, 13=Queen, 14=King)
  roman: string; // "0", "I".."XXI", "A", "2".."10", "P", "Kn", "Q", "K"
  nameEn: string;
  nameVi: string;
  arcana: TarotArcana;
  suit: TarotSuit;
  element: TarotElement;
  astrology: string;
  keywordsUp: string[];
  keywordsRev: string[];
  upright: string;
  reversed: string;
  love: string;
  career: string;
  finance: string;
  advice: string;
  affirmation: string;
  yesNoUp: TarotYesNo;
  yesNoRev: TarotYesNo;
}
