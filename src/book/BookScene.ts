import { openingAt, type Opening } from "@/game/rules";
import { grain, makeSheet } from "@/lib/canvas";
import { paintCover, type CoverLabel } from "./coverArt";
import { frameStage, landingFor, mixView, type Framing, type View } from "./framing";
import {
  BOARD,
  CAMERA_DIST,
  clamp01,
  COVER_H,
  COVER_W,
  easeIn,
  easeInOut,
  lerp,
  PAGE_H,
  restHeight,
  smooth,
  stackFor,
  TARGET_Z,
  THICKNESS,
  TILT_COS,
  TILT_SIN,
} from "./geometry";
import { dotTexture, link, makeTexture, vertexArray, type Program } from "./glKit";
import { Mesh, normalise, STRIDE, type Profile, type Vec3 } from "./mesh";
import { PagePress } from "./pageArt";
import { BOOK_FRAGMENT, BOOK_VERTEX, SHADOW_FRAGMENT, SHADOW_VERTEX } from "./shaders";
import type { BookView, Landing, LightBox, Metrics, Zone } from "./types";

/**
 * The book as a real object: curved pages with thickness, a hard cover that
 * swings on its spine, and loose leaves that bend as they fly, all seen from
 * where the player is sitting.
 */

const LEAVES = 7;
const LEAF_COLS = 22;
const LEAF_ROWS = 6;
const PAGE_COLS = 44;
const FLUTTER = 6;

const HALF = PAGE_H / 2;
const COVER_HALF = COVER_H / 2;

/** Columns across a resting page, packed towards the spine where it curves most. */
const PAGE_TS = Array.from({ length: PAGE_COLS + 1 }, (_, i) => (i / PAGE_COLS) ** 1.5);

const enum Mode {
  Paper = 0,
  Cover = 1,
  Edges = 2,
  Cloth = 3,
  Satin = 4,
  Stripes = 5,
}

const CLOTH: Vec3 = [0.106, 0.255, 0.196];
const EDGE: Vec3 = [0.93, 0.85, 0.68];
const RIBBON: Vec3 = [0.68, 0.15, 0.12];

/** Light from the window, above and to the upper left. */
const LIGHT = normalise(-0.5, -0.42, 0.76);
/** The same light seen end on, as a few rays, for soft shadows. */
const SUN_RAYS = [-0.2, -0.1, 0, 0.1, 0.2].map((spread) => [-Math.sin(0.58 + spread), Math.cos(0.58 + spread)]);

/** A spread that has been printed and uploaded. */
interface Printed {
  rightPage: number;
  left: WebGLTexture;
  right: WebGLTexture;
}

type Motion =
  | { kind: "opening"; from: number; shut: number; open: number; lift: number; start: View }
  | { kind: "closing"; from: number; length: number; start: View };

interface Pose {
  /** True while the book is shut, or its cover only slightly lifted. */
  shut: boolean;
  /** 0 is closed, PI is flat open on the left. */
  cover: number;
  leaves: number[] | null;
  shown: Printed;
  view: View;
  /** How far the left-hand page has faded back, 0 to 1. It does not count. */
  quiet: number;
}

interface Flight {
  index: number;
  progress: number;
  grid: Float32Array;
  middle: Array<[number, number]>;
}

export class BookScene implements BookView {
  private readonly canvas: HTMLCanvasElement;
  private readonly gl: WebGL2RenderingContext;
  private readonly press = new PagePress();
  private readonly mesh = new Mesh();

