/** Digits as single pencil strokes, so each new run can be written in. */
const STROKES: Record<number, string[]> = {
  0: ["M13 6 C7 7 5 15 6 21 C7 28 11 31 15 30 C21 28 22 19 20.500 13 C19 8 16.500 5 12.500 6.500"],
  1: ["M9.500 11 L15 6 L13.200 30"],
  2: ["M7 12 C8 5 19 4.500 18.500 12 C18 18.500 9.500 23 6 29 C11 27.200 15 28.200 21 28.800"],
  3: [
    "M7.500 8.500 C11 4.500 19.500 6 18 12 C17.200 15.500 13.500 17 11 17.300 C16 16.800 20.300 19.500 19 24.800 C17.600 30.600 9.500 31.500 6 27",
  ],
  4: [
    "M14.500 5.500 C11.500 11.500 9 16 5.500 21 C11 20.200 16 20.200 21.500 20.600",
    "M16.800 14 C16.600 19.500 16.200 25 15.600 31",
  ],
  5: [
    "M19 6.800 C15 7.300 12 7.300 9.300 6.800 C8.800 10.500 8.200 13.300 7.700 16.200 C12.500 13.600 19 14.800 19 21.500 C19 28.500 11.500 31.500 6 27.500",
  ],
  6: [
    "M17 5.500 C11 9.500 7 16 7 22.500 C7 28.500 11 31 14 30.400 C18.600 29.600 20.200 25.300 19 22 C17.700 18.200 11.500 17.700 7.600 23",
  ],
  7: ["M6 8 C11 8.800 16 8.300 20.300 7 C16.500 14 13.200 22 11.500 31"],
  8: [
    "M18.500 11 C16.800 5.300 8.400 5.800 8.400 11.300 C8.400 16.800 19.500 18.600 19.500 25 C19.500 31.600 7.800 32.400 7.300 25 C7 19 18.200 17.500 18.500 11",
  ],
  9: [
    "M18.800 11.500 C17.200 5.500 9 5.500 7.900 11.500 C7 17 13.500 19.800 18.800 13.200 C18.800 19.300 17 25.500 13.200 31.500",
  ],
};

interface RunMarkProps {
  runs: number;
  /** Animates the pencil when true. */
  fresh: boolean;
}

/** One entry in the notebook. Fours and sixes are ringed, as a scorer would. */
export function RunMark({ runs, fresh }: RunMarkProps) {
  const out = runs === 0;
  const ringed = runs === 4 || runs === 6;
  return (
    <svg
      viewBox="0 0 27 38"
      className="run-mark"
      data-fresh={fresh}
      style={out ? { color: "var(--color-red-ink)" } : undefined}
      aria-hidden="true"
    >
      {STROKES[runs].map((d) => (
        <path key={d} d={d} pathLength={1} className="drawn" />
      ))}
      {ringed && (
        <path
          d="M6 4 C-3 11 -3 28 8 34 C19 38 30 30 29 17 C28 5 16 -2 4 5"
          pathLength={1}
          className="drawn drawn-late"
          stroke="var(--color-ball)"
          strokeWidth="1.7"
        />
      )}
      {out && (
        <path
          d="M1 34 C9 25 17 14 26 3"
          pathLength={1}
          className="drawn drawn-late"
          stroke="var(--color-red-ink)"
          strokeWidth="2.6"
        />
      )}
    </svg>
  );
}
