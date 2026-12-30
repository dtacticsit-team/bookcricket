import type { Ball } from "./rules";

/**
 * home     closed book, waiting for the player to begin
 * ready    in play, the book can be opened
 * opening  pages are turning, the result is already decided but not yet scored
 * landed   the ball has been scored, a very short lock before `ready`
 * out      the page ended in 0
 * result   the report card
 */
export type Phase = "home" | "ready" | "opening" | "landed" | "out" | "result";

export interface GameState {
  phase: Phase;
  /** Goes up on every new game, so late timers from an old one can be ignored. */
  gameNo: number;
  score: number;
  /** Every ball that has been scored, including the one that got you out. */
  balls: Ball[];
  /** The ball in flight. */
  pending: Ball | null;
  best: number;
  isNewBest: boolean;
}

export type GameAction =
  | { type: "start" }
  | { type: "open"; ball: Ball }
  | { type: "land"; id: number }
  | { type: "settle"; id: number }
  | { type: "result" }
  | { type: "home" };

export function initialState(best: number): GameState {
  return { phase: "home", gameNo: 0, score: 0, balls: [], pending: null, best, isNewBest: false };
}

/**
 * Pure state machine. Anything that arrives in the wrong phase, or for a ball
 * that is no longer in flight, returns the same state untouched. That is what
 * makes double taps, stale timers and held-down keys harmless.
 */
export function reduce(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "start":
      return { ...initialState(state.best), phase: "ready", gameNo: state.gameNo + 1 };

    case "open":
      if (state.phase !== "ready") return state;
      return { ...state, phase: "opening", pending: action.ball };

    case "land": {
      const ball = state.pending;
      if (state.phase !== "opening" || !ball || ball.id !== action.id) return state;

      const balls = [...state.balls, ball];
      if (ball.out) {
        const isNewBest = state.score > state.best;
        return {
          ...state,
          phase: "out",
          pending: null,
          balls,
          isNewBest,
          best: Math.max(state.best, state.score),
        };
      }
      return { ...state, phase: "landed", pending: null, balls, score: state.score + ball.runs };
    }

    case "settle":
      if (state.phase !== "landed" || state.balls.at(-1)?.id !== action.id) return state;
      return { ...state, phase: "ready" };

    case "result":
      return state.phase === "out" ? { ...state, phase: "result" } : state;

    case "home":
      return { ...initialState(state.best), gameNo: state.gameNo + 1 };
  }
}
