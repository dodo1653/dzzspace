// Turns a scene's low-resolution painting into the backdrop. The scene is
// drawn with one canvas pixel per cell, uploaded as a texture, and a
// fragment shader shades it as crisp pixel blocks (ordered dither onto a
// five-colour ramp, hairline gaps between blocks), as halftone dots whose
// size follows the light, or as ASCII art: every glyph-sized cell picks a
// character by how much ink it carries, from a density ramp rendered once
// into an atlas, and is coloured along a smooth blend of the ramp. A CPU
// path does the pixel shading for previews and machines without WebGL.

import type { SceneDef, SceneInstance } from './scenes'

export type SceneStyle = 'ascii' | 'pixels' | 'dots'

export interface SceneOptions {
  style: SceneStyle
  /** 0..1, how much light the scene lets through */
  intensity: number
}

/** CSS pixels per cell (for ASCII: the glyph width; glyphs are GLYPH_ASPECT times taller) */
export function cellCss(style: SceneStyle): number {
  return style === 'dots' ? 6 : style === 'ascii' ? 6 : 4
}

const GLYPH_ASPECT = 1.75

// characters from empty to full, ordered by how much ink they carry
const ASCII_RAMP = " .'`^,:;Il!i><~+_-?][}{1)(|/tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$"

/** the ramp drawn once into a strip, one glyph cell per character, white on clear */
function buildAtlas(cw: number, ch: number): HTMLCanvasElement {
  const c = document.createElement('canvas')
  c.width = cw * ASCII_RAMP.length
  c.height = ch
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = `600 ${Math.round(ch * 0.82)}px "JetBrains Mono", Consolas, monospace`
  for (let i = 0; i < ASCII_RAMP.length; i++) g.fillText(ASCII_RAMP[i], i * cw + cw / 2, ch * 0.54)
  return c
}

type RGB = [number, number, number]

function hexRgb(hex: string): RGB {
  const n = hex.replace('#', '')
  return [parseInt(n.slice(0, 2), 16) / 255, parseInt(n.slice(2, 4), 16) / 255, parseInt(n.slice(4, 6), 16) / 255]
}

/** pull a colour toward its own grey (matches neutral() in the shader) */
function neutralRgb(c: RGB, k: number): RGB {
  const l = c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114
  return [c[0] + (l - c[0]) * k, c[1] + (l - c[1]) * k, c[2] + (l - c[2]) * k]
}

const gainOf = (intensity: number) => 0.55 + 0.75 * intensity
const brightOf = (intensity: number) => 0.6 + 0.4 * intensity

// same 4x4 ordered-dither threshold as the shader
function bayer2(x: number, y: number): number {
  const v = (x * 0.5 + y * y * 0.75) % 1
  return v < 0 ? v + 1 : v
}
function bayer4(x: number, y: number): number {
  return bayer2(Math.floor(x * 0.5), Math.floor(y * 0.5)) * 0.25 + bayer2(x & 1, y & 1) + 0.03125
}

/** CPU version of the pixel shading, no gaps (the canvas is scaled up pixelated) */
export function shadePixels(src: Uint8ClampedArray, out: Uint8ClampedArray, W: number, H: number, def: SceneDef, intensity: number) {
  const ramp = def.ramp.map(hexRgb).map((c, i) => (i < 2 ? neutralRgb(c, i === 0 ? 0.9 : 0.55) : c))
  const accent = hexRgb(def.accent)
  const gain = gainOf(intensity)
  const bright = brightOf(intensity)
  const photo = def.mode === 'photo'
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4
      const r = src[i] / 255
      const g = src[i + 1] / 255
      const b = src[i + 2] / 255
      const th = bayer4(x & 3, y & 3)
      let L = (photo ? r * 0.299 + g * 0.587 + b * 0.114 : r) * gain
      L = L < 0 ? 0 : L > 1 ? 1 : L
      const idx = Math.min(4, Math.max(0, Math.floor(L * 4 + th)))
      let c0 = ramp[idx][0]
      let c1 = ramp[idx][1]
      let c2 = ramp[idx][2]
      if (photo) {
        const q = (v: number) => Math.min(1, Math.floor(v * gain * 5 + th) / 5)
        c0 = c0 * 0.3 + q(r) * 0.7
        c1 = c1 * 0.3 + q(g) * 0.7
        c2 = c2 * 0.3 + q(b) * 0.7
      } else if (g > th && g > 0.02) {
        c0 = c0 * 0.15 + accent[0] * 0.85
        c1 = c1 * 0.15 + accent[1] * 0.85
        c2 = c2 * 0.15 + accent[2] * 0.85
      }
      out[i] = c0 * bright * 255
      out[i + 1] = c1 * bright * 255
      out[i + 2] = c2 * bright * 255
      out[i + 3] = 255
    }
  }
}

