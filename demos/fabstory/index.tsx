'use client'

import type { CSSProperties } from 'react'
import { Icon as Iconify } from '@iconify/react/offline'
import focusIcon from '@iconify-icons/hugeicons/center-focus'
import { Bar, Check, Count, Stage, type Act } from '@/kit'
import '../look.css'
import './fabstory.css'

// FabStory AI in one scene: an analysis screen. A face exists only as landmark
// points (the jaw is already there), a scan line sweeps down it and the rest
// of the mesh draws in behind the line, then the symmetry axis and three
// proportion lines are laid over it, each one ticking its row in a readout
// beside it. Started from the stageshow gold `payout-flow` (a hero card and a
// card beside it, one pinned and bleeding off the bottom), with the two-card
// structure of `reko`. Plays once when it scrolls into view and holds.

type S = { n: number; live: boolean; scan: boolean; axis: boolean; axisOk: boolean; props: boolean; done: boolean }

// ---- The face: half of it is written down, the other half is its mirror ----
// Frontal, in a box 200 wide and 260 tall centered on the middle of the face.
// Proportions follow the classic thirds: hairline -120, brow -42, nose base
// 40, chin 118, so each third is about 80.
type P = readonly [number, number]
const L: Record<string, P[]> = {
  jaw: [[-30, -117], [-58, -104], [-78, -82], [-86, -52], [-86, -18], [-82, 16], [-72, 48], [-56, 78], [-36, 100], [-16, 112]],
  brow: [[-64, -36], [-50, -46], [-34, -48], [-18, -41]],
  eye: [[-54, -18], [-44, -25], [-30, -25], [-20, -17], [-30, -11], [-44, -11]],
  nose: [[-8, -6], [-18, 32], [-10, 40]],
  mouth: [[-26, 66], [-14, 60], [-6, 58], [-13, 74]],
  rest: [[-62, 12], [-50, 42], [-20, -98], [-46, -86], [-44, 68], [-18, 94]],
}
const C: Record<string, P[]> = {
  top: [[0, -120]],
  chin: [[0, 118]],
  nose: [[0, -34], [0, -10], [0, 12], [0, 30], [0, 40]],
  mouth: [[0, 49], [0, 59], [0, 77], [0, 92]],
  rest: [[0, -96], [0, -46]],
}
const mirror = (p: P): P => [-p[0], p[1]]

const pts: P[] = []
const id: Record<string, number[]> = {}
const add = (key: string, p: P) => {
  pts.push(p)
  ;(id[key] ||= []).push(pts.length - 1)
  return pts.length - 1
}
// Left and right indices are kept in step so every outline can mirror itself
const pair: Record<string, [number, number][]> = {}
for (const [k, list] of Object.entries(L)) {
  pair[k] = list.map((p) => [add(k, p), add(k, mirror(p))])
}
const mid: Record<string, number[]> = {}
for (const [k, list] of Object.entries(C)) mid[k] = list.map((p) => add('c' + k, p))

// The silhouette: top, right jaw down to the chin, left jaw back up
const silhouette = [mid.top[0], ...pair.jaw.map((p) => p[1]), mid.chin[0], ...[...pair.jaw].reverse().map((p) => p[0])]
const silhouetteSet = new Set(silhouette)
// The opening still: the jaw is drawn and counted (22), nothing is rolling
const START: S = { n: silhouetteSet.size, live: false, scan: false, axis: false, axisOk: false, props: false, done: false }