  private bookProgram!: Program;
  private shadowProgram!: Program;
  private bookArray!: { array: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private shadowArray!: { array: WebGLVertexArrayObject; buffer: WebGLBuffer };
  private paperDot!: WebGLTexture;
  private greyDot!: WebGLTexture;
  private linen!: WebGLTexture;

  private coverArt: WebGLTexture | null = null;
  private foil: WebGLTexture | null = null;
  private flutter: WebGLTexture[] = [];
  private spread: Printed | null = null;
  private previous: Printed | null = null;
  /** The next spread, printed before it is asked for. */
  private prepared: Printed | null = null;
  private landedAt = 0;

  private framing: Framing | null = null;
  private width = 0;
  private height = 0;
  private scale = 1;
  private pageRes = 0;
  private coverRes = 0;

  private emblem: HTMLImageElement | null = null;
  private label: CoverLabel = { name: "", nameCaption: "Name", subject: "Cricket", subjectCaption: "Subject", scoreCaption: "Best score", score: "" };
  private sunCanvas: HTMLCanvasElement | null = null;
  private sun: WebGLTexture | null = null;
  private sunBox: LightBox = { x: 0, y: 0, size: 1 };

  private isOpen = false;
  private motion: Motion | null = null;
  private frame = 0;
  private lastTick = 0;
  private lost = false;
  private idle = false;
  private idleTimer = 0;
  private breath: { from: number; length: number } | null = null;
  private peek = 0;
  private peekGoal = 0;
  private yaw = 0;
  private yawGoal = 0;
  private queue: Array<() => void> = [];

  constructor(canvas: HTMLCanvasElement) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: true, premultipliedAlpha: true });
    if (!gl) throw new Error("WebGL 2 is not available");
    this.canvas = canvas;
    this.gl = gl;
    this.setup();
    canvas.addEventListener("webglcontextlost", this.onLost);
    canvas.addEventListener("webglcontextrestored", this.onRestored);
  }

  private setup(): void {
    const gl = this.gl;
    this.bookProgram = link(gl, BOOK_VERTEX, BOOK_FRAGMENT);
    this.shadowProgram = link(gl, SHADOW_VERTEX, SHADOW_FRAGMENT);

    this.bookArray = vertexArray(gl, STRIDE, [
      [0, 3, 0],
      [1, 3, 3],
      [2, 2, 6],
      [3, 1, 8],
    ]);
    gl.bufferData(gl.ARRAY_BUFFER, this.mesh.data.byteLength, gl.DYNAMIC_DRAW);

    // The patch of desk the book can cast a shadow on.
    this.shadowArray = vertexArray(gl, 3, [[0, 3, 0]]);
    const z = -BOARD - 0.002;
    const quad = [-2, -1.6, z, -2, 1.9, z, 2, -1.6, z, 2, -1.6, z, -2, 1.9, z, 2, 1.9, z];
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(quad), gl.STATIC_DRAW);
    gl.bindVertexArray(null);

    this.paperDot = dotTexture(gl, 238, 224, 192);
    this.greyDot = dotTexture(gl, 128, 128, 128);
    this.linen = makeTexture(gl, grain("linen"), true);
    if (this.sunCanvas) this.sun = makeTexture(gl, this.sunCanvas);
  }

  // ---------------------------------------------------------------- set-up

  setArt(emblem: HTMLImageElement, engravings: HTMLImageElement): void {
    this.emblem = emblem;
    this.press.setEngravings(engravings);
    this.printCover();
    this.printPages();
    this.invalidate();
  }

  setLabel(label: CoverLabel): void {
    const same =
      label.name === this.label.name &&
      label.score === this.label.score &&
      label.scoreCaption === this.label.scoreCaption;
    if (same) return;
    this.label = label;
    this.printCover();
    this.invalidate();
  }

  resize(stageWidth: number, stageHeight: number, bleed: number, zone: Zone): Metrics {
    const width = stageWidth + bleed * 2;
    const height = stageHeight + bleed * 2;
    const framing = frameStage(stageWidth, stageHeight, zone);
    const device = window.devicePixelRatio || 1;
    // Sharp enough for small print, without filling millions of spare pixels.
    const scale = Math.min(Math.max(device, 1.5), 2, Math.sqrt(3_400_000 / (width * height)));
    const openPage = framing.open.u;
    const pageRes = Math.min(1024, Math.round(openPage * Math.min(Math.max(device, 2), 3)));
    const coverRes = Math.min(1024, Math.round(framing.closed.u * COVER_W * Math.min(Math.max(device, 1.5), 2)));

    if (width !== this.width || height !== this.height || scale !== this.scale) {
      this.width = width;
      this.height = height;
      this.scale = scale;
      this.canvas.width = Math.round(width * scale);
      this.canvas.height = Math.round(height * scale);
    }

    const first = !this.framing;
    this.framing = framing;
    // On the home screen the closed book lies a little askew.
    this.yawGoal = zone === "home" ? (framing.open.u < 250 ? -0.035 : -0.065) : 0;
    if (first) this.yaw = this.yawGoal;

    if (Math.abs(pageRes - this.pageRes) > 24) {
      this.pageRes = pageRes;
      this.printPages();
    }
    if (Math.abs(coverRes - this.coverRes) > 24) {
      this.coverRes = coverRes;
      this.printCover();
    }
    this.draw(performance.now());
    this.invalidate();
    return { closedPage: framing.closed.u, openPage: framing.open.u };
  }

  setLight(desk: HTMLImageElement, box: LightBox): void {
    this.sunBox = box;
    if (!this.sunCanvas) {
      const { canvas, ctx } = makeSheet(60, 60);
      ctx.drawImage(desk, 0, 0, 60, 60);
      const pixels = ctx.getImageData(0, 0, 60, 60);
      const { data } = pixels;
      for (let i = 0; i < data.length; i += 4) {
        const level = (data[i] * 0.3 + data[i + 1] * 0.59 + data[i + 2] * 0.11) / 255;
        // Mid grey leaves the book as it is, brighter warms it, darker shades it.
        const v = Math.min(0.66, Math.max(0.4, 0.5 + (level - 0.3) * 0.34));
        data[i] = 255 * Math.min(1, v * 1.04);
        data[i + 1] = 255 * v;
        data[i + 2] = 255 * (v > 0.5 ? 0.5 + (v - 0.5) * 0.62 : v);
      }
      ctx.putImageData(pixels, 0, 0);
      this.sunCanvas = canvas;
      this.sun = makeTexture(this.gl, canvas);
    }
    this.invalidate();
  }

  destroy(): void {
    cancelAnimationFrame(this.frame);
    window.clearTimeout(this.idleTimer);
    this.frame = 0;
    this.motion = null;
    this.queue = [];
    this.canvas.removeEventListener("webglcontextlost", this.onLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onRestored);
    this.gl.getExtension("WEBGL_lose_context")?.loseContext();
  }

  private readonly onLost = (event: Event): void => {
    event.preventDefault();
    this.lost = true;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  };

  private readonly onRestored = (): void => {
    const shown = this.spread?.rightPage;
    this.lost = false;
    this.spread = this.previous = this.prepared = null;
    this.coverArt = this.foil = this.sun = null;
    this.flutter = [];
    this.setup();
    this.printCover();
    this.printPages(shown);
    this.invalidate();
  };

  // --------------------------------------------------------------- control

  prepare(opening: Opening): void {
    if (this.lost || !this.pageRes || this.prepared?.rightPage === opening.rightPage) return;
    this.queue.push(() => {
      this.discard(this.prepared);
      this.prepared = this.typeset(opening);
    });
    this.invalidate();
  }

  open(opening: Opening, shut: number, open: number): void {
    if (!this.framing || !this.spread || this.lost) return;
    const now = performance.now();
    const pose = this.poseAt(now, this.framing);
    const ready = this.prepared?.rightPage === opening.rightPage ? this.prepared : null;
    if (ready) this.prepared = null;
    const next = ready ?? this.typeset(opening);
    this.discard(this.previous);
    this.previous = null;
    if (this.isOpen) this.previous = this.spread;
    else this.discard(this.spread);

    this.motion = {
      kind: "opening",
      from: now,
      shut: this.previous ? shut : 0,
      open,
      lift: this.isOpen ? 0 : pose.cover,
      start: pose.view,
    };
    this.spread = next;
    this.isOpen = true;
    this.breath = null;
    this.peek = this.peekGoal = 0;
    this.invalidate();
  }

  show(opening: Opening): void {
    if (!this.framing || this.lost) return;
    const next = this.typeset(opening);
    this.landedAt = 0;
    this.discard(this.previous);
    this.discard(this.spread);
    this.previous = null;
    this.spread = next;
    this.motion = null;
    this.isOpen = true;
    this.invalidate();
  }

  close(length: number): void {
    if (!this.isOpen || !this.framing || !this.spread) return;
    const now = performance.now();
    const start = this.poseAt(now, this.framing).view;
    this.discard(this.previous);
    this.previous = null;
    this.isOpen = false;
    this.motion = length > 0 ? { kind: "closing", from: now, length, start } : null;
    this.invalidate();
  }

  setIdle(on: boolean): void {
    if (on === this.idle) return;
    this.idle = on;
    window.clearTimeout(this.idleTimer);
    if (on) this.scheduleBreath(1600);
    else this.breath = null;
  }

  setPeek(on: boolean): void {
    this.peekGoal = on && !this.isOpen ? 1 : 0;
    this.invalidate();
  }

  landing(opening: Opening): Landing | null {
    return this.framing ? landingFor(this.framing.open, opening.rightPage) : null;
  }

  private scheduleBreath(delay: number): void {
    this.idleTimer = window.setTimeout(() => {
      if (!this.idle) return;
      if (!this.isOpen && !document.hidden) {
        this.breath = { from: performance.now(), length: 1900 };
        this.invalidate();
      }
      this.scheduleBreath(5600);
    }, delay);
  }

  // -------------------------------------------------------------- printing

  private discard(spread: Printed | null): void {
    if (!spread) return;
    this.gl.deleteTexture(spread.left);
    this.gl.deleteTexture(spread.right);
  }

  /** Prints the two facing pages of an opening, each on its own side. */
  private typeset({ leftPage, rightPage }: Opening): Printed {
    return {
      rightPage,
      left: makeTexture(this.gl, this.press.print(leftPage, "left", this.pageRes)),
      right: makeTexture(this.gl, this.press.print(rightPage, "right", this.pageRes)),
    };
  }

  private printPages(rightPage = this.spread?.rightPage ?? 2): void {
    if (!this.pageRes || this.lost) return;
    this.flutter.forEach((texture) => this.gl.deleteTexture(texture));
    this.flutter = [];
    // Pages seen only in flight are printed smaller, one per spare frame.
    this.queue = Array.from({ length: FLUTTER }, (_, i) => () => {
      // Even sheets fly as right-hand pages, odd ones show on the left.
      const sheet = this.press.print(42 + i * 24 + (i % 2), i % 2 ? "left" : "right", Math.round(this.pageRes * 0.55));
      this.flutter[i] = makeTexture(this.gl, sheet);
    });
    this.discard(this.spread);
    this.discard(this.previous);
    this.discard(this.prepared);
    this.previous = this.prepared = null;
    this.spread = this.typeset(openingAt(rightPage));
  }

  private printCover(): void {
    if (!this.coverRes || this.lost) return;
    const height = Math.round((this.coverRes * COVER_H) / COVER_W);
    const cover = paintCover(this.coverRes, height, this.emblem, this.label);
    this.gl.deleteTexture(this.coverArt);
    this.gl.deleteTexture(this.foil);
    this.coverArt = makeTexture(this.gl, cover.art);
    this.foil = makeTexture(this.gl, cover.foil);
  }

  // ----------------------------------------------------------------- poses

  private poseAt(now: number, framing: Framing): Pose {
    const spread = this.spread!;
    const motion = this.motion;

    if (motion?.kind === "closing") {
      const p = clamp01((now - motion.from) / motion.length);
      if (p < 1) {
        return {
          shut: false,
          cover: Math.PI * (1 - easeInOut(clamp01(p / 0.82))),
          leaves: null,
          shown: spread,
          view: mixView(motion.start, framing.closed, easeInOut(clamp01((p - 0.08) / 0.92))),
          quiet: 0,
        };
      }
      this.motion = null;
    } else if (motion?.kind === "opening") {
      const t = now - motion.from;
      if (t < motion.shut && this.previous) {
        return {
          shut: false,
          cover: Math.PI * (1 - easeIn(t / motion.shut)),
          leaves: null,
          shown: this.previous,
          view: mixView(motion.start, framing.open, easeInOut(t / motion.shut)),
          quiet: 1,
        };
      }
      const p = clamp01((t - motion.shut) / motion.open);
      if (p < 1) {
        const leaves = Array.from({ length: LEAVES }, (_, i) => {
          const start = 0.14 + i * 0.062;
          return clamp01((p - start) / (i === LEAVES - 1 ? 1 - start : 0.37));
        });
        // Stand back far enough to take in both pages.
        const view = mixView(this.previous ? framing.open : motion.start, framing.open, easeInOut(clamp01(p / 0.5)));
        const cover = lerp(motion.lift, Math.PI, easeInOut(clamp01(p / 0.5)));
        return { shut: false, cover, leaves, shown: spread, view, quiet: 0 };
      }
      this.motion = null;
      this.landedAt = now;
      this.discard(this.previous);
      this.previous = null;
    }

    if (this.isOpen) {
      const quiet = clamp01((now - this.landedAt) / 350);
      return { shut: false, cover: Math.PI, leaves: null, shown: spread, view: framing.open, quiet };
    }

    let lift = this.peek * 0.15;
    if (this.breath) {
      const p = (now - this.breath.from) / this.breath.length;
      if (p >= 1) this.breath = null;
      else lift = Math.max(lift, 0.17 * Math.sin(Math.PI * p) ** 2);
    }
    return { shut: true, cover: lift, leaves: null, shown: spread, view: framing.closed, quiet: 0 };
  }

  // --------------------------------------------------------------- drawing

  private invalidate(): void {
    if (!this.frame && !this.lost) this.frame = requestAnimationFrame(this.tick);
  }

  private readonly tick = (now: number): void => {
    this.frame = 0;
    const step = this.lastTick ? Math.min(64, now - this.lastTick) : 16;
    this.peek = approach(this.peek, this.peekGoal, step, 90);
    this.yaw = approach(this.yaw, this.yawGoal, step, 160);

    this.draw(now);
    if (!this.motion) this.queue.shift()?.();

    const busy =
      Boolean(this.motion || this.breath || this.queue.length) ||
      (this.isOpen && now - this.landedAt < 400) ||
      this.peek !== this.peekGoal ||
      this.yaw !== this.yawGoal;
    this.lastTick = busy ? now : 0;
    if (busy) this.invalidate();
  };

  private camera(program: Program, view: View): void {
    const gl = this.gl;
    const focal = view.u * CAMERA_DIST;
    gl.useProgram(program.handle);
    gl.uniform3f(program.uniform("uTarget"), view.x, view.y, TARGET_Z);
    gl.uniform2f(program.uniform("uTilt"), TILT_SIN, TILT_COS);
    gl.uniform1f(program.uniform("uDist"), CAMERA_DIST);
    gl.uniform2f(program.uniform("uScale"), (2 * focal) / this.width, (2 * focal) / this.height);
    gl.uniform3f(program.uniform("uYaw"), COVER_W / 2, Math.sin(this.yaw), Math.cos(this.yaw));
  }

  private draw(now: number): void {
    const gl = this.gl;
    if (!this.framing || !this.spread || this.lost) return;
    const pose = this.poseAt(now, this.framing);
    const mesh = this.mesh;
    mesh.reset();
    if (pose.shut) this.closedBook(pose.cover, pose.shown);
    else this.openBook(pose);
    this.ribbon(pose.cover);

    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

    // First the shadow on the desk.
    gl.disable(gl.DEPTH_TEST);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.camera(this.shadowProgram, pose.view);
    const left = pose.shut ? -0.04 : Math.min(-0.04, Math.cos(pose.cover) * COVER_W);
    gl.uniform4f(this.shadowProgram.uniform("uBox"), left, COVER_W, -COVER_HALF, COVER_HALF);
    gl.bindVertexArray(this.shadowArray.array);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Then the book on top of it.
    gl.disable(gl.BLEND);
    gl.enable(gl.DEPTH_TEST);
    const program = this.bookProgram;
    this.camera(program, pose.view);
    const glint = this.breath ? -0.2 + 1.9 * smooth(clamp01((now - this.breath.from) / this.breath.length)) : -10;
    gl.uniform3f(program.uniform("uLight"), ...(LIGHT as [number, number, number]));
    gl.uniform4f(program.uniform("uSunBox"), this.sunBox.x, this.sunBox.y, this.sunBox.size, this.height);
    gl.uniform1f(program.uniform("uDpr"), this.canvas.width / this.width);
    gl.uniform1f(program.uniform("uGlint"), glint);
    gl.uniform2f(program.uniform("uCover"), COVER_W, COVER_H);
    ["uFront", "uBack", "uMask", "uSun", "uLinen"].forEach((name, unit) => gl.uniform1i(program.uniform(name), unit));
    this.bind(3, this.sun ?? this.greyDot);
    this.bind(4, this.linen);

    gl.bindVertexArray(this.bookArray.array);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bookArray.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, mesh.data.subarray(0, mesh.length * STRIDE));
    for (const item of mesh.draws) {
      gl.uniform1i(program.uniform("uMode"), item.mode);
      this.bind(0, item.front ?? this.paperDot);
      this.bind(1, item.back ?? this.paperDot);
      this.bind(2, item.mask ?? this.paperDot);
      gl.uniform3f(program.uniform("uColor"), ...((item.color ?? CLOTH) as [number, number, number]));
      gl.uniform1f(program.uniform("uCount"), item.count ?? 1);
      gl.drawArrays(gl.TRIANGLES, item.first, item.size);
    }
    gl.bindVertexArray(null);
  }

  private bind(unit: number, texture: WebGLTexture): void {
    this.gl.activeTexture(this.gl.TEXTURE0 + unit);
    this.gl.bindTexture(this.gl.TEXTURE_2D, texture);
  }

  // ----------------------------------------------------------------- parts

  private closedBook(angle: number, shown: Printed): void {
    const mesh = this.mesh;
    const fan = 0.014;
    this.backBoard();

    mesh.use({ mode: Mode.Edges, color: EDGE, count: 44 });
    mesh.band(
      [
        [0, 0],
        [1 + fan, 0],
      ],
      [
        [0, THICKNESS],
        [1, THICKNESS],
      ],
      HALF,
      0.9,
    );
    this.foreEdge([1, THICKNESS], [1 + fan, 0], [1, 0, 0]);

    if (angle > 0.004) {
      // The first page, seen while the cover is lifted.
      mesh.use({ mode: Mode.Paper, front: shown.right });
      mesh.extrude(
        [
          [0, THICKNESS - 0.002],
          [1, THICKNESS - 0.002],
        ],
        HALF,
        [0, 1],
        [0.75, 0.94],
      );
    }
    this.spine(angle, THICKNESS);
    this.cover(angle, THICKNESS);
  }

  private openBook(pose: Pose): void {
    const { cover: angle, shown } = pose;
    const rightStack = stackFor(shown.rightPage, "right");
    const leftStack = stackFor(shown.rightPage, "left");
    const hinge = hingeHeight(angle);

    const flights = pose.leaves ? this.flights(pose.leaves, rightStack, leftStack) : [];
    const overLeft: number[] = [];
    for (const flight of flights) {
      if (flight.progress < 0.02 || flight.progress > 0.98) continue;
      for (let i = 1; i < flight.middle.length; i++) overLeft.push(...flight.middle[i - 1], ...flight.middle[i]);
    }
    const overRight = [...overLeft];
    if (angle < Math.PI - 0.02) overRight.push(...swing(angle, hinge, 0, 0), ...swing(angle, hinge, COVER_W, 0));

    this.backBoard();
    this.rightPages(shown.right, rightStack, overRight);
    this.leftPages(angle, leftStack, pose.leaves ? (this.flutter[1] ?? shown.left) : shown.left, overLeft, pose.quiet);
    this.cover(angle, hinge);
    for (const flight of flights) this.leaf(flight, shown);
    if (angle < Math.PI / 2) this.spine(angle, hinge);
    if (angle > Math.PI * 0.8) this.headbands();
  }

  private backBoard(): void {
    const mesh = this.mesh;
    mesh.use({ mode: Mode.Cloth, color: CLOTH });
    mesh.quad(
      [0, -COVER_HALF, 0],
      [0, COVER_HALF, 0],
      [COVER_W, -COVER_HALF, 0],
      [COVER_W, COVER_HALF, 0],
      [0, 0, 1],
      1,
      [0, 0, COVER_W, COVER_H],
    );
    mesh.quad(
      [0, COVER_HALF, 0],
      [0, COVER_HALF, -BOARD],
      [COVER_W, COVER_HALF, 0],
      [COVER_W, COVER_HALF, -BOARD],
      [0, 1, 0],
      0.75,
    );
    mesh.quad(
      [COVER_W, -COVER_HALF, 0],
      [COVER_W, -COVER_HALF, -BOARD],
      [COVER_W, COVER_HALF, 0],
      [COVER_W, COVER_HALF, -BOARD],
      [1, 0, 0],
      0.85,
    );
  }

  /** The long outer edge, sloped a little so each gathering shows from above. */
  private foreEdge(top: readonly [number, number], bottom: readonly [number, number], normal: Vec3): void {
    this.mesh.quad(
      [top[0], -HALF, top[1]],
      [bottom[0], -HALF, bottom[1]],
      [top[0], HALF, top[1]],
      [bottom[0], HALF, bottom[1]],
      normal,
      0.96,
      [0, 1, 1, 0],
    );
  }

  private rightPages(texture: WebGLTexture, stack: number, casters: number[]): void {
    const mesh = this.mesh;
    const fan = 0.012 + 0.032 * (stack / THICKNESS);
    const top: Profile = PAGE_TS.map((t) => [t, restHeight(t, stack)] as const);
    const base: Profile = PAGE_TS.map((t) => [t * (1 + fan), 0] as const);

    mesh.use({ mode: Mode.Edges, color: EDGE, count: gatherings(stack) });
    mesh.band(base, top, HALF, 0.9);
    this.foreEdge(top[PAGE_COLS], base[PAGE_COLS], [1, 0, 0]);

    mesh.use({ mode: Mode.Paper, front: texture });
    mesh.extrude(top, HALF, PAGE_TS, shadesFor(top, casters));
  }

  /** The pages the cover carries over with it, lying under the left hand page. */
  private leftPages(angle: number, stack: number, texture: WebGLTexture, casters: number[], quiet: number): void {
    const mesh = this.mesh;
    const hinge = hingeHeight(angle);
    const fan = 0.012 + 0.032 * (stack / THICKNESS);
    const top: Profile = PAGE_TS.map((t) => swing(angle, hinge, t, -restHeight(t, stack)));
    const base: Profile = PAGE_TS.map((t) => swing(angle, hinge, t * (1 + fan), 0));

    mesh.use({ mode: Mode.Edges, color: EDGE, count: gatherings(stack) });
    mesh.band(base, top, HALF, 0.86);
    this.foreEdge(top[PAGE_COLS], base[PAGE_COLS], [Math.cos(angle), 0, Math.sin(angle)]);

    if (angle > Math.PI * 0.45) {
      mesh.use({ mode: Mode.Paper, back: texture });
      const shades = quiet ? top.map(() => 1 - 0.2 * quiet) : shadesFor(top, casters);
      mesh.extrude(top, HALF, PAGE_TS, shades);
    }
  }

  /** The front cover, hinged on the spine. */
  private cover(angle: number, hinge: number): void {
    const mesh = this.mesh;
    const [ax, az] = swing(angle, hinge, 0, BOARD);
    const [bx, bz] = swing(angle, hinge, COVER_W, BOARD);
    const [cx, cz] = swing(angle, hinge, 0, 0);
    const [dx, dz] = swing(angle, hinge, COVER_W, 0);

    mesh.use({ mode: Mode.Cover, front: this.coverArt, mask: this.foil, color: CLOTH });
    mesh.quad(
      [ax, -COVER_HALF, az],
      [ax, COVER_HALF, az],
      [bx, -COVER_HALF, bz],
      [bx, COVER_HALF, bz],
      [-Math.sin(angle), 0, Math.cos(angle)],
    );

    // The thickness of the board.
    mesh.use({ mode: Mode.Cloth, color: CLOTH });
    mesh.quad(
      [dx, -COVER_HALF, dz],
      [dx, COVER_HALF, dz],
      [bx, -COVER_HALF, bz],
      [bx, COVER_HALF, bz],
      [Math.cos(angle), 0, Math.sin(angle)],
      0.9,
    );
    mesh.quad([ax, COVER_HALF, az], [cx, COVER_HALF, cz], [bx, COVER_HALF, bz], [dx, COVER_HALF, dz], [0, 1, 0], 0.8);
  }

  private spine(angle: number, hinge: number): void {
    const bulge = 0.025 * (1 + Math.cos(angle));
    const steps = 8;
    const profile: Profile = Array.from({ length: steps + 1 }, (_, i) => {
      const s = i / steps;
      return [-bulge * Math.sin(Math.PI * s), lerp(-BOARD, hinge + BOARD, s)] as const;
    });
    this.mesh.use({ mode: Mode.Cloth, color: CLOTH });
    this.mesh.extrude(
      profile,
      COVER_HALF,
      profile.map((_, i) => (i / steps) * 0.25),
      profile.map(() => 0.82),
    );
  }

  private headbands(): void {
    this.mesh.use({ mode: Mode.Stripes, color: [0.62, 0.17, 0.13], count: 7 });
    for (const y of [-HALF - 0.013, HALF - 0.002]) {
      this.mesh.quad([-0.03, y, 0.03], [-0.03, y + 0.015, 0.03], [0.03, y, 0.03], [0.03, y + 0.015, 0.03], [0, 0, 1]);
    }
  }

  /** Tucked into the pages at the foot of the spine, trailing onto the desk. */
  private ribbon(angle: number): void {
    const opened = angle / Math.PI;
    const start = lerp(THICKNESS * 0.5, 0.012, opened);
    const floor = -BOARD + 0.004;
    const path: Vec3[] = [
      [0.01, HALF - 0.04, start],
      [0.012, HALF + 0.1, start],
      [0.015, HALF + 0.05, floor],
      [0.09, HALF + 0.16 + 0.05 * opened, floor],
    ];
    const steps = 14;
    const half = 0.019;
    const edges = Array.from({ length: steps + 1 }, (_, i) => {
      const s = i / steps;
      const p = bezier(path, s);
      const a = bezier(path, Math.max(0, s - 0.02));
      const b = bezier(path, Math.min(1, s + 0.02));
      const length = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      const nx = (-(b[1] - a[1]) / length) * half;
      const ny = ((b[0] - a[0]) / length) * half;
      return [
        [p[0] - nx, p[1] - ny, p[2]] as Vec3,
        [p[0] + nx, p[1] + ny, p[2]] as Vec3,
      ] as const;
    });

    const mesh = this.mesh;
    const up: Vec3 = [0, 0, 1];
    mesh.use({ mode: Mode.Satin, color: RIBBON });
    for (let i = 0; i < steps - 1; i++) {
      mesh.quad(edges[i][0], edges[i + 1][0], edges[i][1], edges[i + 1][1], up);
    }
    // A swallow tail at the end.
    const [a, b] = edges[steps - 1];
    const notch = bezier(path, 1 - 0.7 / steps);
    mesh.vertex(a, up, 0, 0, 1);
    mesh.vertex(edges[steps][0], up, 0, 1, 1);
    mesh.vertex(notch, up, 0.5, 1, 1);
    mesh.vertex(a, up, 0, 0, 1);
    mesh.vertex(notch, up, 0.5, 1, 1);
    mesh.vertex(b, up, 1, 0, 1);
    mesh.vertex(b, up, 1, 0, 1);
    mesh.vertex(notch, up, 0.5, 1, 1);
    mesh.vertex(edges[steps][1], up, 1, 1, 1);
  }

  private flights(progress: number[], from: number, to: number): Flight[] {
    const flights: Flight[] = [];
    progress.forEach((p, i) => {
      // Skip leaves that are hidden under an identical neighbour.
      if (p === 0 && i > 0 && progress[i - 1] === 0) return;
      if (p === 1 && progress[i + 1] === 1) return;
      flights.push(this.bend(i, p, from, to));
    });
    return flights;
  }

  /** The shape of one leaf in the air. Its free edge trails, which bends it. */
  private bend(index: number, progress: number, from: number, to: number): Flight {
    const last = index === LEAVES - 1;
    const lag = last ? 0.3 : 0.2 + ((index * 37) % 10) * 0.012;
    const twist = last ? 0.1 : 0.18;
    const order = lerp((LEAVES - index) * 0.0018, (index + 1) * 0.0018, smooth(progress));
    const grid = new Float32Array((LEAF_ROWS + 1) * (LEAF_COLS + 1) * 3);
    const middle: Array<[number, number]> = [];

    for (let row = 0; row <= LEAF_ROWS; row++) {
      const v = row / LEAF_ROWS;
      // A thumb riffles from the bottom corner, so the foot of the page leads.
      const local = clamp01(progress * (1 + twist) - twist * (1 - v));
      const settle = smooth(local);
      let x = 0;
      let z = 0;
      for (let col = 0; col <= LEAF_COLS; col++) {
        const t = col / LEAF_COLS;
        const height = z + lerp(restHeight(t, from), restHeight(t, to), settle) + order;
        grid.set([x, -HALF + v * PAGE_H, height], (row * (LEAF_COLS + 1) + col) * 3);
        if (row === LEAF_ROWS / 2) middle.push([x, height]);
        const angle = Math.PI * smooth(clamp01(local * (1 + lag) - lag * (t + 0.5 / LEAF_COLS)));
        x += Math.cos(angle) / LEAF_COLS;
        z += Math.sin(angle) / LEAF_COLS;
      }
    }
    return { index, progress, grid, middle };
  }

  private leaf({ index, grid }: Flight, shown: Printed): void {
    const last = index === LEAVES - 1;
    const recto = this.flutter[(index * 2) % FLUTTER] ?? shown.right;
    const verso = last ? shown.left : (this.flutter[(index * 2 + 1) % FLUTTER] ?? shown.left);

    const at = (row: number, col: number): Vec3 => {
      const i = (row * (LEAF_COLS + 1) + col) * 3;
      return [grid[i], grid[i + 1], grid[i + 2]];
    };
    const normals: Vec3[] = [];
    for (let row = 0; row <= LEAF_ROWS; row++) {
      for (let col = 0; col <= LEAF_COLS; col++) {
        const a = at(row, Math.max(0, col - 1));
        const b = at(row, Math.min(LEAF_COLS, col + 1));
        const c = at(Math.max(0, row - 1), col);
        const d = at(Math.min(LEAF_ROWS, row + 1), col);
        const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const [vx, vy, vz] = [d[0] - c[0], d[1] - c[1], d[2] - c[2]];
        normals.push(normalise(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx));
      }
    }

    const mesh = this.mesh;
    mesh.use({ mode: Mode.Paper, front: recto, back: verso });
    const corner = (row: number, col: number) => {
      mesh.vertex(at(row, col), normals[row * (LEAF_COLS + 1) + col], col / LEAF_COLS, row / LEAF_ROWS, 1);
    };
    for (let row = 0; row < LEAF_ROWS; row++) {
      for (let col = 0; col < LEAF_COLS; col++) {
        corner(row, col);
        corner(row + 1, col);
        corner(row, col + 1);
        corner(row, col + 1);
        corner(row + 1, col);
        corner(row + 1, col + 1);
      }
    }
  }
}