const VERT = `
attribute vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }
`

const FRAG = `
precision mediump float;
uniform sampler2D u_tex;
uniform vec2 u_res;
uniform float u_cell;
uniform vec2 u_grid;
uniform vec3 u_r0;
uniform vec3 u_r1;
uniform vec3 u_r2;
uniform vec3 u_r3;
uniform vec3 u_r4;
uniform vec3 u_accent;
uniform float u_dots;
uniform float u_photo;
uniform float u_gain;
uniform float u_bright;
uniform float u_time;
uniform float u_ascii;
uniform sampler2D u_atlas;
uniform vec2 u_glyph;
uniform float u_glyphs;

float bayer2(vec2 a) { a = floor(a); return fract(dot(a, vec2(0.5, a.y * 0.75))); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a) + 0.03125; }
float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

vec3 neutral(vec3 c, float k) { return mix(c, vec3(dot(c, vec3(0.299, 0.587, 0.114))), k); }

vec3 ramp(float i) {
  if (i < 0.5) return neutral(u_r0, 0.9);
  if (i < 1.5) return neutral(u_r1, 0.55);
  if (i < 2.5) return u_r2;
  if (i < 3.5) return u_r3;
  return u_r4;
}

// the ramp as a continuous gradient, for smooth colour
vec3 rampSmooth(float L) {
  float x = clamp(L, 0.0, 1.0) * 4.0;
  vec3 a = ramp(floor(x));
  vec3 b = ramp(min(4.0, floor(x) + 1.0));
  return mix(a, b, smoothstep(0.0, 1.0, fract(x)));
}

vec3 asciiShade(vec2 fc) {
  vec2 g = floor(fc / u_glyph);
  // the scene, averaged over the glyph's footprint (linear filtering)
  vec2 uv = (g + 0.5) * u_glyph / (u_grid * u_cell);
  vec4 s = texture2D(u_tex, uv);
  float L = clamp((u_photo > 0.5 ? dot(s.rgb, vec3(0.299, 0.587, 0.114)) : s.r) * u_gain, 0.0, 1.0);
  // dark areas stay empty, as in hand-made ASCII art; a little noise (not an
  // ordered pattern) breaks up banding between neighbouring characters
  float D = smoothstep(0.07, 0.95, L);
  float n = hash(g) - 0.5;
  float k = clamp(floor(pow(D, 0.9) * (u_glyphs - 1.0) + 0.5 + n * 0.7), 0.0, u_glyphs - 1.0);
  vec2 local = fract(fc / u_glyph);
  float ink = texture2D(u_atlas, vec2((k + local.x) / u_glyphs, local.y)).a;
  vec3 col = rampSmooth(0.35 + L * 0.75);
  if (u_photo > 0.5) col = mix(col, s.rgb * 1.25, 0.75);
  else col = mix(col, u_accent, clamp(s.g * 1.3, 0.0, 0.9));
  // soft, light colour: keep about half the chroma and lift the glyphs toward
  // a warm paper white, so the scene's hue reads as a tint, never a fill
  col = mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 0.68);
  col = mix(col, vec3(0.93, 0.92, 0.89), 0.2 + 0.32 * L);
  // a faint wash of the glyph's colour behind it, so bright areas glow
  vec3 base = mix(neutral(u_r0, 0.9), col, 0.04 + 0.1 * L * L);
  return mix(base, col * (0.8 + 0.45 * L), ink);
}

void main() {
  vec2 fc = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  if (u_ascii > 0.5) {
    vec3 a = asciiShade(fc);
    vec2 sv0 = fc / u_res - 0.5;
    float vig0 = smoothstep(0.95, 0.25, length(sv0 * vec2(1.0, 0.85)));
    gl_FragColor = vec4(a * mix(0.55, 1.0, vig0) * u_bright, 1.0);
    return;
  }
  vec2 cell = floor(fc / u_cell);
  vec4 s = texture2D(u_tex, (cell + 0.5) / u_grid);
  float th = bayer4(mod(cell, 4.0));
  float L = clamp((u_photo > 0.5 ? dot(s.rgb, vec3(0.299, 0.587, 0.114)) : s.r) * u_gain, 0.0, 1.0);
  vec2 q = fract(fc / u_cell) - 0.5;
  vec3 outc;

  if (u_dots < 0.5) {
    vec3 col = ramp(floor(L * 4.0 + th));
    if (u_photo > 0.5) col = mix(col, min(floor(s.rgb * u_gain * 5.0 + th) / 5.0, 1.0), 0.7);
    else if (s.g > th && s.g > 0.02) col = mix(col, u_accent, 0.85);
    float gap = u_cell >= 4.0 ? 1.0 / u_cell : 0.0;
    float m = step(max(abs(q.x), abs(q.y)), 0.5 - gap);
    outc = mix(col * 0.72, col, m);
  } else {
    // a faint dot field everywhere, dots swelling with the light
    float r = max(0.14, 0.5 * sqrt(L));
    float aa = 0.9 / u_cell;
    float m = 1.0 - smoothstep(r - aa, r + aa, length(q));
    vec3 col = ramp(max(1.0, floor(L * 4.0 + 0.5)));
    col = mix(u_r1 * 0.9, col, smoothstep(0.04, 0.16, L));
    if (u_photo > 0.5) col = mix(col, s.rgb * 1.15, 0.7 * smoothstep(0.04, 0.16, L));
    else col = mix(col, u_accent, clamp(s.g * 1.4, 0.0, 0.85));
    outc = mix(u_r0, col, m);
  }

  vec2 sv = fc / u_res - 0.5;
  float vig = smoothstep(0.95, 0.25, length(sv * vec2(1.0, 0.85)));
  outc *= mix(0.55, 1.0, vig) * u_bright;
  outc += (hash(fc + fract(u_time) * 137.0) - 0.5) * 0.012;
  gl_FragColor = vec4(outc, 1.0);
}
`