// Bowyer-Watson Delaunay: a mesh with believable, even triangles
function delaunay(points: P[]): [number, number, number][] {
  const n = points.length
  const all: P[] = [...points, [-1000, -1000], [1000, -1000], [0, 1500]]
  let tris: [number, number, number][] = [[n, n + 1, n + 2]]
  const circ = (t: [number, number, number]) => {
    const [a, b, c] = t.map((i) => all[i])
    const d = 2 * (a[0] * (b[1] - c[1]) + b[0] * (c[1] - a[1]) + c[0] * (a[1] - b[1]))
    const ux = ((a[0] ** 2 + a[1] ** 2) * (b[1] - c[1]) + (b[0] ** 2 + b[1] ** 2) * (c[1] - a[1]) + (c[0] ** 2 + c[1] ** 2) * (a[1] - b[1])) / d
    const uy = ((a[0] ** 2 + a[1] ** 2) * (c[0] - b[0]) + (b[0] ** 2 + b[1] ** 2) * (a[0] - c[0]) + (c[0] ** 2 + c[1] ** 2) * (b[0] - a[0])) / d
    return { x: ux, y: uy, r2: (a[0] - ux) ** 2 + (a[1] - uy) ** 2 }
  }
  for (let i = 0; i < n; i++) {
    const p = all[i]
    const bad = tris.filter((t) => {
      const c = circ(t)
      return (p[0] - c.x) ** 2 + (p[1] - c.y) ** 2 < c.r2 - 1e-9
    })
    const edges = new Map<string, [number, number]>()
    for (const t of bad) {
      for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as const) {
        const k = u < v ? `${u}-${v}` : `${v}-${u}`
        if (edges.has(k)) edges.delete(k)
        else edges.set(k, [u, v])
      }
    }
    tris = tris.filter((t) => !bad.includes(t))
    for (const [u, v] of edges.values()) tris.push([u, v, i])
  }
  return tris.filter((t) => t.every((i) => i < n))
}

// Where each point's mirror lives, so the mesh can be made exactly symmetric
const twin = new Map<number, number>()
for (const list of Object.values(pair)) for (const [l, r] of list) {
    twin.set(l, r)
    twin.set(r, l)
  }
for (const list of Object.values(mid)) for (const i of list) twin.set(i, i)

const edgeSet = new Map<string, [number, number]>()
const keyOf = (u: number, v: number): [string, [number, number]] => (u < v ? [`${u}-${v}`, [u, v]] : [`${v}-${u}`, [v, u]])
for (const t of delaunay(pts)) {
  for (const [u, v] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]] as const) {
    for (const [a, b] of [[u, v], [twin.get(u)!, twin.get(v)!]]) {
      const [k, e] = keyOf(a, b)
      const len = Math.hypot(pts[a][0] - pts[b][0], pts[a][1] - pts[b][1])
      if (len < 76) edgeSet.set(k, e)
    }
  }
}
const silhouetteEdges = new Set<string>()
for (let i = 0; i < silhouette.length; i++) silhouetteEdges.add(keyOf(silhouette[i], silhouette[(i + 1) % silhouette.length])[0])
const meshEdges = [...edgeSet.entries()].filter(([k]) => !silhouetteEdges.has(k)).map(([, e]) => e)

// Where the scan line is, 0 at the top of the box and 1 at its foot
const BOX_Y = -132
const BOX_H = 264
const frac = (y: number) => Math.min(1, Math.max(0, (y - BOX_Y) / BOX_H))
const SWEEP = 2400 // ms

const path = (idx: number[], close = false) => 'M' + idx.map((i) => pts[i].join(' ')).join('L') + (close ? 'Z' : '')
const eyeL = pair.eye.map((p) => p[0])
const eyeR = pair.eye.map((p) => p[1])
const outlines: { d: string; y: number }[] = [
  { d: path(eyeL, true), y: -20 },
  { d: path(eyeR, true), y: -20 },
  { d: path(pair.brow.map((p) => p[0])), y: -42 },
  { d: path(pair.brow.map((p) => p[1])), y: -42 },
  {
    d: path(
      [
        pair.mouth[0][0],
        pair.mouth[1][0],
        pair.mouth[2][0],
        mid.mouth[1],
        pair.mouth[2][1],
        pair.mouth[1][1],
        pair.mouth[0][1],
        pair.mouth[3][1],
        mid.mouth[2],
        pair.mouth[3][0],
      ],
      true,
    ),
    y: 66,
  },
  { d: path([...pair.nose.map((p) => p[0]).slice(1), mid.nose[4], ...pair.nose.map((p) => p[1]).slice(1).reverse()]), y: 36 },
]

// The three proportion lines, and the thirds they cut: lengths in the same units
const LINES = [-42, 40, 118]
// Named for the line each bar stands for, in the order they are drawn (top to bottom)
const LABELS = ['Brow line', 'Nose line', 'Chin line']


