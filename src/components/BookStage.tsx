import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type RefObject,
} from "react";
import emblemUrl from "@/assets/emblem.webp";
import engravingsUrl from "@/assets/engravings.webp";
import type { CoverLabel } from "@/book/coverArt";
import { createBook, type MountedBook } from "@/book/createBook";
import type { Landing, Metrics } from "@/book/types";
import type { Ball } from "@/game/rules";
import type { Game } from "@/game/useGame";
import { formatDate, useT } from "@/i18n";
import { loadImage } from "@/lib/canvas";
import { cn } from "@/utils/cn";
import { OutStamp } from "./OutStamp";
import { throwPaper } from "./PaperStorm";

interface BookStageProps {
  game: Game;
  label: CoverLabel;
  calm: boolean;
  deskRef: RefObject<HTMLImageElement | null>;
  onTap: () => void;
}

interface StageSize extends Metrics {
  width: number;
  height: number;
}

interface LensPlace {
  x: number;
  y: number;
  size: number;
  below: boolean;
}

/** Below the book when there is room, so both pages stay clear. Otherwise over the right-hand page. */
function placeLens(landing: Landing, stage: StageSize): LensPlace {
  // The glass and its handle are about 1.24 times as tall as the glass is wide.
  const room = stage.height / 2 - landing.bottom;
  const size = Math.min(room / 1.24, landing.unit * 0.95, stage.width * 0.44, 180);
  if (size >= 92) {
    const x = Math.min(landing.unit * 0.52, stage.width / 2 - size * 0.56);
    return { x, y: landing.bottom + size / 2 + 4, size, below: true };
  }
  return { x: landing.centre.x, y: landing.centre.y, size: landing.unit * 0.68, below: false };
}

const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value));

/** Fonts are drawn onto the pages, so they have to be in memory first. */
function fontsReady(): Promise<unknown> {
  if (!document.fonts?.load) return Promise.resolve();
  const wanted = [
    "400 20px Eczar",
    "800 40px Eczar",
    "400 20px Kalam",
    "700 20px 'Anek Latin'",
    "400 20px 'Tamil UI'",
    "700 20px 'Tamil UI'",
    "800 40px 'Tamil Display'",
  ];
  return Promise.race([
    Promise.all(wanted.map((font) => document.fonts.load(font))),
    new Promise((resolve) => window.setTimeout(resolve, 2500)),
  ]);
}

