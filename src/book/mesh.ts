/**
 * A small builder for the book's triangles. Everything is rebuilt each frame,
 * which costs next to nothing at a few thousand vertices.
 */

export type Vec3 = readonly [number, number, number];
/** A cross section of the book: points as (x, z), extruded down the page. */
export type Profile = ReadonlyArray<readonly [number, number]>;

/** x y z, normal, u v, shade */
export const STRIDE = 9;
const MAX_VERTICES = 20000;

export interface Material {
  mode: number;
  front?: WebGLTexture | null;
  back?: WebGLTexture | null;
  mask?: WebGLTexture | null;
  color?: Vec3;
  /** Number of stripes or page lines. */
  count?: number;
}

export interface Draw extends Material {
  first: number;
  size: number;
}

export function normalise(x: number, y: number, z: number): Vec3 {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

export class Mesh {
  readonly data = new Float32Array(MAX_VERTICES * STRIDE);
  readonly draws: Draw[] = [];
  length = 0;

  reset(): void {
    this.length = 0;
    this.draws.length = 0;
  }

  /** Everything added from here on is drawn with this material. */
  use(material: Material): void {
    this.draws.push({ ...material, first: this.length, size: 0 });
  }

  vertex(p: Vec3, n: Vec3, u: number, v: number, shade: number): void {
    if (this.length >= MAX_VERTICES) return;
    const d = this.data;
    const i = this.length * STRIDE;
    d[i] = p[0];
    d[i + 1] = p[1];
    d[i + 2] = p[2];
    d[i + 3] = n[0];
    d[i + 4] = n[1];
    d[i + 5] = n[2];
    d[i + 6] = u;
    d[i + 7] = v;
    d[i + 8] = shade;
    this.length++;
    this.draws[this.draws.length - 1].size++;
  }

  /** Corners run top left, bottom left, top right, bottom right. */
  quad(tl: Vec3, bl: Vec3, tr: Vec3, br: Vec3, n: Vec3, shade = 1, uv: readonly number[] = [0, 0, 1, 1]): void {
    const [u0, v0, u1, v1] = uv;
    this.vertex(tl, n, u0, v0, shade);
    this.vertex(bl, n, u0, v1, shade);
    this.vertex(tr, n, u1, v0, shade);
    this.vertex(tr, n, u1, v0, shade);
    this.vertex(bl, n, u0, v1, shade);
    this.vertex(br, n, u1, v1, shade);
  }

  /** A surface bent across its width and straight down its length. */
  extrude(profile: Profile, half: number, us: readonly number[], shades?: readonly number[]): void {
    const last = profile.length - 1;
    const normals = profile.map((_, i) => {
      const a = profile[Math.max(0, i - 1)];
      const b = profile[Math.min(last, i + 1)];
      return normalise(a[1] - b[1], 0, b[0] - a[0]);
    });
    for (let i = 0; i < last; i++) {
      const [ax, az] = profile[i];
      const [bx, bz] = profile[i + 1];
      const sa = shades?.[i] ?? 1;
      const sb = shades?.[i + 1] ?? 1;
      this.vertex([ax, -half, az], normals[i], us[i], 0, sa);
      this.vertex([ax, half, az], normals[i], us[i], 1, sa);
      this.vertex([bx, -half, bz], normals[i + 1], us[i + 1], 0, sb);
      this.vertex([bx, -half, bz], normals[i + 1], us[i + 1], 0, sb);
      this.vertex([ax, half, az], normals[i], us[i], 1, sa);
      this.vertex([bx, half, bz], normals[i + 1], us[i + 1], 1, sb);
    }
  }

  /** The side of a block of pages, between its underside and its top page. */
  band(lower: Profile, upper: Profile, y: number, shade: number): void {
    const last = upper.length - 1;
    for (let i = 0; i < last; i++) {
      this.quad(
        [upper[i][0], y, upper[i][1]],
        [lower[i][0], y, lower[i][1]],
        [upper[i + 1][0], y, upper[i + 1][1]],
        [lower[i + 1][0], y, lower[i + 1][1]],
        [0, 1, 0],
        shade,
        [i / last, 1, (i + 1) / last, 0],
      );
    }
  }
}
