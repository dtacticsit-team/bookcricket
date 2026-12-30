/** The few WebGL chores the book needs. */

export interface Program {
  handle: WebGLProgram;
  uniform: (name: string) => WebGLUniformLocation | null;
}

const ATTRIBUTES = ["aPos", "aNormal", "aUv", "aShade"];

function compile(gl: WebGL2RenderingContext, type: number, source: string): WebGLShader {
  const shader = gl.createShader(type)!;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getShaderInfoLog(shader) ?? "Shader did not compile");
  }
  return shader;
}

export function link(gl: WebGL2RenderingContext, vertex: string, fragment: string): Program {
  const handle = gl.createProgram()!;
  const parts = [compile(gl, gl.VERTEX_SHADER, vertex), compile(gl, gl.FRAGMENT_SHADER, fragment)];
  parts.forEach((part) => gl.attachShader(handle, part));
  ATTRIBUTES.forEach((name, at) => gl.bindAttribLocation(handle, at, name));
  gl.linkProgram(handle);
  parts.forEach((part) => gl.deleteShader(part));
  if (!gl.getProgramParameter(handle, gl.LINK_STATUS) && !gl.isContextLost()) {
    throw new Error(gl.getProgramInfoLog(handle) ?? "Program did not link");
  }
  const cache = new Map<string, WebGLUniformLocation | null>();
  return {
    handle,
    uniform: (name) => {
      if (!cache.has(name)) cache.set(name, gl.getUniformLocation(handle, name));
      return cache.get(name) ?? null;
    },
  };
}

/** A vertex array whose attributes are given as [location, size, offset] in floats. */
export function vertexArray(
  gl: WebGL2RenderingContext,
  stride: number,
  layout: ReadonlyArray<readonly [number, number, number]>,
): { array: WebGLVertexArrayObject; buffer: WebGLBuffer } {
  const array = gl.createVertexArray()!;
  const buffer = gl.createBuffer()!;
  gl.bindVertexArray(array);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  for (const [at, size, offset] of layout) {
    gl.enableVertexAttribArray(at);
    gl.vertexAttribPointer(at, size, gl.FLOAT, false, stride * 4, offset * 4);
  }
  return { array, buffer };
}

const sharpness = new WeakMap<WebGL2RenderingContext, { key: number; most: number } | null>();

/** Anisotropic filtering, asked about once per context rather than per upload. */
function anisotropy(gl: WebGL2RenderingContext) {
  let found = sharpness.get(gl);
  if (found === undefined) {
    const extension = gl.getExtension("EXT_texture_filter_anisotropic");
    found = extension
      ? {
          key: extension.TEXTURE_MAX_ANISOTROPY_EXT,
          most: Math.min(8, gl.getParameter(extension.MAX_TEXTURE_MAX_ANISOTROPY_EXT) as number),
        }
      : null;
    sharpness.set(gl, found);
  }
  return found;
}

/** Mipmapped, and anisotropic where offered, so small print stays crisp at a slant. */
export function makeTexture(gl: WebGL2RenderingContext, source: TexImageSource, repeat = false): WebGLTexture {
  const texture = gl.createTexture()!;
  gl.activeTexture(gl.TEXTURE7);
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
  gl.generateMipmap(gl.TEXTURE_2D);
  const wrap = repeat ? gl.REPEAT : gl.CLAMP_TO_EDGE;
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  const filter = anisotropy(gl);
  if (filter) gl.texParameterf(gl.TEXTURE_2D, filter.key, filter.most);
  return texture;
}

/** A single pixel, to stand in wherever a texture is not ready. */
export function dotTexture(gl: WebGL2RenderingContext, r: number, g: number, b: number): WebGLTexture {
  return makeTexture(gl, new ImageData(new Uint8ClampedArray([r, g, b, 255]), 1, 1));
}
