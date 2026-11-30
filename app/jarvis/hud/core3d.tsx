'use client'
import { useEffect, useRef, useSyncExternalStore } from 'react'
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  LinearSRGBColorSpace,
  Line,
  LineLoop,
  LineSegments,
  Mesh,
  Object3D,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three'
import type { CoreProps, CoreState } from '../lib/contracts'
import Core2D from './core'
import './core3d.css'

// Anatomy: a shell of fine points and a loose volume inside it, three thin tilted
// rings (arcs, ticks, dots), a voice ring that carries the level around the
// equator, and a soft inner glow. Everything that moves per point runs in the
// vertex shader, so a frame costs a few uniforms and one 192-point buffer.

type Look = { bright: number; spin: number; drift: number; amp: number; push: number; glow: number; sweep: number; amber: number; voice: number; ring: number }
const LOOK: Record<CoreState, Look> = {
  idle: { bright: 0.55, spin: 0.12, drift: 0.5, amp: 0.15, push: 0, glow: 0.4, sweep: 0, amber: 0, voice: 0.14, ring: 0.5 },
  listening: { bright: 0.85, spin: 0.3, drift: 0.7, amp: 1, push: -0.06, glow: 0.55, sweep: 0, amber: 0, voice: 1, ring: 0.9 },
  thinking: { bright: 0.9, spin: 1.5, drift: 1, amp: 0.1, push: 0, glow: 0.6, sweep: 1, amber: 0, voice: 0.08, ring: 3.2 },
  speaking: { bright: 1, spin: 0.4, drift: 0.7, amp: 1, push: 0.08, glow: 1, sweep: 0, amber: 0, voice: 1, ring: 0.9 },
  error: { bright: 0.6, spin: 0, drift: 0, amp: 0, push: 0, glow: 0.22, sweep: 0, amber: 1, voice: 0, ring: 0 },
}
const TAU = Math.PI * 2
const HIST = 48
const VOICE_N = 192
const SHELL = 4600
const VOLUME = 2400
const DOCK_FRAC = 0.3
const DIST = 5.6
const FOV = 32

