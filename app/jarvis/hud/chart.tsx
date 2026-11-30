'use client'
// Charts: ECharts drawn as HUD instruments. Thin glowing lines, fading fills,
// mono tick labels, no legends boxes or tooltips. echarts loads lazily on first
// mount, so importing this file (for chartOption or hudBase) stays cheap and is
// safe on the server.
import { useEffect, useRef } from 'react'
import type { ECharts } from 'echarts/core'
import type { ChartBlock, HudChartProps } from '../lib/contracts'
import './chart.css'

type Opt = Record<string, unknown>

/* ---------- Tokens ---------- */

const FALLBACK = {
  cyan: '#6fe3ff',
  dim: '#2b93b8',
  amber: '#ffb24a',
  ok: '#5ef2b0',
  text: '#dff6ff',
  text2: '#86b9cc',
  text3: '#4d7486',
  bg: '#03060a',
  mono: 'ui-monospace, monospace',
}

/** The token colors, read from the page when there is one (canvas cannot use var()). */
export function hudColors() {
  const c = { ...FALLBACK, line: 'rgba(111,227,255,0.34)', faint: 'rgba(111,227,255,0.12)' }
  if (typeof document === 'undefined') return c
  const el = document.querySelector('.jv') ?? document.documentElement
  const s = getComputedStyle(el)
  const get = (name: string, fb: string) => s.getPropertyValue(name).trim() || fb
  return {
    cyan: get('--jv-cyan', c.cyan),
    dim: get('--jv-cyan-dim', c.dim),
    amber: get('--jv-amber', c.amber),
    ok: get('--jv-ok', c.ok),
    text: get('--jv-text', c.text),
    text2: get('--jv-text-2', c.text2),
    text3: get('--jv-text-3', c.text3),
    bg: get('--jv-bg', c.bg),
    mono: get('--jv-mono', c.mono),
    line: get('--jv-line', c.line),
    faint: get('--jv-line-faint', c.faint),
  }
}

