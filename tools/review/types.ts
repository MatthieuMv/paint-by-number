/** What the server and the page say to each other. */

export const VERDICTS = ["validated", "redo", "remove"] as const;
export type Verdict = (typeof VERDICTS)[number];

export interface Answer {
  /** Null while there is only a comment, or after the answer was taken back. */
  verdict: Verdict | null;
  comment: string;
  /** Always later than the answer it replaces, whatever the clocks of the devices say. */
  at: string;
}

/** One change of one answer. Its identifier lets a device send it twice without harm. */
export interface Change extends Answer {
  change: string;
  painting: string;
}

export type Answers = Record<string, Answer>;

/** One painting in `paintings.json`. Empty texts and lists show as "not filled in yet". */
export interface ReviewEntry {
  identifier: string;
  title: string;
  /** Painter and date. */
  painter: string;
  idea: string;
  lookFirst: string;
  listenTo: string;
  doubts: string[];
  notChecked: string[];
  rights: string;
  scores: { idea: number; beauty: number; craft: number; difference: number } | null;
  /** Folders of `shots/<identifier>/`. Those without a sheet are not shown. */
  sheets: string[];
}

export interface SetAside {
  title: string;
  reason: string;
}

export interface ReviewFile {
  paintings: ReviewEntry[];
  setAside: SetAside[];
}

export interface Picture {
  /** Same size in pixels as the original, about six times lighter. */
  light: string;
  original: string;
  width: number;
  height: number;
}

export interface NamedPicture {
  name: string;
  picture: Picture;
}

export interface Sound {
  name: string;
  file: string;
  /** The volume of the game. */
  volume: number;
}

export interface ReviewCard extends Omit<ReviewEntry, "sheets"> {
  /** False until its scene is in the catalog of the game. */
  isPlayable: boolean;
  phone?: Picture;
  wide?: Picture;
  story: NamedPicture[];
  sheets: NamedPicture[];
  sounds: Sound[];
}

export interface ReviewData {
  paintings: ReviewCard[];
  setAside: SetAside[];
  answers: Answers;
}