const PT_VERT = /* glsl */ `
attribute vec4 aR;
uniform float uTime, uLevel, uAmp, uPush, uPx, uSize, uBright, uSweep, uSweepA, uDist;
varying float vB;
void main() {
  vec3 p = position;
  float r = length(p);
  vec3 d = p / r;
  float shell = aR.z;
  float wave = 0.05 * sin(d.y * 6.0 - uTime * 5.0) + 0.035 * sin(d.x * 7.0 + d.z * 5.0 + uTime * 3.7) + 0.025 * sin(d.z * 9.0 - d.y * 4.0 + uTime * 6.3);
  float k = uLevel * uAmp;
  float disp = k * wave * (0.45 + 0.55 * shell) + uLevel * uPush * 0.7 * (0.5 + 0.5 * shell) + k * 0.05 * (aR.w - 0.5);
  float breath = 0.022 * sin(uTime * 0.9 + aR.y * 0.4) * (1.0 + 0.8 * (1.0 - shell));
  vec3 q = d * r * (1.0 + disp + breath);
  vec4 mv = modelViewMatrix * vec4(q, 1.0);
  float f = smoothstep(-1.25, 1.25, mv.z + uDist);
  float tw = 0.72 + 0.28 * sin(uTime * (0.5 + aR.x * 1.6) + aR.y * 6.2831);
  float a = atan(d.z, d.x);
  float dl = mod(uSweepA - a, 6.2831853);
  float trail = uSweep * exp(-dl * 1.5);
  vB = (mix(0.3, 1.0, f * f) * (0.22 + 0.78 * shell) * tw + trail * 1.6) * uBright;
  gl_PointSize = max(1.2, uPx * uSize * (0.55 + 1.0 * aR.x * aR.x) * (0.7 + 0.6 * f) * (1.0 + trail * 0.8) / -mv.z);
  gl_Position = projectionMatrix * mv;
}`
const PT_FRAG = /* glsl */ `
uniform vec3 uColA, uColB;
varying float vB;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = 1.0 - smoothstep(0.0, 1.0, d);
  a *= a;
  vec3 c = mix(uColB, uColA, clamp(vB, 0.0, 1.0));
  gl_FragColor = vec4(c, a * clamp(vB, 0.0, 1.5) * 1.5);
}`
const RING_VERT = /* glsl */ `
attribute float aAng;
uniform float uDist, uSweep, uSweepA, uTrail;
varying float vF, vT;
void main() {
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vF = smoothstep(-1.5, 1.5, mv.z + uDist);
  vT = uSweep * uTrail * exp(-mod(uSweepA - aAng, 6.2831853) * 1.3);
  gl_Position = projectionMatrix * mv;
}`
const RING_FRAG = /* glsl */ `
uniform vec3 uColA;
uniform float uAlpha, uBright;
varying float vF, vT;
void main() {
  gl_FragColor = vec4(uColA, (uAlpha * 1.5 * mix(0.12, 1.0, vF) * (0.5 + 0.5 * uBright) + vT * 0.9));
}`
const GLOW_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`
const GLOW_FRAG = /* glsl */ `
uniform vec3 uColA;
uniform float uGlow, uLevel;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float core = exp(-r * r * 12.0) * (0.5 + 0.9 * uLevel);
  float halo = exp(-r * 3.2) * smoothstep(1.0, 0.55, r) * 0.2;
  float i = (core + halo) * uGlow * 0.4;
  gl_FragColor = vec4(uColA, i);
}`

function supports() {
  try {
    const g = document.createElement('canvas').getContext('webgl2')
    g?.getExtension('WEBGL_lose_context')?.loseContext() // release the probe's context
    return !!g
  } catch {
    return false
  }
}

function arcs(r: number, list: [number, number][], steps: number) {
  const pos: number[] = []
  const ang: number[] = []
  for (const [s, l] of list) {
    const n = Math.max(1, Math.round((l / TAU) * steps))
    for (let i = 0; i < n; i++) {
      for (const a of [s + (i / n) * l, s + ((i + 1) / n) * l]) {
        pos.push(Math.cos(a) * r, Math.sin(a) * r, 0)
        ang.push(((a % TAU) + TAU) % TAU)
      }
    }
  }
  return seg(pos, ang)
}
function ticks(r0: number, r1: number, count: number, major: number) {
  const pos: number[] = []
  const ang: number[] = []
  for (let i = 0; i < count; i++) {
    const a = (i / count) * TAU
    const r = i % major === 0 ? r1 + 0.03 : r1
    pos.push(Math.cos(a) * r0, Math.sin(a) * r0, 0, Math.cos(a) * r, Math.sin(a) * r, 0)
    ang.push(a, a)
  }
  return seg(pos, ang)
}
function seg(pos: number[], ang: number[]) {
  const g = new BufferGeometry()
  g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('aAng', new BufferAttribute(new Float32Array(ang), 1))
  return g
}

export default function Core3D(props: CoreProps) {
  const ok = useSyncExternalStore(
    () => () => {},
    supports,
    () => true,
  )
  return ok ? <Core3DGL {...props} /> : <Core2D {...props} />
}

function Core3DGL({ state, level, size, docked }: CoreProps) {
  const ref = useRef<HTMLDivElement>(null)
  const live = useRef({ state, level, docked: !!docked })
  useEffect(() => {
    live.current = { state, level, docked: !!docked }
  })
  const base = Math.max(400, size ?? 400)

  useEffect(() => {
    const box = ref.current
    if (!box) return
    // a fresh canvas per mount: forceContextLoss on cleanup would poison a reused one (StrictMode)
    const cv = document.createElement('canvas')
    cv.style.cssText = 'display:block;width:100%;height:100%'
    box.appendChild(cv)
    const renderer = new WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'high-performance' })
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    renderer.setPixelRatio(dpr)
    renderer.setSize(base, base, false)
    renderer.setClearColor(0x000000, 0)

    const cs = getComputedStyle(cv)
    const tok = (n: string, fb: string) => cs.getPropertyValue(n).trim() || fb
    const cyan = new Color().setStyle(tok('--jv-cyan', '#6fe3ff'), LinearSRGBColorSpace)
    const cyanDim = new Color().setStyle(tok('--jv-cyan-dim', '#2b93b8'), LinearSRGBColorSpace)
    const amber = new Color().setStyle(tok('--jv-amber', '#ffb24a'), LinearSRGBColorSpace)
    const amberDim = amber.clone().multiplyScalar(0.45)
    const tm = parseFloat(cs.getPropertyValue('--jv-t')) || 480
    const tau = tm / 3 / 1000
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches

    const scene = new Scene()
    const camera = new PerspectiveCamera(FOV, 1, 0.1, 20)
    camera.position.z = DIST
    const U = {
      uTime: { value: 0 },
      uColA: { value: new Color() },
      uColB: { value: new Color() },
      uDist: { value: DIST },
      uBright: { value: 0.5 },
      uLevel: { value: 0 },
      uAmp: { value: 0 },
      uPush: { value: 0 },
      uSweep: { value: 0 },
      uSweepA: { value: 0 },
      uPx: { value: (base * dpr * 0.5) / Math.tan((FOV * Math.PI) / 360) },
    }
    const add = { blending: AdditiveBlending, transparent: true, depthWrite: false, depthTest: false } as const

    // glow behind everything
    const glowMat = new ShaderMaterial({ ...add, vertexShader: GLOW_VERT, fragmentShader: GLOW_FRAG, uniforms: { uColA: U.uColA, uLevel: U.uLevel, uGlow: { value: 0.4 } } })
    const glow = new Mesh(new PlaneGeometry(3.3, 3.3), glowMat)
    glow.renderOrder = 0
    scene.add(glow)

    const core = new Object3D()
    scene.add(core)

    // particles: shell (fibonacci) and a loose volume, shuffled so a draw range thins both evenly
    const N = SHELL + VOLUME
    const order = Array.from({ length: N }, (_, i) => i)
    for (let i = N - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    const pos = new Float32Array(N * 3)
    const aR = new Float32Array(N * 4)
    const GA = Math.PI * (3 - Math.sqrt(5))
    for (let n = 0; n < N; n++) {
      const i = order[n]
      let x: number, y: number, z: number, shell: number
      if (i < SHELL) {
        y = 1 - ((i + 0.5) / SHELL) * 2
        const rr = Math.sqrt(1 - y * y)
        const th = i * GA
        const k = 1 + (Math.random() - 0.5) * 0.012
        x = Math.cos(th) * rr * k
        z = Math.sin(th) * rr * k
        y *= k
        shell = 1
      } else {
        const u = Math.random() * 2 - 1
        const th = Math.random() * TAU
        const rr = Math.sqrt(1 - u * u)
        const R = 0.18 + 0.78 * Math.cbrt(Math.random())
        x = Math.cos(th) * rr * R
        y = u * R
        z = Math.sin(th) * rr * R
        shell = 0
      }
      pos.set([x, y, z], n * 3)
      aR.set([Math.random(), Math.random(), shell, Math.random()], n * 4)
    }
    const pg = new BufferGeometry()
    pg.setAttribute('position', new BufferAttribute(pos, 3))
    pg.setAttribute('aR', new BufferAttribute(aR, 4))
    const pm = new ShaderMaterial({ ...add, vertexShader: PT_VERT, fragmentShader: PT_FRAG, uniforms: { ...U, uSize: { value: 0.0155 } } })
    const points = new Points(pg, pm)
    points.frustumCulled = false
    points.renderOrder = 1
    core.add(points)

    // rings
    const rings: { o: Object3D; dir: number }[] = []
    const ringMat = (alpha: number, trail: number) =>
      new ShaderMaterial({ ...add, vertexShader: RING_VERT, fragmentShader: RING_FRAG, uniforms: { ...U, uAlpha: { value: alpha }, uTrail: { value: trail } } })
    const addRing = (obj: Line | LineSegments, rx: number, rz: number, dir: number) => {
      const tilt = new Object3D()
      tilt.rotation.set(rx, 0, rz)
      obj.renderOrder = 2
      obj.frustumCulled = false
      tilt.add(obj)
      core.add(tilt)
      rings.push({ o: obj, dir })
    }
    const d2r = Math.PI / 180
    addRing(
      new LineSegments(
        arcs(1.28, [[0, 0.7], [0.9, 0.5], [1.55, 0.15], [1.8, 0.15], [2.1, 0.9], [3.2, 0.3], [3.65, 1.2], [5.05, 0.4], [5.6, 0.45]], 220),
        ringMat(0.7, 0),
      ),
      62 * d2r,
      20 * d2r,
      1,
    )
    addRing(new LineSegments(ticks(1.47, 1.5, 180, 15), ringMat(0.5, 1)), -30 * d2r, -34 * d2r, -0.6)
    addRing(new LineSegments(arcs(1.47, [[0, TAU]], 360), ringMat(0.16, 1)), -30 * d2r, -34 * d2r, -0.6)
    addRing(new LineSegments(arcs(1.14, Array.from({ length: 96 }, (_, i): [number, number] => [(i / 96) * TAU, 0.012]), 96), ringMat(0.75, 0)), 80 * d2r, -12 * d2r, -0.4)

    // voice ring: the level, carried around the equator
    const vg = new BufferGeometry()
    const vp = new Float32Array(VOICE_N * 3)
    vg.setAttribute('position', new BufferAttribute(vp, 3))
    vg.setAttribute('aAng', new BufferAttribute(new Float32Array(VOICE_N), 1))
    const voice = new LineLoop(vg, ringMat(0.85, 0))
    const vTilt = new Object3D()
    vTilt.rotation.set(64 * d2r, 0, 8 * d2r)
    voice.renderOrder = 2
    voice.frustumCulled = false
    vTilt.add(voice)
    core.add(vTilt)

    // eased state
    const cur = { ...LOOK[live.current.state], dock: live.current.docked ? 1 : 0 }
    const hist = new Float32Array(HIST)
    let lvl = 0
    let hAcc = 0
    let t = 0
    let ry = 0.5
    let sweepA = 0

    const draw = (dt: number, still: boolean) => {
      const { state: st, level, docked: dk } = live.current
      const tgt = LOOK[st]
      const k = still ? 1 : 1 - Math.exp(-dt / tau)
      for (const key of Object.keys(tgt) as (keyof Look)[]) cur[key] += (tgt[key] - cur[key]) * k
      cur.dock += ((dk ? 1 : 0) - cur.dock) * (still ? 1 : 1 - Math.exp(-dt / (tau * 2)))

      t += dt
      const raw = Math.max(0, Math.min(1, level()))
      lvl += (raw - lvl) * (raw > lvl ? 1 - Math.exp(-dt / 0.04) : 1 - Math.exp(-dt / 0.18))
      hAcc += dt
      while (hAcc > 0.028) {
        hAcc -= 0.028
        hist.copyWithin(1, 0)
        hist[0] = lvl
      }
      ry += cur.spin * dt
      sweepA = (sweepA + (1.2 + 4.5 * cur.sweep) * dt * (cur.sweep > 0.01 ? 1 : 0)) % TAU

      core.rotation.y = ry
      core.rotation.x = 0.2 * Math.sin(t * 0.21) * cur.drift + 0.12
      core.rotation.z = 0.07 * Math.sin(t * 0.17 + 1) * cur.drift
      camera.position.x = 0.09 * Math.sin(t * 0.13) * cur.drift
      camera.position.y = 0.06 * Math.sin(t * 0.11 + 2) * cur.drift
      camera.lookAt(0, 0, 0)
      for (const r of rings) r.o.rotation.z += cur.ring * r.dir * dt

      U.uTime.value = t
      U.uBright.value = cur.bright
      U.uLevel.value = lvl
      U.uAmp.value = cur.amp
      U.uPush.value = cur.push
      U.uSweep.value = cur.sweep
      U.uSweepA.value = sweepA
      U.uColA.value.lerpColors(cyan, amber, cur.amber)
      U.uColB.value.lerpColors(cyanDim, amberDim, cur.amber)
      glowMat.uniforms.uGlow.value = cur.glow
      glow.scale.setScalar(1 + 0.08 * lvl * cur.amp)
      pg.setDrawRange(0, Math.round(N * (1 - cur.dock * (1 - DOCK_FRAC))))
      pm.uniforms.uSize.value = 0.0155 * (1 + cur.dock * 0.5)

      // voice ring
      for (let i = 0; i < VOICE_N; i++) {
        const a = (i / VOICE_N) * TAU
        const m = Math.min(i, VOICE_N - i) / (VOICE_N / 2)
        const v = hist[Math.min(HIST - 1, Math.floor(m * HIST * 0.5))]
        const n = 0.5 + 0.5 * Math.sin(m * 21 + t * 2.1 + Math.sin(m * 7 + t))
        const idle = 0.003 + 0.003 * Math.sin(a * 3 - t * 0.8)
        const w = idle * cur.voice + cur.voice * v * (0.3 + 0.7 * n) * 0.09
        const r = 1.2 + w * (st === 'speaking' ? 0.8 : -0.2)
        vp[i * 3] = Math.cos(a) * r
        vp[i * 3 + 1] = Math.sin(a) * r
        vp[i * 3 + 2] = w * 0.6 * Math.sin(a * 5 + t * 2)
      }
      vg.attributes.position.needsUpdate = true

      renderer.render(scene, camera)
    }

    let stop: () => void
    if (reduced) {
      let last = ''
      let lastDock: boolean | undefined
      const still = () => {
        const s = live.current.state
        if (s === last && lastDock === live.current.docked) return
        last = s
        lastDock = live.current.docked
        for (let i = 0; i < HIST; i++) hist[i] = 0.55 + 0.35 * Math.sin(i * 0.5)
        lvl = 0.55
        t = 3
        ry = 0.5
        sweepA = 4.2
        draw(0.016, true)
      }
      still()
      const id = setInterval(still, 200)
      stop = () => clearInterval(id)
    } else {
      let raf = 0
      let prev = performance.now()
      const frame = (now: number) => {
        draw(Math.max(0, Math.min(0.05, (now - prev) / 1000)), false)
        prev = now
        raf = requestAnimationFrame(frame)
      }
      const start = () => {
        prev = performance.now()
        raf = requestAnimationFrame(frame)
      }
      const vis = () => {
        cancelAnimationFrame(raf)
        if (!document.hidden) start()
      }
      document.addEventListener('visibilitychange', vis)
      start()
      stop = () => {
        cancelAnimationFrame(raf)
        document.removeEventListener('visibilitychange', vis)
      }
    }

    return () => {
      stop()
      scene.traverse((o) => {
        const m = o as Mesh
        m.geometry?.dispose()
        ;(m.material as ShaderMaterial | undefined)?.dispose()
      })
      renderer.dispose()
      renderer.forceContextLoss()
      cv.remove()
    }
  }, [base])

  const px = size ?? (docked ? 132 : 'var(--jv-core)')
  return <div ref={ref} className="jv-core3d" role="img" aria-label={`Core, ${state}`} style={{ width: px, height: px }} />
}
