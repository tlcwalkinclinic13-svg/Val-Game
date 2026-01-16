
export type GameState = 'START' | 'PLAYING' | 'WON' | 'GAMEOVER';

export interface Point {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Platform extends Rect {
  angle: number;
}