interface GLState {
  gl: WebGLRenderingContext
  prog: WebGLProgram
  tex: WebGLTexture
  atlas: WebGLTexture
  u: Record<string, WebGLUniformLocation | null>
}

function compile(gl: WebGLRenderingContext, type: number, src: string): WebGLShader {
  const sh = gl.createShader(type)!
  gl.shaderSource(sh, src)
  gl.compileShader(sh)
  if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(sh) || 'shader')
  return sh
}

function initGL(canvas: HTMLCanvasElement): GLState | null {
  try {
    const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'low-power' })
    if (!gl) return null
    const prog = gl.createProgram()!
    gl.attachShader(prog, compile(gl, gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, compile(gl, gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link')
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, 'p')
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    const tex = gl.createTexture()!
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    const atlas = gl.createTexture()!
    gl.activeTexture(gl.TEXTURE1)
    gl.bindTexture(gl.TEXTURE_2D, atlas)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.activeTexture(gl.TEXTURE0)
    const names = ['u_tex', 'u_res', 'u_cell', 'u_grid', 'u_r0', 'u_r1', 'u_r2', 'u_r3', 'u_r4', 'u_accent', 'u_dots', 'u_photo', 'u_gain', 'u_bright', 'u_time', 'u_ascii', 'u_atlas', 'u_glyph', 'u_glyphs']
    const u: GLState['u'] = {}
    for (const n of names) u[n] = gl.getUniformLocation(prog, n)
    gl.uniform1i(u.u_tex, 0)
    gl.uniform1i(u.u_atlas, 1)
    gl.uniform1f(u.u_glyphs, ASCII_RAMP.length)
    return { gl, prog, tex, atlas, u }
  } catch (err) {
    console.warn('[scene] WebGL unavailable, using the CPU path', err)
    return null
  }
}

export class SceneRenderer {
  private low = document.createElement('canvas')
  private lowCtx: CanvasRenderingContext2D
  private gls: GLState | null
  private out2d: CanvasRenderingContext2D | null = null
  private outImage: ImageData | null = null
  private def: SceneDef | null = null
  private inst: SceneInstance | null = null
  private opts: SceneOptions = { style: 'pixels', intensity: 0.7 }
  private cssW = 0
  private cssH = 0
  private dpr = 1
  private cellDev = 4
  private glyphW = 6
  private glyphH = 10
  private W = 1
  private H = 1

  constructor(private canvas: HTMLCanvasElement) {
    this.gls = initGL(canvas)
    this.lowCtx = this.low.getContext('2d', { willReadFrequently: !this.gls })!
    if (!this.gls) {
      this.out2d = canvas.getContext('2d')
      canvas.style.imageRendering = 'pixelated'
    }
  }

  get usesGL(): boolean {
    return !!this.gls
  }

  setScene(def: SceneDef | null, inst: SceneInstance | null) {
    this.def = def
    this.inst = inst
    this.applyPalette()
  }

  event(e: Parameters<NonNullable<SceneInstance['event']>>[0]) {
    this.inst?.event?.(e)
  }

  setOptions(opts: SceneOptions) {
    const restyle = opts.style !== this.opts.style
    this.opts = opts
    if (restyle) this.layout()
  }

  resize(cssW: number, cssH: number, dpr: number) {
    this.cssW = cssW
    this.cssH = cssH
    this.dpr = dpr
    this.layout()
  }