/** "#6fe3ff" + 0.4 -> "rgba(111,227,255,0.4)". Other formats pass through. */
function alpha(color: string, a: number) {
  const m = /^#([0-9a-f]{6})$/i.exec(color.trim())
  if (!m) return color
  const n = parseInt(m[1], 16)
  return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`
}

const still = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Vertical fade: `top` at the first stop to nothing at the bottom. */
const fade = (color: string, top: number) => ({
  type: 'linear',
  x: 0,
  y: 0,
  x2: 0,
  y2: 1,
  colorStops: [
    { offset: 0, color: alpha(color, top) },
    { offset: 1, color: alpha(color, 0) },
  ],
})

/* ---------- Shared theme ---------- */

/** The shared base for any HUD chart: a fresh object every call. Spread it and extend it.
    Axis looks (thin line, no ticks, dashed faint split lines, mono labels) come from the
    'hud' theme that HudChart registers, so a caller's own xAxis/yAxis already match;
    set `axisLabel: { show: true }` on a value axis to see its numbers. */
export function hudBase(): Opt {
  const c = hudColors()
  return {
    backgroundColor: 'transparent',
    color: [c.cyan, c.dim, alpha(c.cyan, 0.6), alpha(c.cyan, 0.42), alpha(c.cyan, 0.3), alpha(c.cyan, 0.2)],
    textStyle: { fontFamily: c.mono, fontSize: 9.5, color: c.text3 },
    animation: !still(),
    animationDuration: 1100,
    animationEasing: 'cubicOut',
    animationDelay: (i: number) => i * 40,
    animationDurationUpdate: 500,
    animationEasingUpdate: 'cubicOut',
    tooltip: { show: false },
    legend: { show: false },
    grid: { left: 10, right: 16, top: 24, bottom: 14, containLabel: true },
  }
}

function hudTheme() {
  const c = hudColors()
  const label = { color: c.text3, fontFamily: c.mono, fontSize: 9.5, hideOverlap: true }
  return {
    categoryAxis: {
      axisLine: { show: true, lineStyle: { color: c.line, width: 1 } },
      axisTick: { show: false },
      axisLabel: label,
      splitLine: { show: false },
    },
    valueAxis: {
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { ...label, show: false },
      splitLine: { show: true, lineStyle: { color: c.faint, type: [2, 4], width: 1 } },
      splitNumber: 3,
    },
    timeAxis: {
      axisLine: { show: true, lineStyle: { color: c.line } },
      axisTick: { show: false },
      axisLabel: label,
      splitLine: { show: false },
    },
  }
}

/* ---------- Blocks to options ---------- */

const fmt = (v: number, unit?: string) =>
  v.toLocaleString('en-US', { maximumFractionDigits: 1 }) + (unit && unit.length <= 2 ? unit : '')

const clip = (s: string, n: number) => (s.length > n ? s.slice(0, Math.max(2, n - 1)) + '…' : s)

function legendFor(b: ChartBlock, c: ReturnType<typeof hudColors>): Opt {
  if (!b.series2 || !b.legend) return { show: false }
  return {
    show: true,
    top: 0,
    right: 4,
    itemWidth: 10,
    itemHeight: 2,
    itemGap: 14,
    icon: 'rect',
    data: [b.legend[0], b.legend[1]],
    textStyle: { color: c.text2, fontFamily: c.mono, fontSize: 9.5 },
  }
}

function cartesian(b: ChartBlock): Opt {
  const c = hudColors()
  const pts = b.points
  const n = pts.length
  const vals = pts.map((p) => p.value)
  const max = Math.max(...vals)
  const two = !!b.series2 && b.series2.length > 0
  const names = b.legend ?? ['', '']
  const maxLen = 10 // hideOverlap thins the rest
  const labelOn = (i: number) => n <= 6 || i === n - 1 || vals[i] === max
  const label = {
    show: false,
    position: 'top',
    distance: 6,
    color: c.text,
    fontFamily: c.mono,
    fontSize: 10.5,
    formatter: (p: { value: number }) => fmt(p.value, b.unit),
  }
  const last = n - 1
  const main = vals.map((v, i) => {
    const item: Opt = { value: v, label: { show: labelOn(i) } }
    if (b.kind !== 'bar' && i === last)
      Object.assign(item, {
        symbol: 'circle',
        symbolSize: 7,
        itemStyle: { color: c.bg, borderColor: c.cyan, borderWidth: 1.5, shadowBlur: 8, shadowColor: c.cyan },
      })
    return item
  })

  const mk = (data: unknown, name: string, color: string, dim: boolean): Opt => {
    if (b.kind === 'bar')
      return {
        type: 'bar',
        name,
        data,
        barMaxWidth: two ? 12 : 22,
        barGap: '18%',
        itemStyle: {
          color: fade(color, dim ? 0.55 : 0.95),
          borderColor: color,
          borderWidth: 0,
          shadowBlur: dim ? 0 : 10,
          shadowColor: alpha(color, 0.4),
        },
        label: dim ? { show: false } : label,
        z: dim ? 2 : 3,
      }
    return {
      type: 'line',
      name,
      data,
      smooth: 0.2,
      symbol: 'none',
      lineStyle: { color, width: dim ? 1.1 : 1.6, shadowBlur: dim ? 0 : 9, shadowColor: alpha(color, 0.75), type: dim ? [4, 3] : 'solid' },
      itemStyle: { color },
      areaStyle: { color: fade(color, dim ? 0.08 : b.kind === 'area' ? 0.36 : 0.13) },
      label: dim ? { show: false } : label,
      z: dim ? 2 : 3,
    }
  }

  const series = [mk(main, names[0], c.cyan, false)]
  if (two) series.push(mk(b.series2, names[1], c.dim, true))
  return {
    ...hudBase(),
    legend: legendFor(b, c),
    grid: { left: 10, right: b.kind === 'bar' ? 12 : 20, top: two ? 36 : 26, bottom: 14, containLabel: true },
    xAxis: {
      type: 'category',
      data: pts.map((p) => p.label),
      boundaryGap: b.kind === 'bar',
      axisLabel: { color: c.text3, fontFamily: c.mono, fontSize: 9.5, hideOverlap: true, formatter: (v: string) => clip(v, maxLen) },
    },
    yAxis: { type: 'value', min: 0, max: (v: { max: number }) => v.max * 1.05 },
    series,
  }
}

function donut(b: ChartBlock): Opt {
  const c = hudColors()
  const steps = [1, 0.72, 0.54, 0.4, 0.3, 0.22, 0.16, 0.12]
  const total = b.points.reduce((s, p) => s + p.value, 0)
  const data = b.points.map((p, i) => ({
    name: p.label,
    value: p.value,
    itemStyle: { color: alpha(c.cyan, steps[Math.min(i, steps.length - 1)]) },
  }))
  const gap = b.points.length > 7 ? 3 : 7
  return {
    ...hudBase(),
    title: {
      text: fmt(total, b.unit),
      subtext: 'TOTAL',
      left: '31%',
      top: 'middle',
      textAlign: 'center',
      itemGap: 4,
      textStyle: { color: c.text, fontFamily: c.mono, fontSize: 17, fontWeight: 400 },
      subtextStyle: { color: c.text3, fontFamily: c.mono, fontSize: 9, letterSpacing: 1.4 },
    },
    legend: {
      show: true,
      orient: 'vertical',
      right: 0,
      top: 'middle',
      itemWidth: 6,
      itemHeight: 6,
      itemGap: gap,
      icon: 'circle',
      selectedMode: false,
      formatter: (name: string) => {
        const p = b.points.find((q) => q.label === name)
        return `{n|${clip(name, 11)}} {v|${p ? fmt(p.value, b.unit) : ''}}`
      },
      textStyle: {
        color: c.text2,
        fontFamily: c.mono,
        fontSize: 9.5,
        rich: { n: { color: c.text2, width: 74 }, v: { color: c.text, align: 'right' } },
      },
    },
    series: [
      {
        type: 'pie',
        radius: ['62%', '82%'],
        center: ['31%', '52%'],
        startAngle: 90,
        padAngle: 1.5,
        data,
        label: { show: false },
        labelLine: { show: false },
        itemStyle: { borderColor: c.bg, borderWidth: 2 },
        emphasis: { scale: false },
        animationType: 'expansion',
        animationDuration: 1200,
        animationDelay: (i: number) => i * 60,
      },
    ],
  }
}

function radar(b: ChartBlock): Opt {
  const c = hudColors()
  const vals = b.points.map((p) => p.value)
  const top = b.max ?? Math.max(...vals, ...(b.series2 ?? [0])) * 1.15
  const two = !!b.series2
  const names = b.legend ?? ['', '']
  const area = (color: string, a: number, w: number, glow: number) => ({
    lineStyle: { color, width: w, shadowBlur: glow, shadowColor: color },
    areaStyle: { color: alpha(color, a) },
    itemStyle: { color },
  })
  const data: Opt[] = [{ name: names[0], value: vals, ...area(c.cyan, 0.2, 1.6, 8) }]
  if (two) data.push({ name: names[1], value: b.series2, ...area(c.dim, 0.08, 1.1, 0) })
  return {
    ...hudBase(),
    legend: legendFor(b, c),
    radar: {
      center: ['50%', '57%'],
      radius: '58%',
      splitNumber: 3,
      indicator: b.points.map((p) => ({ name: clip(p.label, 9).toUpperCase(), max: top })),
      axisName: { color: c.text3, fontFamily: c.mono, fontSize: 9, letterSpacing: 0.6 },
      axisLine: { lineStyle: { color: c.faint } },
      splitLine: { lineStyle: { color: c.faint } },
      splitArea: { show: false },
      axisNameGap: 6,
    },
    series: [{ type: 'radar', symbol: 'circle', symbolSize: 3, data, animationDuration: 1200 }],
  }
}

function gauge(b: ChartBlock): Opt {
  const c = hudColors()
  const p = b.points[0]
  const max = b.max ?? 100
  return {
    ...hudBase(),
    series: [
      {
        type: 'gauge',
        min: 0,
        max,
        startAngle: 215,
        endAngle: -35,
        radius: '88%',
        center: ['50%', '57%'],
        splitNumber: 5,
        axisLine: { lineStyle: { width: 7, color: [[1, c.faint]] } },
        progress: {
          show: true,
          width: 7,
          itemStyle: { color: c.cyan, shadowBlur: 12, shadowColor: alpha(c.cyan, 0.8) },
        },
        pointer: {
          length: '58%',
          width: 3,
          offsetCenter: [0, 0],
          itemStyle: { color: c.cyan, shadowBlur: 8, shadowColor: c.cyan },
        },
        anchor: { show: true, size: 9, itemStyle: { color: c.bg, borderColor: c.cyan, borderWidth: 1.5 } },
        axisTick: { distance: -13, length: 3, lineStyle: { color: c.line, width: 1 } },
        splitLine: { distance: -15, length: 6, lineStyle: { color: c.line, width: 1 } },
        axisLabel: {
          distance: 20,
          color: c.text3,
          fontFamily: c.mono,
          fontSize: 9,
          formatter: (v: number) => (Number.isInteger(v) ? String(v) : v.toFixed(1)),
        },
        title: { show: true, offsetCenter: [0, '80%'], color: c.text3, fontFamily: c.mono, fontSize: 9.5, fontWeight: 400 },
        detail: {
          offsetCenter: [0, '50%'],
          color: c.text,
          fontFamily: c.mono,
          fontSize: 20,
          fontWeight: 400,
          formatter: (v: number) => fmt(v, b.unit),
        },
        data: [{ value: p.value, name: p.label.toUpperCase() }],
        animationDuration: 1600,
        animationEasing: 'cubicOut',
        animationDurationUpdate: 900,
      },
    ],
  }
}

function funnel(b: ChartBlock): Opt {
  const c = hudColors()
  const sorted = [...b.points].sort((x, y) => y.value - x.value)
  const steps = [0.55, 0.42, 0.32, 0.24, 0.17, 0.12, 0.09, 0.07]
  const data = sorted.map((p, i) => ({
    name: p.label,
    value: p.value,
    itemStyle: {
      color: alpha(c.cyan, steps[Math.min(i, steps.length - 1)]),
      borderColor: alpha(c.cyan, 0.8),
      borderWidth: 1,
      shadowBlur: 8,
      shadowColor: alpha(c.cyan, 0.35),
    },
  }))
  return {
    ...hudBase(),
    series: [
      {
        type: 'funnel',
        left: 2,
        top: 6,
        bottom: 6,
        width: '46%',
        min: 0,
        minSize: '30%',
        maxSize: '100%',
        sort: 'descending',
        gap: 3,
        data,
        label: {
          show: true,
          position: 'right',
          distance: 14,
          formatter: (p: { name: string; value: number }) => `{n|${clip(p.name, 12)}}{v|${fmt(p.value, b.unit)}}`,
          rich: {
            n: { color: c.text2, fontFamily: c.mono, fontSize: 9.5, width: 78 },
            v: { color: c.text, fontFamily: c.mono, fontSize: 10.5, width: 52, align: 'right' },
          },
        },
        labelLayout: { x: 150, align: 'left' },
        labelLine: { show: true, length: 12, lineStyle: { color: c.faint, width: 1 } },
        animationDuration: 1000,
        animationDelay: (i: number) => i * 90,
      },
    ],
  }
}

const ISO = /^\d{4}-\d{2}-\d{2}/

function heat(b: ChartBlock): Opt {
  const c = hudColors()
  const pts = b.points.filter((p) => ISO.test(p.label)).map((p) => ({ d: p.label.slice(0, 10), v: p.value }))
  pts.sort((x, y) => (x.d < y.d ? -1 : 1))
  const max = Math.max(1, b.max ?? Math.max(...pts.map((p) => p.v)))
  const total = pts.reduce((s, p) => s + p.v, 0)
  const first = pts[0]?.d ?? '2000-01-01'
  const week0 = new Date(first + 'T00:00:00').getDay()
  return {
    ...hudBase(),
    animationDelay: (i: number) => Math.floor((i + week0 - 1) / 7) * 38,
    visualMap: {
      show: false,
      min: 0,
      max,
      inRange: { color: [alpha(c.cyan, 0.05), alpha(c.dim, 0.5), alpha(c.cyan, 0.75), c.cyan] },
    },
    calendar: {
      range: [first, pts[pts.length - 1]?.d ?? first],
      left: 22,
      right: 4,
      top: 26,
      cellSize: ['auto', 12],
      orient: 'horizontal',
      splitLine: { show: false },
      itemStyle: { color: alpha(c.cyan, 0.05), borderColor: c.bg, borderWidth: 2 },
      yearLabel: { show: false },
      monthLabel: { color: c.text3, fontFamily: c.mono, fontSize: 9, nameMap: 'EN', margin: 8 },
      dayLabel: { firstDay: 1, color: c.text3, fontFamily: c.mono, fontSize: 8.5, nameMap: ['S', 'M', 'T', 'W', 'T', 'F', 'S'], margin: 8 },
    },
    graphic: [
      {
        type: 'text',
        left: 22,
        bottom: 2,
        style: { text: `${fmt(total, b.unit)} TOTAL   PEAK ${fmt(max, b.unit)}`, fill: c.text3, font: `9.5px ${c.mono}` },
      },
    ],
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data: pts.map((p) => [p.d, p.v]),
        itemStyle: { borderRadius: 1 },
        emphasis: { disabled: true },
        animationDuration: 600,
      },
    ],
  }
}

/** A chart block as an ECharts option in the HUD theme. */
export function chartOption(block: ChartBlock): Opt {
  const n = block.points.length
  if (n === 0) return hudBase()
  switch (block.kind) {
    case 'donut':
      return donut(block)
    case 'radar':
      return n < 3 ? cartesian({ ...block, kind: 'bar' }) : radar(block)
    case 'gauge':
      return gauge(block)
    case 'funnel':
      return funnel(block)
    case 'heat':
      return block.points.some((p) => ISO.test(p.label)) ? heat(block) : cartesian({ ...block, kind: 'bar' })
    default:
      return cartesian(block)
  }
}

/* ---------- The component ---------- */

type Echarts = typeof import('echarts/core')
let loading: Promise<Echarts> | null = null

function load(): Promise<Echarts> {
  loading ??= (async () => {
    const [core, charts, comps, rend] = await Promise.all([
      import('echarts/core'),
      import('echarts/charts'),
      import('echarts/components'),
      import('echarts/renderers'),
    ])
    core.use([
      charts.BarChart,
      charts.LineChart,
      charts.PieChart,
      charts.RadarChart,
      charts.GaugeChart,
      charts.FunnelChart,
      charts.HeatmapChart,
      charts.GraphChart,
      charts.ScatterChart,
      comps.GridComponent,
      comps.TitleComponent,
      comps.LegendComponent,
      comps.RadarComponent,
      comps.CalendarComponent,
      comps.VisualMapComponent,
      comps.GraphicComponent,
      comps.MarkLineComponent,
      comps.MarkPointComponent,
      comps.TooltipComponent,
      rend.CanvasRenderer,
    ])
    return core
  })()
  return loading
}

/** Mounts one ECharts instance in its box. It resizes with the box, redraws only when the
    option really changes (a re-render with the same option never replays the draw-in) and
    disposes on unmount. Give the box a height through `className` or `style`. */
export default function HudChart({ option, className, style, ariaLabel }: HudChartProps) {
  const box = useRef<HTMLDivElement>(null)
  const chart = useRef<ECharts | null>(null)
  const latest = useRef(option)
  const drawn = useRef('')
  const sig = JSON.stringify(option)
  useEffect(() => {
    latest.current = option
  })

  useEffect(() => {
    const el = box.current
    if (!el) return
    let dead = false
    let ro: ResizeObserver | undefined
    load().then((echarts) => {
      if (dead) return
      const make = () => {
        if (chart.current || el.clientWidth === 0 || el.clientHeight === 0) return
        echarts.registerTheme('hud', hudTheme())
        const c = echarts.init(el, 'hud', { renderer: 'canvas' })
        chart.current = c
        drawn.current = JSON.stringify(latest.current)
        c.setOption(latest.current as never)
      }
      make()
      ro = new ResizeObserver(() => {
        make()
        chart.current?.resize()
      })
      ro.observe(el)
    })
    return () => {
      dead = true
      ro?.disconnect()
      chart.current?.dispose()
      chart.current = null
    }
  }, [])

  useEffect(() => {
    const c = chart.current
    if (!c || sig === drawn.current) return
    drawn.current = sig
    c.setOption(latest.current as never, { notMerge: true })
  }, [sig])

  return <div ref={box} className={`jv-hc${className ? ' ' + className : ''}`} style={style} role="img" aria-label={ariaLabel} />
}
