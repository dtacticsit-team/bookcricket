import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { track } from "@/lib/analytics";
import { haptics } from "@/lib/haptics";
import { sound } from "@/lib/sound";
import type { Vars } from "@/i18n";
import { challengerName, verdictFor, type Challenge } from "./challenge";
import { milestone, SHOUTS, STAR_EVERY, TIMING, TIMING_REDUCED, type Timing } from "./config";
import { type GameAction, type GameState, initialState, reduce } from "./reducer";
import { achievementFor, openAtRandom, starsFor, type Ball, type Opening } from "./rules";
import { loadSaved, save } from "./storage";

/** Something worth celebrating, produced by the ball that has just landed. */
export interface Moment {
  ballId: number;
  runs: number;
  /** Translation key of a short shout beside the runs, such as "shout.six". */
  shout: string | null;
  /** A cloth banner across the book. Keys are translated where they are shown. */
  banner: { titleKey: string; lineKey: string; vars: Vars } | null;
}

export interface Game {
  state: GameState;
  /** The spread the next tap will open at, so it can be printed in advance. */
  upcoming: Opening | null;
  moment: Moment | null;
  timing: Timing;
  start: () => void;
  openBook: () => void;
  showResult: () => void;
  goHome: () => void;
}

/** What crossing from one score to the next means to this player. */
function readMoment(ball: Ball, before: number, after: number, best: number, challenge: Challenge | null): Moment {
  let banner: Moment["banner"] = null;
  const stars = starsFor(after);

  if (challenge && before <= challenge.score && after > challenge.score) {
    banner = {
      titleKey: "banner.target",
      lineKey: "banner.targetLine",
      vars: { name: challengerName(challenge), score: challenge.score },
    };
  } else if (stars > starsFor(before)) {
    const found = milestone(stars * STAR_EVERY);
    banner = { titleKey: found.key, lineKey: "milestone.star", vars: found.vars };
  } else if (best > 0 && before <= best && after > best) {
    banner = { titleKey: "banner.best", lineKey: "banner.bestLine", vars: { n: best } };
  }
  return { ballId: ball.id, runs: ball.runs, shout: SHOUTS[ball.runs] ?? null, banner };
}

export function useGame(challenge: Challenge | null, calm: boolean): Game {
  const [state, setState] = useState<GameState>(() => initialState(loadSaved().best));
  const [moment, setMoment] = useState<Moment | null>(null);
  const timing = calm ? TIMING_REDUCED : TIMING;

  // The live state is kept in a ref as well, so that a second tap arriving
  // before React has re-rendered is still judged against the newest state.
  const live = useRef(state);
  const timers = useRef(new Set<number>());
  const lastBallId = useRef(0);
  const startedAt = useRef(0);

  // Each spread is picked at random as soon as the book can be opened again,
  // which gives the renderer time to print it before the tap.
  const queued = useRef<Ball | null>(null);
  const [upcoming, setUpcoming] = useState<Opening | null>(null);
  const queueBall = useCallback(() => {
    queued.current = openAtRandom(++lastBallId.current);
    setUpcoming(queued.current);
  }, []);

  const apply = useCallback((action: GameAction): GameState => {
    const next = reduce(live.current, action);
    if (next !== live.current) {
      live.current = next;
      setState(next);
    }
    return next;
  }, []);

  const later = useCallback((delay: number, run: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      run();
    }, delay);
    timers.current.add(id);
  }, []);

  const clearTimers = useCallback(() => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current.clear();
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const land = useCallback(
    (ball: Ball) => {
      const before = live.current;
      const next = apply({ type: "land", id: ball.id });
      if (next === before) return;

      sound.settle();

      if (ball.out) {
        const saved = loadSaved();
        save({ best: Math.max(saved.best, next.best), games: saved.games + 1 });
        track("game_over", {
          score: next.score,
          balls: next.balls.length,
          fours: next.balls.filter((b) => b.runs === 4).length,
          sixes: next.balls.filter((b) => b.runs === 6).length,
          title: achievementFor(next.score).id,
          best: next.best,
          new_best: next.isNewBest,
          game_ms: Date.now() - startedAt.current,
          is_challenge: Boolean(challenge),
        });
        if (challenge) {
          track("challenge_result", {
            target: challenge.score,
            score: next.score,
            verdict: verdictFor(next.score, challenge),
          });
        }
        later(timing.outFreeze, () => {
          sound.out();
          haptics.out();
        });
        later(timing.outToResult, () => apply({ type: "result" }));
        return;
      }

      const found = readMoment(ball, before.score, next.score, before.best, challenge);
      setMoment(found);
      if (found.banner) {
        sound.boundary(ball.runs);
        sound.milestone();
        haptics.milestone();
      } else if (found.shout) {
        sound.boundary(ball.runs);
        haptics.boundary(ball.runs);
      } else {
        sound.run(ball.runs);
        haptics.run(ball.runs);
      }
      later(timing.settle, () => {
        apply({ type: "settle", id: ball.id });
        queueBall();
      });
    },
    [apply, challenge, later, queueBall, timing],
  );

  const start = useCallback(() => {
    const replay = live.current.phase !== "home";
    startedAt.current = Date.now();
    clearTimers();
    setMoment(null);
    apply({ type: "start" });
    queueBall();
    sound.tap();
    haptics.tap();
    track("game_start", {
      is_replay: replay,
      is_challenge: Boolean(challenge),
      target: challenge?.score ?? null,
      games_played: loadSaved().games,
    });
  }, [apply, challenge, clearTimers, queueBall]);

  const openBook = useCallback(() => {
    const before = live.current;
    if (before.phase !== "ready") return;

    const first = before.balls.length === 0;
    const ball = queued.current ?? openAtRandom(++lastBallId.current);
    queued.current = null;
    apply({ type: "open", ball });
    haptics.tap();

    const shut = first ? 0 : timing.shut;
    if (!first) sound.shut(shut / 1000 - 0.02);
    // Leaves leave the right-hand side at the same moments the renderer lifts them.
    sound.riffle(Array.from({ length: calm ? 2 : 7 }, (_, i) => (shut + timing.open * (0.17 + i * 0.075)) / 1000));

    later(shut + timing.open, () => land(ball));
  }, [apply, calm, land, later, timing]);

  const showResult = useCallback(() => {
    apply({ type: "result" });
  }, [apply]);

  const goHome = useCallback(() => {
    const { phase, score, balls } = live.current;
    if ((phase === "ready" || phase === "opening" || phase === "landed") && balls.length > 0) {
      track("game_abandoned", { score, balls: balls.length });
    }
    clearTimers();
    setMoment(null);
    apply({ type: "home" });
    sound.tap();
  }, [apply, clearTimers]);

  return useMemo(
    () => ({ state, upcoming, moment, timing, start, openBook, showResult, goHome }),
    [state, upcoming, moment, timing, start, openBook, showResult, goHome],
  );
}