const script = async (a: Act<S>) => {
  await a.wait(1600)
  a.mark('scan')
  a.put({ scan: true, live: true }) // the line sweeps down, the mesh follows it
  // The count rolls once, over the sweep, and settles on the number of dots drawn
  await a.wait(300)
  a.put({ n: pts.length })
  await a.wait(SWEEP + 300)
  a.mark('axis')
  a.put({ axis: true }) // the symmetry axis draws from the top
  await a.wait(900)
  a.put({ axisOk: true })
  await a.wait(500)
  a.mark('props')
  a.put({ props: true }) // three lines, one after another, each with its bar
  await a.wait(1500)
  a.mark('done')
  a.put({ done: true })
  await a.wait(1800)
}

const dots = pts.length

export default function FabStory() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 616 }}
      initial={START}
      play="once"
      poster={{ n: dots, live: true, scan: true, axis: true, axisOk: true, props: true, done: true }}
      script={script}
      className="fig fs"
    >
      {(s) => (
        <>
          <section className="fs-scan" data-scan={s.scan || undefined}>
            <div className="fs-head">
              <span className="fs-mark">
                <Iconify icon={focusIcon} width={16} height={16} aria-hidden />
              </span>
              <span className="fs-strong">Face analysis</span>
              <Bar w={40} h={5} tone={2} />
            </div>
            <div className="fs-face">
              <svg viewBox={`-100 ${BOX_Y} 200 ${BOX_H}`} aria-hidden>
                <g className="fs-mesh">
                  {meshEdges.map(([u, v], i) => (
                    <line
                      key={i}
                      x1={pts[u][0]}
                      y1={pts[u][1]}
                      x2={pts[v][0]}
                      y2={pts[v][1]}
                      style={{ '--d': `${frac((pts[u][1] + pts[v][1]) / 2) * SWEEP}ms` } as CSSProperties}
                    />
                  ))}
                </g>
                <path className="fs-jaw" d={path(silhouette, true)} />
                <g className="fs-feat">
                  {outlines.map((o, i) => (
                    <path key={i} d={o.d} style={{ '--d': `${frac(o.y) * SWEEP}ms` } as CSSProperties} />
                  ))}
                </g>
                <g className="fs-pts">
                  {pts.map((p, i) => (
                    <circle
                      key={i}
                      cx={p[0]}
                      cy={p[1]}
                      r={1.9}
                      data-on={silhouetteSet.has(i) || undefined}
                      style={{ '--d': `${frac(p[1]) * SWEEP}ms` } as CSSProperties}
                    />
                  ))}
                </g>
                <line className="fs-axis" data-in={s.axis || undefined} x1={0} y1={-128} x2={0} y2={128} pathLength={1} />
                {LINES.map((y, i) => (
                  <line
                    key={y}
                    className="fs-third"
                    data-in={s.props || undefined}
                    x1={-98}
                    y1={y}
                    x2={98}
                    y2={y}
                    pathLength={1}
                    style={{ '--i': i } as CSSProperties}
                  />
                ))}
              </svg>
              <div className="fs-sweep" />
            </div>
          </section>

          <section className="fs-read">
            <div className="fs-block">
              <span className="fs-muted">Landmarks</span>
              <div className="fs-total">
                <span className="fs-total__still" data-off={s.live || undefined}>{silhouetteSet.size}</span>
                <span className="fs-total__live" data-on={s.live || undefined}>{s.live && <Count value={s.n} duration={SWEEP} />}</span>
              </div>
            </div>
            <div className="fs-row">
              <span>Symmetry axis</span>
              <Check on={s.axisOk} pending={s.axis && !s.axisOk} size={16} />
            </div>
            <div className="fs-block fs-block--props">
              <span className="fs-muted">Proportions</span>
              <div className="fs-bars">
                {LABELS.map((label, i) => (
                  <div key={label} className="fs-bar-row">
                    <span className="fs-bar-label">{label}</span>
                    <span className="fs-bar" data-in={s.props || undefined} style={{ '--i': i, '--w': '100%' } as CSSProperties} />
                  </div>
                ))}
              </div>
            </div>
            <div className="fs-status">
              <Check on={s.done} pending={!s.done && s.props} size={16} />
              <span className="fs-status__cell">
                <span className="fs-status__ph" data-off={s.done || undefined}>
                  <Bar w={72} h={5} tone={2} />
                </span>
                <span className="fs-status__label" data-on={s.done || undefined}>
                  Scan complete
                </span>
              </span>
            </div>
          </section>
        </>
      )}
    </Stage>
  )
}
