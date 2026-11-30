'use client'
import { useEffect, useRef } from 'react'
import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  LineBasicMaterial,
  LineLoop,
  LineSegments,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene as ThreeScene,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
} from 'three'
import { geoEquirectangular, geoPath } from 'd3-geo'
import { feature } from 'topojson-client'
import land from 'world-atlas/land-110m.json'
import type { Datasets, GeoPoint, SceneProps, SceneSpec } from '../../lib/contracts'
import './globe.css'

type Focus = SceneSpec['focus']

const ORIGIN = { lat: 43.24, lon: 76.89 } // Almaty
const R = 1
const BODY_R = 0.994
const FOV = 28
const RAD = Math.PI / 180
const ARC_SEGS = 64
const MAX_ARCS = 40
const LABELS = 5

/* ---------- geometry helpers ---------- */

function toVec(lat: number, lon: number, r: number, out: Vector3) {
  const la = lat * RAD
  const lo = lon * RAD
  return out.set(r * Math.cos(la) * Math.sin(lo), r * Math.sin(la), r * Math.cos(la) * Math.cos(lo))
}

/** Land dots: rasterize the 110 m land polygons once, then sample a grid whose
    longitude step widens toward the poles so density stays even on the sphere. */
let dotCache: Float32Array | null = null
function landDots(step: number): Float32Array {
  if (dotCache) return dotCache
  const W = 1440
  const H = 720
  const cv = document.createElement('canvas')
  cv.width = W
  cv.height = H
  const ctx = cv.getContext('2d', { willReadFrequently: true })
  if (!ctx) return new Float32Array(0)
  const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2])
  const topo = land as unknown as { objects: { land: unknown } }
  const shape = feature(topo as never, topo.objects.land as never)
  ctx.fillStyle = '#fff'
  ctx.beginPath()
  geoPath(proj, ctx)(shape as never)
  ctx.fill()
  const px = ctx.getImageData(0, 0, W, H).data
  const out: number[] = []
  const v = new Vector3()
  for (let lat = -88; lat <= 88; lat += step) {
    const ls = step / Math.max(0.12, Math.cos(lat * RAD))
    const off = (Math.round((lat + 88) / step) % 2) * ls * 0.5
    for (let lon = -180 + off; lon < 180; lon += ls) {
      const x = Math.min(W - 1, Math.floor(((lon + 180) / 360) * W))
      const y = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H))
      if (px[(y * W + x) * 4 + 3] > 127) {
        toVec(lat, lon, R, v)
        out.push(v.x, v.y, v.z)
      }
    }
  }
  return (dotCache = new Float32Array(out))
}

/* ---------- shaders ---------- */

const FACING = /* glsl */ `
  uniform vec3 uCam;
  float facing(vec3 p) { return dot(normalize(p), normalize(uCam - p)); }
`