  private layout() {
    if (!this.cssW || !this.cssH) return
    // cells are a whole number of device pixels so blocks stay crisp
    this.cellDev = Math.max(2, Math.round(cellCss(this.opts.style) * this.dpr))
    const devW = Math.round(this.cssW * this.dpr)
    const devH = Math.round(this.cssH * this.dpr)
    this.W = Math.ceil(devW / this.cellDev)
    this.H = Math.ceil(devH / this.cellDev)
    this.low.width = this.W
    this.low.height = this.H
    if (this.gls) {
      this.canvas.width = devW
      this.canvas.height = devH
      const { gl, tex } = this.gls
      gl.viewport(0, 0, devW, devH)
      // ASCII reads the scene averaged over each glyph; blocks and dots read it raw
      const filter = this.opts.style === 'ascii' ? gl.LINEAR : gl.NEAREST
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter)
      if (this.opts.style === 'ascii') this.uploadAtlas()
    } else {
      this.canvas.width = this.W
      this.canvas.height = this.H
      this.outImage = this.out2d ? this.out2d.createImageData(this.W, this.H) : null
    }
  }

  private uploadAtlas() {
    if (!this.gls) return
    this.glyphW = this.cellDev
    this.glyphH = Math.round(this.cellDev * GLYPH_ASPECT)
    const { gl, atlas } = this.gls
    const draw = () => {
      if (!this.gls) return
      gl.activeTexture(gl.TEXTURE1)
      gl.bindTexture(gl.TEXTURE_2D, atlas)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, buildAtlas(this.glyphW, this.glyphH))
      gl.activeTexture(gl.TEXTURE0)
    }
    draw()
    // redraw once the bundled mono font is ready, if it wasn't yet
    document.fonts?.load(`600 ${this.glyphH}px "JetBrains Mono"`).then(draw).catch(() => {})
  }

  private applyPalette() {
    if (!this.gls || !this.def) return
    const { gl, u } = this.gls
    this.def.ramp.forEach((hex, i) => gl.uniform3fv(u[`u_r${i}`], hexRgb(hex)))
    gl.uniform3fv(u.u_accent, hexRgb(this.def.accent))
    gl.uniform1f(u.u_photo, this.def.mode === 'photo' ? 1 : 0)
  }

  render(t: number, dt: number) {
    if (!this.def || !this.inst || !this.cssW) return
    this.inst.draw(this.lowCtx, this.W, this.H, t, dt)

    if (this.gls) {
      const { gl, u, tex } = this.gls
      gl.bindTexture(gl.TEXTURE_2D, tex)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.low)
      gl.uniform2f(u.u_res, this.canvas.width, this.canvas.height)
      gl.uniform1f(u.u_cell, this.cellDev)
      gl.uniform2f(u.u_grid, this.W, this.H)
      gl.uniform1f(u.u_dots, this.opts.style === 'dots' ? 1 : 0)
      gl.uniform1f(u.u_ascii, this.opts.style === 'ascii' ? 1 : 0)
      gl.uniform2f(u.u_glyph, this.glyphW, this.glyphH)
      gl.uniform1f(u.u_gain, gainOf(this.opts.intensity))
      gl.uniform1f(u.u_bright, brightOf(this.opts.intensity))
      gl.uniform1f(u.u_time, t)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    } else if (this.out2d && this.outImage) {
      const src = this.lowCtx.getImageData(0, 0, this.W, this.H).data
      shadePixels(src, this.outImage.data, this.W, this.H, this.def, this.opts.intensity)
      this.out2d.putImageData(this.outImage, 0, 0)
    }
  }

  // The context is not force-lost here: a remount (React StrictMode) gets the
  // same context back from the canvas, and it is freed with the canvas anyway.
  dispose() {
    this.gls = null
    this.inst = null
  }
}

/** A small CPU-shaded copy of a scene for the picker tiles. */
export class MiniScene {
  private low = document.createElement('canvas')
  private lowCtx = this.low.getContext('2d', { willReadFrequently: true })!
  private ctx: CanvasRenderingContext2D
  private img: ImageData

  constructor(private canvas: HTMLCanvasElement, private def: SceneDef, private inst: SceneInstance, private intensity: number) {
    this.low.width = canvas.width
    this.low.height = canvas.height
    this.ctx = canvas.getContext('2d')!
    this.img = this.ctx.createImageData(canvas.width, canvas.height)
  }

  render(t: number, dt: number) {
    const W = this.canvas.width
    const H = this.canvas.height
    this.inst.draw(this.lowCtx, W, H, t, dt)
    shadePixels(this.lowCtx.getImageData(0, 0, W, H).data, this.img.data, W, H, this.def, this.intensity)
    this.ctx.putImageData(this.img, 0, 0)
  }
}