/** Height of the cover's hinge: on top of the pages when shut, on the desk when open. */
function hingeHeight(angle: number): number {
  return (THICKNESS * (1 + Math.cos(angle))) / 2;
}

/** A point carried by the cover: `t` out from the hinge, `k` above the board's inner face. */
function swing(angle: number, hinge: number, t: number, k: number): [number, number] {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return [t * cos - k * sin, hinge + t * sin + k * cos];
}

function gatherings(stack: number): number {
  return Math.max(5, Math.round(stack / 0.0042));
}

/** How much window light reaches each point, past whatever is in the air. */
function shadesFor(profile: Profile, casters: number[]): number[] | undefined {
  if (!casters.length) return undefined;
  return profile.map(([x, z]) => {
    let hits = 0;
    for (const [dx, dz] of SUN_RAYS) {
      for (let i = 0; i < casters.length; i += 4) {
        const ex = casters[i + 2] - casters[i];
        const ez = casters[i + 3] - casters[i + 1];
        const denom = dx * ez - dz * ex;
        if (Math.abs(denom) < 1e-7) continue;
        const ox = casters[i] - x;
        const oz = casters[i + 1] - z;
        if ((ox * ez - oz * ex) / denom < 0.02) continue;
        const along = (ox * dz - oz * dx) / denom;
        if (along < 0 || along > 1) continue;
        hits++;
        break;
      }
    }
    return 1 - (0.42 * hits) / SUN_RAYS.length;
  });
}

function bezier(points: Vec3[], t: number): Vec3 {
  const [a, b, c, d] = points;
  const s = 1 - t;
  const mix = (i: 0 | 1 | 2) => s * s * s * a[i] + 3 * s * s * t * b[i] + 3 * s * t * t * c[i] + t * t * t * d[i];
  return [mix(0), mix(1), mix(2)];
}

function approach(value: number, goal: number, step: number, tau: number): number {
  const gap = goal - value;
  return Math.abs(gap) < 0.002 ? goal : value + gap * (1 - Math.exp(-step / tau));
}