const LAND_VERT = /* glsl */ `
  uniform float uPx;
  attribute float aRand;
  varying float vA;
  ${FACING}
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    float f = clamp(facing(w.xyz), 0.0, 1.0);
    float fade = smoothstep(0.0, 0.55, f);
    vA = (0.34 + 0.66 * aRand) * (0.12 + 0.88 * fade);
    gl_PointSize = uPx * (1.1 + 0.9 * aRand) * (0.55 + 0.45 * fade);
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const LAND_FRAG = /* glsl */ `
  uniform vec3 uColor; varying float vA;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.35, d) * vA;
    if (a < 0.01) discard;
    gl_FragColor = vec4(uColor * (0.9 + 0.6 * vA), min(1.0, a * 1.35));
  }`

const BODY_VERT = /* glsl */ `
  varying vec3 vN; varying vec3 vV;
  void main() {
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vN = normalize(normalMatrix * normal);
    vV = normalize(-mv.xyz);
    gl_Position = projectionMatrix * mv;
  }`
const BODY_FRAG = /* glsl */ `
  uniform vec3 uBase; uniform vec3 uRim; varying vec3 vN; varying vec3 vV;
  void main() {
    float f = clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0);
    float rim = pow(1.0 - f, 3.2);
    vec3 c = uBase * (0.55 + 0.45 * f) + uRim * rim * 0.22;
    gl_FragColor = vec4(c, 1.0);
  }`

const HALO_FRAG = /* glsl */ `
  uniform vec3 uRim; uniform float uMax; varying vec3 vN; varying vec3 vV;
  void main() {
    float c = -dot(normalize(vN), normalize(vV));
    float g = pow(clamp(c / uMax, 0.0, 1.0), 4.5) * 0.42;
    gl_FragColor = vec4(uRim * g, g);
  }`

const PLACE_VERT = /* glsl */ `
  uniform float uPx; uniform float uTime;
  attribute float aSize; attribute float aPhase;
  varying float vPhase; varying float vF;
  ${FACING}
  void main() {
    vec4 w = modelMatrix * vec4(position, 1.0);
    vF = smoothstep(0.02, 0.35, facing(w.xyz));
    vPhase = aPhase;
    gl_PointSize = uPx * aSize * 4.2 * (0.85 + 0.15 * sin(uTime * 2.1 + aPhase * 6.2831));
    gl_Position = projectionMatrix * viewMatrix * w;
  }`
const PLACE_FRAG = /* glsl */ `
  uniform vec3 uColor; uniform float uTime; varying float vPhase; varying float vF;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float core = smoothstep(0.24, 0.10, d);
    float halo = 0.30 * exp(-d * d * 7.0);
    float r = fract(uTime * 0.32 + vPhase);
    float rr = 0.24 + r * 0.76;
    float ring = smoothstep(0.07, 0.0, abs(d - rr)) * (1.0 - r) * 0.9;
    float a = (core + halo + ring) * vF;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), core * 0.45), clamp(a, 0.0, 1.0));
  }`

const ARC_VERT = /* glsl */ `
  uniform float uTime;
  attribute float aT; attribute float aStart; attribute float aPhase; attribute float aB;
  varying float vT; varying float vVis; varying float vTrail; varying float vB;
  void main() {
    float prog = clamp((uTime - aStart) / 1.6, 0.0, 1.0);
    prog = 1.0 - pow(1.0 - prog, 3.0);
    vVis = step(aT, prog);
    float p = fract((uTime - aStart - 1.6) * 0.2 + aPhase);
    float d = p - aT;
    vTrail = (d >= 0.0 ? exp(-d * 9.0) : 0.0) * step(1.6, uTime - aStart);
    vT = aT; vB = aB;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`
const ARC_FRAG = /* glsl */ `
  uniform vec3 uColor; varying float vT; varying float vVis; varying float vTrail; varying float vB;
  void main() {
    float ends = smoothstep(0.0, 0.08, vT) * smoothstep(1.0, 0.92, vT);
    float a = (0.10 + 0.22 * vB + vTrail * (0.45 + 0.55 * vB)) * vVis * ends;
    if (a < 0.005) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), vTrail * 0.5), clamp(a, 0.0, 1.0));
  }`

const HEAD_VERT = /* glsl */ `
  uniform float uPx;
  attribute float aSize;
  void main() {
    gl_PointSize = uPx * aSize;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`
const HEAD_FRAG = /* glsl */ `
  uniform vec3 uColor;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float a = smoothstep(1.0, 0.0, d); a *= a;
    if (a < 0.01) discard;
    gl_FragColor = vec4(mix(uColor, vec3(1.0), 0.6), a);
  }`

/* ---------- the engine ---------- */

type Arc = { pts: Float32Array; phase: number; start: number }

function cssColor(el: HTMLElement, name: string, fallback: string) {
  return new Color(getComputedStyle(el).getPropertyValue(name).trim() || fallback)
}
const fmt = (n: number) => n.toLocaleString('en-US')
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const wrapPi = (a: number) => a - Math.PI * 2 * Math.round(a / (Math.PI * 2))

const SVGNS = 'http://www.w3.org/2000/svg'
type Tag = {
  el: HTMLElement
  path: SVGPathElement
  svg: SVGSVGElement
  box: HTMLElement
  pos: Vector3
  side: number
  rise: number
  tw: number
  shown: boolean
}
const TEXT_H = 26

function makeLabel(root: HTMLElement, title: string, sub: string, amber: boolean, pos: Vector3): Tag {
  const el = document.createElement('div')
  el.className = 'jv-globe-label' + (amber ? ' is-focus' : '')
  const svg = document.createElementNS(SVGNS, 'svg')
  svg.setAttribute('class', 'jv-globe-leader')
  svg.setAttribute('width', '200')
  svg.setAttribute('height', '120')
  const path = document.createElementNS(SVGNS, 'path')
  path.setAttribute('fill', 'none')
  svg.appendChild(path)
  const box = document.createElement('div')
  box.className = 'jv-globe-text'
  const b = document.createElement('b')
  b.textContent = title
  const s = document.createElement('span')
  s.textContent = sub
  box.append(b, s)
  el.append(svg, box)
  root.appendChild(el)
  return { el, path, svg, box, pos, side: 0, rise: 0, tw: 0, shown: false }
}

/** Draw the leader for a rise and side: a diagonal up from the anchor, then a shelf under the text. */
function shapeLabel(t: Tag, side: number, rise: number) {
  const x0 = Math.round(rise * 0.7)
  const len = x0 + 4 + t.tw
  t.path.setAttribute('d', `M0 120 L${x0} ${120 - rise} L${len} ${120 - rise}`)
  t.svg.style.transform = side > 0 ? '' : 'scaleX(-1)'
  t.box.style.top = `${-rise}px`
  t.box.style.left = side > 0 ? `${x0 + 4}px` : 'auto'
  t.box.style.right = side > 0 ? 'auto' : `${x0 + 4}px`
  t.box.style.textAlign = side > 0 ? 'left' : 'right'
  t.side = side
  t.rise = rise
}

function createGlobe(host: HTMLElement, labelRoot: HTMLElement, reduced: boolean) {
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const cyan = cssColor(host, '--jv-cyan', '#6fe3ff')
  const amber = cssColor(host, '--jv-amber', '#ffb24a')
  const bg2 = cssColor(host, '--jv-bg-2', '#071019')

  const renderer = new WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(dpr)
  renderer.setClearColor(0x000000, 0)
  host.appendChild(renderer.domElement)
  const cv = renderer.domElement
  cv.className = 'jv-globe-canvas'

  const scene = new ThreeScene()
  const camera = new PerspectiveCamera(FOV, 1, 0.5, 20)
  const globe = new Group() // rotates: land, graticule, places, arcs, focus
  scene.add(globe)
  const disposables: { dispose(): void }[] = []
  const own = <T extends { dispose(): void }>(o: T) => (disposables.push(o), o)
  const camUniform = { value: new Vector3(0, 0, 4) }
  const pxUniform = { value: dpr }
  const timeUniform = { value: 0 }
  const cyanUniform = { value: cyan }

  // body (opaque, hides the far side), halo
  const body = new Mesh(
    own(new SphereGeometry(BODY_R, 96, 64)),
    own(
      new ShaderMaterial({
        vertexShader: BODY_VERT,
        fragmentShader: BODY_FRAG,
        uniforms: { uBase: { value: bg2.clone().multiplyScalar(0.9) }, uRim: { value: cyan } },
      }),
    ),
  )
  body.renderOrder = 0
  scene.add(body)
  const HALO_R = 1.06
  const halo = new Mesh(
    own(new SphereGeometry(HALO_R, 96, 64)),
    own(
      new ShaderMaterial({
        vertexShader: BODY_VERT,
        fragmentShader: HALO_FRAG,
        uniforms: { uRim: { value: cyan }, uMax: { value: 0.33 } },
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  )
  halo.renderOrder = 1
  scene.add(halo)

  // land dots
  const dots = landDots(0.95)
  const landGeo = own(new BufferGeometry())
  landGeo.setAttribute('position', new BufferAttribute(dots, 3))
  const rnd = new Float32Array(dots.length / 3)
  for (let i = 0; i < rnd.length; i++) rnd[i] = (Math.sin(i * 12.9898) * 43758.5453) % 1 // deterministic hash
  for (let i = 0; i < rnd.length; i++) rnd[i] = Math.abs(rnd[i])
  landGeo.setAttribute('aRand', new BufferAttribute(rnd, 1))
  const landPts = new Points(
    landGeo,
    own(
      new ShaderMaterial({
        vertexShader: LAND_VERT,
        fragmentShader: LAND_FRAG,
        uniforms: { uPx: pxUniform, uCam: camUniform, uColor: cyanUniform },
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
      }),
    ),
  )
  landPts.renderOrder = 2
  globe.add(landPts)

  // graticule: every 30 degrees
  const gv: number[] = []
  const a = new Vector3()
  const b = new Vector3()
  for (let lat = -60; lat <= 60; lat += 30)
    for (let lon = -180; lon < 180; lon += 3) {
      toVec(lat, lon, 1.001, a)
      toVec(lat, lon + 3, 1.001, b)
      gv.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  for (let lon = 0; lon < 360; lon += 30)
    for (let lat = -90; lat < 90; lat += 3) {
      toVec(lat, lon, 1.001, a)
      toVec(lat + 3, lon, 1.001, b)
      gv.push(a.x, a.y, a.z, b.x, b.y, b.z)
    }
  const grat = new LineSegments(
    own(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(gv), 3))),
    own(new LineBasicMaterial({ color: cyan, transparent: true, opacity: 0.1, depthWrite: false })),
  )
  grat.renderOrder = 2
  globe.add(grat)

  // data layer (rebuilt when data changes)
  const dataGroup = new Group()
  globe.add(dataGroup)
  let dataDisposables: { dispose(): void }[] = []
  let arcs: Arc[] = []
  let headPos: Float32Array | null = null
  let headSize: Float32Array | null = null
  let headGeo: BufferGeometry | null = null
  let tags: Tag[] = []

  const clearData = () => {
    dataGroup.clear()
    dataDisposables.forEach((d) => d.dispose())
    dataDisposables = []
    tags.forEach((t) => t.el.remove())
    tags = []
    arcs = []
    headGeo = null
  }

  const setData = (data: Datasets | null) => {
    clearData()
    if (!data || data.geo.length === 0) return
    const geo = data.geo
    const maxSent = Math.max(1, ...geo.map((g) => g.sent))
    // places
    const n = geo.length + 1
    const pos = new Float32Array(n * 3)
    const size = new Float32Array(n)
    const phase = new Float32Array(n)
    const v = new Vector3()
    geo.forEach((g, i) => {
      toVec(g.lat, g.lon, 1.004, v).toArray(pos, i * 3)
      size[i] = 2.6 + 8 * Math.sqrt(g.sent / maxSent)
      phase[i] = (i * 0.618) % 1
    })
    toVec(ORIGIN.lat, ORIGIN.lon, 1.004, v).toArray(pos, geo.length * 3)
    size[geo.length] = 9
    phase[geo.length] = 0.3
    const pg = new BufferGeometry()
    pg.setAttribute('position', new BufferAttribute(pos, 3))
    pg.setAttribute('aSize', new BufferAttribute(size, 1))
    pg.setAttribute('aPhase', new BufferAttribute(phase, 1))
    const pm = new ShaderMaterial({
      vertexShader: PLACE_VERT,
      fragmentShader: PLACE_FRAG,
      uniforms: { uPx: pxUniform, uTime: timeUniform, uCam: camUniform, uColor: cyanUniform },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    const placePts = new Points(pg, pm)
    placePts.renderOrder = 4
    dataGroup.add(placePts)
    dataDisposables.push(pg, pm)

    // arcs from Almaty to places with replies
    const withReply = geo.filter((g) => g.replied > 0).sort((p, q) => q.replied - p.replied).slice(0, MAX_ARCS)
    const maxRep = Math.max(1, ...withReply.map((g) => g.replied))
    const na = withReply.length
    const per = ARC_SEGS + 1
    const apos = new Float32Array(na * per * 3)
    const aT = new Float32Array(na * per)
    const aStart = new Float32Array(na * per)
    const aPhase = new Float32Array(na * per)
    const aB = new Float32Array(na * per)
    const idx = new Uint32Array(na * ARC_SEGS * 2)
    const o = new Vector3()
    const d = new Vector3()
    arcs = withReply.map((g, k) => {
      toVec(ORIGIN.lat, ORIGIN.lon, 1, o)
      toVec(g.lat, g.lon, 1, d)
      const theta = Math.acos(Math.min(1, Math.max(-1, o.dot(d))))
      const sinT = Math.sin(theta) || 1
      const lift = 0.03 + 0.17 * (theta / Math.PI)
      const start = 0.35 + k * 0.09
      const phaseK = (k * 0.382) % 1
      const pts = apos.subarray(k * per * 3, (k + 1) * per * 3)
      for (let s = 0; s < per; s++) {
        const t = s / ARC_SEGS
        const w0 = Math.sin((1 - t) * theta) / sinT
        const w1 = Math.sin(t * theta) / sinT
        const r = 1.004 + lift * Math.sin(Math.PI * t)
        const i3 = (k * per + s) * 3
        apos[i3] = (o.x * w0 + d.x * w1) * r
        apos[i3 + 1] = (o.y * w0 + d.y * w1) * r
        apos[i3 + 2] = (o.z * w0 + d.z * w1) * r
        aT[k * per + s] = t
        aStart[k * per + s] = start
        aPhase[k * per + s] = phaseK
        aB[k * per + s] = 0.25 + 0.75 * (g.replied / maxRep)
      }
      for (let s = 0; s < ARC_SEGS; s++) {
        idx[(k * ARC_SEGS + s) * 2] = k * per + s
        idx[(k * ARC_SEGS + s) * 2 + 1] = k * per + s + 1
      }
      return { pts, phase: phaseK, start }
    })
    const ag = new BufferGeometry()
    ag.setAttribute('position', new BufferAttribute(apos, 3))
    ag.setAttribute('aT', new BufferAttribute(aT, 1))
    ag.setAttribute('aStart', new BufferAttribute(aStart, 1))
    ag.setAttribute('aPhase', new BufferAttribute(aPhase, 1))
    ag.setAttribute('aB', new BufferAttribute(aB, 1))
    ag.setIndex(new BufferAttribute(idx, 1))
    const am = new ShaderMaterial({
      vertexShader: ARC_VERT,
      fragmentShader: ARC_FRAG,
      uniforms: { uTime: timeUniform, uColor: cyanUniform },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    const lines = new LineSegments(ag, am)
    lines.renderOrder = 3
    lines.frustumCulled = false
    dataGroup.add(lines)
    dataDisposables.push(ag, am)

    // travelling heads
    headPos = new Float32Array(na * 3)
    headSize = new Float32Array(na)
    headGeo = new BufferGeometry()
    headGeo.setAttribute('position', new BufferAttribute(headPos, 3))
    headGeo.setAttribute('aSize', new BufferAttribute(headSize, 1))
    const hm = new ShaderMaterial({
      vertexShader: HEAD_VERT,
      fragmentShader: HEAD_FRAG,
      uniforms: { uPx: pxUniform, uColor: cyanUniform },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    })
    const heads = new Points(headGeo, hm)
    heads.renderOrder = 5
    heads.frustumCulled = false
    dataGroup.add(heads)
    dataDisposables.push(headGeo, hm)

    // labels for the five largest places
    const top = [...geo].sort((p, q) => q.sent - p.sent).slice(0, LABELS)
    tags = top.map((g) => {
      return makeLabel(
        labelRoot,
        g.label.toUpperCase(),
        `SENT ${fmt(g.sent)} · REPLIED ${fmt(g.replied)}`,
        false,
        toVec(g.lat, g.lon, 1.004, new Vector3()),
      )
    })
  }

  // focus mark
  const focusGroup = new Group()
  focusGroup.visible = false
  globe.add(focusGroup)
  const ringPts: number[] = []
  for (let i = 0; i < 72; i++) ringPts.push(Math.cos((i / 72) * 6.2832) * 0.045, Math.sin((i / 72) * 6.2832) * 0.045, 0)
  const ringMat = own(new LineBasicMaterial({ color: amber, transparent: true, opacity: 0.9, depthWrite: false }))
  const ring = new LineLoop(
    own(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array(ringPts), 3))),
    ringMat,
  )
  const ring2 = new LineLoop(ring.geometry, ringMat.clone())
  own(ring2.material as LineBasicMaterial)
  ring.renderOrder = ring2.renderOrder = 6
  const dotGeo = own(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0]), 3)))
  const dotMat = own(
    new ShaderMaterial({
      vertexShader: HEAD_VERT,
      fragmentShader: HEAD_FRAG,
      uniforms: { uPx: pxUniform, uColor: { value: amber } },
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  )
  dotGeo.setAttribute('aSize', new BufferAttribute(new Float32Array([12]), 1))
  const dot = new Points(dotGeo, dotMat)
  dot.renderOrder = 6
  const pinGeo = own(new BufferGeometry().setAttribute('position', new BufferAttribute(new Float32Array([0, 0, 0, 0, 0, 0.13]), 3)))
  const pin = new LineSegments(pinGeo, own(new LineBasicMaterial({ color: amber, transparent: true, opacity: 0.8, depthWrite: false })))
  pin.renderOrder = 6
  focusGroup.add(ring, ring2, dot, pin)
  const focusNormal = new Vector3()
  const focusTop = new Vector3()
  let focusTag: Tag | null = null
  let focusKey = ''
  let focusSpec: NonNullable<Focus> | null = null
  const dataRef: { geo: GeoPoint[] } = { geo: [] }
  const focusSub = (f: NonNullable<Focus>) => {
    const near = dataRef.geo.find((g) => Math.abs(g.lat - f.lat) < 4 && Math.abs(g.lon - f.lon) < 4)
    return near
      ? `SENT ${fmt(near.sent)} · REPLIED ${fmt(near.replied)}`
      : `${Math.abs(f.lat).toFixed(2)}° ${f.lat >= 0 ? 'N' : 'S'}  ${Math.abs(f.lon).toFixed(2)}° ${f.lon >= 0 ? 'E' : 'W'}`
  }

  // state
  let yaw = -45 * RAD // facing lon 45 at start
  let pitch = 28 * RAD
  let yawV = 0
  let pitchV = 0
  let dragging = false
  let anim: { t: number; y0: number; p0: number; y1: number; p1: number } | null = null
  let holdFocus = false
  let w = 1
  let h = 1
  let rPx = 100

  const resize = () => {
    w = Math.max(1, host.clientWidth)
    h = Math.max(1, host.clientHeight)
    renderer.setSize(w, h, false)
    cv.style.width = w + 'px'
    cv.style.height = h + 'px'
    camera.aspect = w / h
    rPx = 0.39 * Math.min(w, h)
    const t = Math.tan((FOV * RAD) / 2)
    const d0 = (R * h) / (2 * rPx * t)
    const dist = Math.sqrt(R * R + d0 * d0)
    camera.position.set(0, 0, dist)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    camUniform.value.copy(camera.position)
    // the halo cut-off follows the camera: the limb sits where the view ray is tangent
    const cmax = Math.sqrt(Math.max(0.01, 1 - (R / HALO_R) ** 2)) * 0.95
    ;((halo.material as ShaderMaterial).uniforms.uMax as { value: number }).value = cmax
  }

  const rot = () => {
    globe.rotation.set(pitch, yaw, 0, 'XYZ')
    globe.updateMatrixWorld()
  }

  const setFocus = (f: Focus) => {
    const key = f ? `${f.lat}|${f.lon}|${f.label}` : ''
    if (key === focusKey) return
    focusKey = key
    focusTag?.el.remove()
    focusTag = null
    focusSpec = null
    if (!f) {
      focusGroup.visible = false
      holdFocus = false
      anim = null
      return
    }
    focusGroup.visible = true
    holdFocus = true
    toVec(f.lat, f.lon, 1.004, focusNormal)
    focusGroup.position.copy(focusNormal)
    focusGroup.quaternion.setFromUnitVectors(new Vector3(0, 0, 1), focusNormal.clone().normalize())
    focusTop.copy(focusNormal).normalize().multiplyScalar(1.004 + 0.13)
    focusSpec = f
    focusTag = makeLabel(labelRoot, f.label.toUpperCase(), focusSub(f), true, focusTop)
    const y1 = -f.lon * RAD
    const p1 = Math.max(-1.2, Math.min(1.2, f.lat * RAD * 0.9))
    if (reduced) {
      yaw = y1
      pitch = p1
      anim = null
    } else {
      anim = { t: 0, y0: yaw, p0: pitch, y1: yaw + wrapPi(y1 - yaw), p1 }
    }
    yawV = pitchV = 0
  }

  // input: drag with inertia
  let lastX = 0
  let lastY = 0
  let lastT = 0
  const onDown = (e: PointerEvent) => {
    dragging = true
    anim = null
    yawV = pitchV = 0
    lastX = e.clientX
    lastY = e.clientY
    lastT = performance.now()
    cv.setPointerCapture(e.pointerId)
    cv.classList.add('is-drag')
  }
  const onMove = (e: PointerEvent) => {
    if (!dragging) return
    const now = performance.now()
    const dt = Math.max(1, now - lastT) / 1000
    const k = 1 / rPx
    const dy = (e.clientX - lastX) * k
    const dp = (e.clientY - lastY) * k
    yaw += dy
    pitch = Math.max(-1.3, Math.min(1.3, pitch + dp))
    yawV = 0.6 * yawV + 0.4 * (dy / dt)
    pitchV = 0.6 * pitchV + 0.4 * (dp / dt)
    lastX = e.clientX
    lastY = e.clientY
    lastT = now
  }
  const onUp = (e: PointerEvent) => {
    if (!dragging) return
    dragging = false
    if (performance.now() - lastT > 90) yawV = pitchV = 0
    cv.classList.remove('is-drag')
    if (cv.hasPointerCapture(e.pointerId)) cv.releasePointerCapture(e.pointerId)
  }
  cv.addEventListener('pointerdown', onDown)
  cv.addEventListener('pointermove', onMove)
  cv.addEventListener('pointerup', onUp)
  cv.addEventListener('pointercancel', onUp)

  // projection of labels (no allocation per frame: two scratch vectors)
  const wp = new Vector3()
  const sp = new Vector3()
  const rx0 = new Float32Array(8)
  const rx1 = new Float32Array(8)
  const ry0 = new Float32Array(8)
  const ry1 = new Float32Array(8)
  let placed = 0
  const fits = (x: number, y: number, side: number, rise: number, tw: number) => {
    const x0 = Math.round(rise * 0.7) + 4
    const a0 = side > 0 ? x + x0 : x - x0 - tw
    const a1 = a0 + tw
    const b1 = y - rise - 5
    const b0 = b1 - TEXT_H - 4
    if (a0 < 4 || a1 > w - 4 || b0 < 4) return false
    for (let k = 0; k < placed; k++) if (a0 < rx1[k] + 6 && a1 > rx0[k] - 6 && b0 < ry1[k] && b1 > ry0[k]) return false
    rx0[placed] = a0
    rx1[placed] = a1
    ry0[placed] = b0
    ry1[placed] = b1
    placed++
    return true
  }
  // Project one label; when it is on the near side, find a side and a rise where it does not cover another.
  const place = (t: Tag) => {
    wp.copy(t.pos).applyMatrix4(globe.matrixWorld)
    const f = wp.dot(sp.copy(camera.position).sub(wp)) / (wp.length() * sp.length())
    sp.copy(wp).project(camera)
    const x = (sp.x * 0.5 + 0.5) * w
    const y = (-sp.y * 0.5 + 0.5) * h
    const show = f > 0.16
    if (show !== t.shown) {
      t.shown = show
      t.el.classList.toggle('is-on', show)
    }
    if (!show) return
    if (!t.tw) t.tw = Math.ceil(t.box.offsetWidth) || 120
    const pref = t.side || (x >= w / 2 ? 1 : -1)
    let bs = pref
    let br = t.rise || 24
    if (!fits(x, y, bs, br, t.tw)) {
      let ok = false
      for (let r = 24; r <= 96 && !ok; r += 24)
        for (let s = 0; s < 2 && !ok; s++) {
          const sd = s ? -pref : pref
          if (fits(x, y, sd, r, t.tw)) {
            bs = sd
            br = r
            ok = true
          }
        }
      if (!ok) {
        bs = pref
        br = 24
        fits(x, y, bs, br, t.tw)
      }
    }
    if (bs !== t.side || br !== t.rise) shapeLabel(t, bs, br)
    t.el.style.transform = `translate3d(${x.toFixed(1)}px,${y.toFixed(1)}px,0)`
  }

  // loop
  let raf = 0
  let last = 0
  const frame = (nowMs: number) => {
    raf = requestAnimationFrame(frame)
    const dt = Math.min(0.05, last ? (nowMs - last) / 1000 : 0.016)
    last = nowMs
    if (!reduced) timeUniform.value += dt
    else timeUniform.value = 8
    if (anim) {
      anim.t = Math.min(1, anim.t + dt / 1.2)
      const e = ease(anim.t)
      yaw = anim.y0 + (anim.y1 - anim.y0) * e
      pitch = anim.p0 + (anim.p1 - anim.p0) * e
      if (anim.t >= 1) anim = null
    } else if (!dragging) {
      yaw += yawV * dt
      pitch = Math.max(-1.3, Math.min(1.3, pitch + pitchV * dt))
      const damp = Math.exp(-dt * 2.6)
      yawV *= damp
      pitchV *= damp
      if (!reduced && !holdFocus) {
        // idle spin eases in once the inertia has died down; pitch drifts back to a gentle tilt
        const spin = 0.07 * (1 - Math.min(1, Math.abs(yawV) / 0.4))
        yaw += spin * dt
        pitch += (0.42 - pitch) * Math.min(1, dt * 0.35)
      }
    }
    rot()
    if (focusGroup.visible) {
      const s = reduced ? 1 : (timeUniform.value * 0.9) % 1
      ring.scale.setScalar(0.7 + s * 1.1)
      ;(ring.material as LineBasicMaterial).opacity = 0.9 * (1 - s) + (reduced ? 0.5 : 0.05)
      ring2.scale.setScalar(0.62)
    }
    if (headGeo && headPos && headSize) {
      const tm = timeUniform.value
      for (let k = 0; k < arcs.length; k++) {
        const ar = arcs[k]
        const since = tm - ar.start - 1.6
        let sz = 0
        if (since > 0 && !reduced) {
          const p = (since * 0.2 + ar.phase) % 1
          const f = p * ARC_SEGS
          const i = Math.min(ARC_SEGS - 1, Math.floor(f))
          const fr = f - i
          for (let c = 0; c < 3; c++) headPos[k * 3 + c] = ar.pts[i * 3 + c] * (1 - fr) + ar.pts[(i + 1) * 3 + c] * fr
          sz = 5 * Math.sin(Math.PI * p) ** 0.5
        }
        headSize[k] = sz
      }
      ;(headGeo.attributes.position as BufferAttribute).needsUpdate = true
      ;(headGeo.attributes.aSize as BufferAttribute).needsUpdate = true
    }
    placed = 0
    if (focusTag) place(focusTag)
    for (let i = 0; i < tags.length; i++) place(tags[i])
    renderer.render(scene, camera)
  }
  const start = () => {
    if (!raf) {
      last = 0
      raf = requestAnimationFrame(frame)
    }
  }
  const stop = () => {
    cancelAnimationFrame(raf)
    raf = 0
  }
  const onVis = () => (document.hidden ? stop() : start())
  document.addEventListener('visibilitychange', onVis)

  const ro = new ResizeObserver(resize)
  ro.observe(host)
  resize()
  rot()
  if (!document.hidden) start()

  return {
    setData(d: Datasets | null) {
      dataRef.geo = d?.geo ?? []
      setData(d)
      const sub = focusTag?.el.querySelector('span')
      if (sub && focusSpec) sub.textContent = focusSub(focusSpec)
    },
    setFocus,
    dispose() {
      stop()
      document.removeEventListener('visibilitychange', onVis)
      ro.disconnect()
      cv.removeEventListener('pointerdown', onDown)
      cv.removeEventListener('pointermove', onMove)
      cv.removeEventListener('pointerup', onUp)
      cv.removeEventListener('pointercancel', onUp)
      clearData()
      focusTag?.el.remove()
      ;(ring2.material as LineBasicMaterial).dispose()
      disposables.forEach((d) => d.dispose())
      renderer.dispose()
      cv.remove()
    },
  }
}

/* ---------- component ---------- */

export default function Scene({ data, spec }: SceneProps) {
  const hostRef = useRef<HTMLDivElement>(null)
  const labelsRef = useRef<HTMLDivElement>(null)
  const apiRef = useRef<ReturnType<typeof createGlobe> | null>(null)

  useEffect(() => {
    const host = hostRef.current
    const labels = labelsRef.current
    if (!host || !labels) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let api: ReturnType<typeof createGlobe>
    try {
      api = createGlobe(host, labels, reduced)
    } catch {
      return // no WebGL: the stage stays empty rather than breaking the page
    }
    apiRef.current = api
    return () => {
      api.dispose()
      apiRef.current = null
    }
  }, [])

  useEffect(() => {
    apiRef.current?.setData(data)
  }, [data])

  const f = spec.focus
  const lat = f?.lat
  const lon = f?.lon
  const label = f?.label
  useEffect(() => {
    apiRef.current?.setFocus(lat === undefined || lon === undefined ? undefined : { lat, lon, label: label ?? '' })
  }, [lat, lon, label, data])

  return (
    <div className="jv-globe" role="img" aria-label="Globe of outreach: where emails went and replies came from">
      <div className="jv-globe-host" ref={hostRef} />
      <div className="jv-globe-labels" ref={labelsRef} />
    </div>
  )
}