export function BookStage({ game, label, calm, deskRef, onTap }: BookStageProps) {
  const { state, moment, timing } = game;
  const t = useT();
  const zone = state.phase === "home" ? "home" : "play";
  const untouched = state.balls.length === 0 && !state.pending;

  const stage = useRef<HTMLDivElement>(null);
  const mover = useRef<HTMLDivElement>(null);
  const mounted = useRef<MountedBook | null>(null);
  const artLoaded = useRef(false);
  const [size, setSize] = useState<StageSize | null>(null);
  const [ready, setReady] = useState(false);

  /** Fits the book to the stage. Cheap to call when nothing has changed. */
  const measure = useCallback((): StageSize | null => {
    const box = stage.current;
    const made = mounted.current;
    if (!box || !made || !box.clientWidth || !box.clientHeight) return null;

    const width = box.clientWidth;
    const height = box.clientHeight;
    const bleed = Math.round(Math.min(130, Math.max(48, Math.min(width, height) * 0.16)));
    const metrics = made.book.resize(width, height, bleed, box.dataset.zone === "home" ? "home" : "play");
    Object.assign(made.canvas.style, {
      left: `${-bleed}px`,
      top: `${-bleed}px`,
      width: `${width + bleed * 2}px`,
      height: `${height + bleed * 2}px`,
    });

    // Tell the book where the sunny part of the desk photograph is.
    const photo = deskRef.current;
    if (photo?.complete && photo.naturalWidth) {
      const desk = photo.getBoundingClientRect();
      const here = box.getBoundingClientRect();
      const span = Math.max(desk.width, desk.height);
      made.book.setLight(photo, {
        x: desk.left + (desk.width - span) * 0.14 - here.left + bleed,
        y: desk.top - (here.top + window.scrollY) + bleed,
        size: span,
      });
    }

    const next = { ...metrics, width, height };
    setSize((old) =>
      old &&
      old.width === width &&
      old.height === height &&
      old.openPage === next.openPage &&
      old.closedPage === next.closedPage
        ? old
        : next,
    );
    return next;
  }, [deskRef]);

  // Set up once.
  useEffect(() => {
    const host = mover.current;
    const box = stage.current;
    if (!host || !box) return;
    const made = createBook(host);
    mounted.current = made;
    artLoaded.current = false;
    let gone = false;

    const watcher = new ResizeObserver(() => {
      if (artLoaded.current) measure();
    });
    watcher.observe(box);

    const finish = () => {
      if (gone) return;
      artLoaded.current = true;
      measure();
      setReady(true);
    };
    void Promise.all([
      loadImage(emblemUrl),
      loadImage(engravingsUrl),
      fontsReady(),
      deskRef.current?.decode().catch(() => undefined),
    ])
      .then(([emblem, engravings]) => {
        if (!gone) made.book.setArt(emblem, engravings);
        finish();
      })
      // Without artwork the book is plainer, but every rule still works.
      .catch(finish);

    return () => {
      gone = true;
      watcher.disconnect();
      made.book.destroy();
      made.canvas.remove();
      mounted.current = null;
      setReady(false);
    };
  }, [measure, deskRef]);

  useEffect(() => {
    if (mounted.current) mounted.current.canvas.style.opacity = ready ? "1" : "0";
  }, [ready]);

  useEffect(() => {
    mounted.current?.book.setLabel(label);
  }, [label, ready]);

  // Print the next page ahead of time, once the last one has had its moment.
  const { upcoming } = game;
  useEffect(() => {
    if (!upcoming || !ready) return;
    const id = window.setTimeout(() => mounted.current?.book.prepare(upcoming), 650);
    return () => window.clearTimeout(id);
  }, [upcoming, ready]);

  // Open for the ball in flight.
  useLayoutEffect(() => {
    if (!state.pending) return;
    if (calm) mounted.current?.book.show(state.pending);
    else mounted.current?.book.open(state.pending, timing.shut, timing.open);
  }, [state.pending, calm, timing]);

  // Close for a new game.
  useLayoutEffect(() => {
    mounted.current?.book.close(calm ? 0 : 480);
  }, [state.gameNo, calm]);

  useEffect(() => {
    mounted.current?.book.setIdle(untouched && !calm);
  }, [untouched, calm, ready]);

  // The same book travels from the home screen to the playing position.
  const lastSeen = useRef<{ x: number; y: number; page: number } | null>(null);
  const lastZone = useRef(zone);
  useEffect(() => {
    const remember = () => {
      const box = stage.current?.getBoundingClientRect();
      if (box && size) {
        lastSeen.current = { x: box.left + box.width / 2, y: box.top + box.height / 2, page: size.closedPage };
      }
    };
    remember();
    const events = ["pointerdown", "keydown", "click"] as const;
    events.forEach((name) => window.addEventListener(name, remember, true));
    return () => events.forEach((name) => window.removeEventListener(name, remember, true));
  }, [size]);

  useLayoutEffect(() => {
    if (lastZone.current === zone) return;
    lastZone.current = zone;
    const before = lastSeen.current;
    const after = measure();
    const box = stage.current?.getBoundingClientRect();
    if (!before || !after || !box || calm) return;
    const dx = before.x - (box.left + box.width / 2);
    const dy = before.y - (box.top + box.height / 2);
    mover.current?.animate(
      [
        { transform: `translate(${dx}px, ${dy}px) scale(${before.page / after.closedPage})` },
        { transform: "none" },
      ],
      { duration: 620, easing: "cubic-bezier(0.3, 0.75, 0.25, 1)" },
    );
  }, [zone, calm, measure]);

  const ball = state.pending ? null : (state.balls.at(-1) ?? null);
  const landing = useMemo(
    () => (ball && size ? (mounted.current?.book.landing(ball) ?? null) : null),
    [ball, size],
  );
  const lens = useMemo(() => (landing && size ? placeLens(landing, size) : null), [landing, size]);

  // Paper in the air for the good ones.
  useEffect(() => {
    if (!moment || calm) return;
    const id = window.setTimeout(() => {
      const box = stage.current?.getBoundingClientRect();
      const last = state.balls.at(-1);
      const place = last ? mounted.current?.book.landing(last) : null;
      if (!box || !place) return;
      if (moment.banner) {
        const y = box.top + box.height * 0.72;
        throwPaper({ x: box.left + 12, y, count: 60, power: 1050, aim: -1.15, spread: 0.45, gold: true });
        throwPaper({ x: box.right - 12, y, count: 60, power: 1050, aim: -Math.PI + 1.15, spread: 0.45, gold: true });
      } else if (moment.shout) {
        throwPaper({
          x: box.left + box.width / 2 + place.centre.x,
          y: box.top + box.height / 2 + place.centre.y,
          count: { 4: 16, 6: 34, 8: 54 }[moment.runs] ?? 16,
          power: 520 + moment.runs * 42,
          gold: moment.runs === 8,
        });
      }
    }, 210);
    return () => window.clearTimeout(id);
    // Only a new moment should throw paper, not a resize.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moment]);

  const stampWidth = landing && size ? Math.min(landing.unit * 1.36, size.width * 0.92) : 0;

  return (
    <div
      ref={stage}
      data-zone={zone}
      className={cn(
        "area-book relative min-h-0 min-w-0",
        (state.phase === "ready" || state.phase === "home") && "cursor-pointer",
      )}
      onClick={onTap}
      onPointerEnter={(event) => event.pointerType === "mouse" && mounted.current?.book.setPeek(true)}
      onPointerLeave={() => mounted.current?.book.setPeek(false)}
      role="presentation"
    >
      <div ref={mover} className="pointer-events-none absolute inset-0" />

      <div className="pointer-events-none absolute left-1/2 top-1/2" aria-hidden="true">
        {ball && landing && lens && (
          <Reveal
            key={ball.id}
            ball={ball}
            landing={landing}
            lens={lens}
            shout={moment?.ballId === ball.id && !moment.banner && moment.shout ? t(moment.shout) : null}
            stampAt={timing.outFreeze}
          />
        )}
        {ball?.out && landing && size && (
          <OutStamp
            page={ball.rightPage}
            width={stampWidth}
            x={clamp(landing.centre.x, (size.width - stampWidth) / 2)}
            y={landing.centre.y}
            delay={timing.outFreeze - 200}
            word={t("out.stamp")}
            caption={t("out.page", { n: ball.rightPage, date: formatDate() })}
          />
        )}
      </div>

      {ball && !ball.out && landing && lens && !calm && (
        <RunFlight key={ball.id} ball={ball} unit={landing.unit} lens={lens} stage={stage} />
      )}

      <Banner moment={moment} />
    </div>
  );
}

interface RevealProps {
  ball: Ball;
  landing: Landing;
  lens: LensPlace;
  shout: string | null;
  /** When the OUT stamp lands, in milliseconds. */
  stampAt: number;
}

/** A magnifying glass reads the number on the right-hand page and marks its last digit. */
function Reveal({ ball, landing, lens, shout, stampAt }: RevealProps) {
  const t = useT();
  const { unit, centre, folio, top } = landing;
  const digits = String(ball.rightPage);
  const ring = unit * (0.15 + digits.length * 0.062);
  const style = {
    "--mark": ball.out ? "var(--color-red-ink)" : "#1f6146",
    "--stamp-at": `${stampAt}ms`,
  } as CSSProperties;

  return (
    <div className="reveal" data-out={ball.out} style={style}>
      <svg
        className="reveal-ring"
        viewBox="0 0 100 74"
        style={{ left: folio.x, top: folio.y, width: ring, height: ring * 0.74, strokeWidth: 5.5 }}
      >
        <path pathLength={1} d="M24 11 C-2 24 -2 56 32 68 C66 78 104 62 98 34 C92 6 48 -4 14 16" />
      </svg>
      <div
        className="lens"
        data-side="right"
        data-place={lens.below ? "below" : "over"}
        style={
          {
            left: lens.x,
            top: lens.y,
            width: lens.size,
            height: lens.size,
            fontSize: lens.size * (digits.length > 2 ? 0.37 : 0.44),
            "--from-x": `${folio.x - lens.x}px`,
            "--from-y": `${folio.y - lens.y}px`,
          } as CSSProperties
        }
      >
        <span className="lens-handle" />
        <span className="lens-rim">
          <span className="lens-glass">
            <span className="lens-label" style={{ fontSize: Math.max(10, lens.size * 0.096) }}>
              {t("page.right")}
            </span>
            <span className="lens-number">
              {digits.slice(0, -1)}
              <span className="lens-digit">{digits.slice(-1)}</span>
            </span>
          </span>
        </span>
      </div>
      {shout && (
        <span
          className="shout"
          style={{
            left: lens.below ? centre.x : lens.x,
            top: lens.below ? top - unit * 0.1 : lens.y - lens.size * 0.68,
            fontSize: Math.max(30, unit * 0.18),
          }}
        >
          {shout}
        </span>
      )}
    </div>
  );
}

interface RunFlightProps {
  ball: Ball;
  unit: number;
  lens: LensPlace;
  stage: RefObject<HTMLDivElement | null>;
}

/** "+6" leaves the glass and lands on the scoreboard. */
function RunFlight({ ball, unit, lens, stage }: RunFlightProps) {
  const ref = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    const box = stage.current?.getBoundingClientRect();
    const goal = document.querySelector("[data-score-anchor]")?.getBoundingClientRect();
    if (!el || !box || !goal) return;
    const ax = box.left + box.width / 2 + lens.x + lens.size * 0.42;
    const ay = box.top + box.height / 2 + lens.y;
    const bx = goal.left + goal.width / 2;
    const by = goal.top + goal.height / 2;
    const rise = lens.size * 0.45;
    const at = (x: number, y: number, scale: number) => `translate(${x}px, ${y}px) translate(-50%, -50%) scale(${scale})`;
    const flight = el.animate(
      [
        { transform: at(ax, ay, 0.3), opacity: 0, easing: "cubic-bezier(0.2, 1.4, 0.4, 1)" },
        { transform: at(ax, ay - rise, 1.12), opacity: 1, offset: 0.4 },
        { transform: at(ax, ay - rise * 1.1, 1), opacity: 1, offset: 0.56, easing: "cubic-bezier(0.55, 0, 0.85, 0.5)" },
        { transform: at(bx, by, 0.45), opacity: 0.9, offset: 0.97 },
        { transform: at(bx, by, 0.4), opacity: 0 },
      ],
      { duration: 720, delay: 190, fill: "both" },
    );
    return () => flight.cancel();
  }, [lens, stage]);

  return (
    <span
      ref={ref}
      className="plus-run left-0 top-0 opacity-0"
      style={{ fontSize: Math.max(44, unit * 0.22) }}
      aria-hidden="true"
    >
      +{ball.runs}
    </span>
  );
}

/** Cloth banner for milestones. Outlives the ball that caused it. */
function Banner({ moment }: { moment: Game["moment"] }) {
  const t = useT();
  const [shown, setShown] = useState<{ id: number; title: string; line: string } | null>(null);

  useEffect(() => {
    if (!moment) setShown(null);
    else if (moment.banner)
      setShown({
        id: moment.ballId,
        title: t(moment.banner.titleKey, moment.banner.vars),
        line: t(moment.banner.lineKey, moment.banner.vars),
      });
  }, [moment]);

  if (!shown) return null;
  return (
    <div
      key={shown.id}
      className="banner top-0 w-[min(calc(100%-32px),35rem)] px-4 pb-2 pt-3 min-[900px]:top-4 min-[900px]:px-5 min-[900px]:pb-2.5 min-[900px]:pt-3.5"
      onAnimationEnd={() => setShown(null)}
    >
      <p className="font-display text-2xl font-extrabold leading-none min-[900px]:text-[2.5rem]">{shown.title}</p>
      <p className="mt-1 text-sm font-medium text-[#eadfc0] min-[900px]:text-[0.9375rem]">{shown.line}</p>
    </div>
  );
}
