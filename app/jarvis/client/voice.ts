import { ACK_LINES, type Lang, type SpeakEvent, type Voice, type Word } from '../lib/contracts'

// Speech output. Each utterance streams from /jarvis/api/speak into a
// MediaSource on its own <audio> element, so sound starts with the first MP3
// chunk. Every say() starts fetching at once; playback is strictly in order,
// so the next sentence is already buffered when the current one ends.
// Browser only: nothing here runs at module load.

type Item = {
  id: number | null // null: an acknowledgement
  ctrl: AbortController
  audio: HTMLAudioElement
  ready: Promise<boolean> // first audio is buffered (false: nothing to play)
  words: Word[]
  url: string
  closed: boolean // all of its audio has been handed to the element
}

// Development only: the dev server copies these lines into its log, so a
// stall in a real browser can be read afterwards.
const log = (...a: unknown[]) => {
  if (process.env.NODE_ENV !== 'production') console.info('[jv voice]', ...a)
}

const b64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0))

/** Reads an SSE body, one parsed `data:` JSON message at a time. */
async function* sse(res: Response): AsyncGenerator<SpeakEvent> {
  const reader = res.body!.getReader()
  const dec = new TextDecoder()
  let buf = ''
  for (;;) {
    const { done, value } = await reader.read()
    if (done) return
    buf += dec.decode(value, { stream: true })
    let i: number
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const line = buf.slice(0, i).split('\n').find((l) => l.startsWith('data:'))
      buf = buf.slice(i + 2)
      if (line) yield JSON.parse(line.slice(5).trim())
    }
  }
}

export function createVoice(): Voice {
  let ctx: AudioContext | null = null
  let analyser: AnalyserNode | null = null
  let tbuf: Uint8Array<ArrayBuffer> | null = null
  let lv = 0
  let gen = 0 // bumped by stop(): runners of an older generation quit
  let running = false
  let queue: Item[] = []
  let startCb: (id: number) => void = () => {}
  let wordsCb: (id: number, words: Word[], index: number) => void = () => {}
  let idleCb: () => void = () => {}

  function graph() {
    if (!ctx) {
      ctx = new AudioContext()
      analyser = ctx.createAnalyser()
      analyser.fftSize = 512
      tbuf = new Uint8Array(analyser.fftSize)
      analyser.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return { ctx, analyser: analyser! }
  }

  function make(id: number | null, text: string, lang: Lang): Item {
    const g = graph()
    const audio = new Audio()
    audio.preload = 'auto'
    g.ctx.createMediaElementSource(audio).connect(g.analyser)
    const it: Item = { id, ctrl: new AbortController(), audio, ready: Promise.resolve(true), words: [], url: '', closed: id === null }
    if (id === null) {
      it.url = `/jarvis/api/ack?lang=${lang}&i=${Math.floor(Math.random() * ACK_LINES[lang].length)}`
      audio.src = it.url
    } else {
      let first: (ok: boolean) => void = () => {}
      it.ready = new Promise<boolean>((r) => (first = r))
      stream(it, text, lang, first).then(first, () => first(false))
    }
    return it
  }

  /** Feeds the utterance's audio element; calls `first(true)` when sound can start. */
  async function stream(it: Item, text: string, lang: Lang, first: (ok: boolean) => void): Promise<boolean> {
    const res = await fetch('/jarvis/api/speak', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ text, lang }),
      // A synthesis that never answers must not hold the queue for ever.
      signal: AbortSignal.any([it.ctrl.signal, AbortSignal.timeout(20_000)]),
    })
    if (!res.ok || !res.body) return false

    let ms: MediaSource | null = null
    let sb: SourceBuffer | null = null
    const parts: Uint8Array[] = [] // fallback: the whole utterance
    if (typeof MediaSource !== 'undefined' && MediaSource.isTypeSupported('audio/mpeg')) {
      ms = new MediaSource()
      it.url = URL.createObjectURL(ms)
      it.audio.src = it.url
      await new Promise((r) => ms!.addEventListener('sourceopen', r, { once: true }))
      sb = ms.addSourceBuffer('audio/mpeg')
    }
    const settled = () => (sb!.updating ? new Promise((r) => sb!.addEventListener('updateend', r, { once: true })) : 0)

    let got = false
    try {
      for await (const ev of sse(res)) {
        if (ev.type === 'audio') {
          const bytes = b64(ev.b64)
          if (sb) {
            await settled()
            sb.appendBuffer(bytes)
            if (!got) first(true)
          } else parts.push(bytes)
          got = true
        } else if (ev.type === 'words') it.words = ev.words
        else if (ev.type === 'end' || ev.type === 'error') break
      }
    } catch (e) {
      if (it.ctrl.signal.aborted) throw e
      // a mid-stream failure: play what arrived
    }
    if (sb && ms) {
      if (got && ms.readyState === 'open') {
        try {
          await settled()
          ms.endOfStream()
        } catch {
          // the element was released meanwhile, or the buffer refused to close
        }
      }
    } else if (got) {
      it.url = URL.createObjectURL(new Blob(parts as BlobPart[], { type: 'audio/mpeg' }))
      it.audio.src = it.url
    }
    it.closed = true
    return got
  }

  /** Resolves when `target` fires `ev`, or when the item is cut. */
  const until = (it: Item, target: EventTarget, ...evs: string[]) =>
    new Promise<void>((resolve) => {
      const done = () => {
        for (const e of evs) target.removeEventListener(e, done)
        it.ctrl.signal.removeEventListener('abort', done)
        resolve()
      }
      for (const e of evs) target.addEventListener(e, done)
      it.ctrl.signal.addEventListener('abort', done)
    })

  async function play(it: Item) {
    const slow = new Promise<boolean>((r) => setTimeout(() => r(false), 12_000)) // no sound in 12 s: skip it
    const ok = await Promise.race([it.ready, slow, until(it, it.ctrl.signal).then(() => false)])
    if (it.ctrl.signal.aborted) return
    if (!ok) return void (it.id !== null && startCb(it.id)) // failed: still announce, then skip
    try {
      await it.audio.play()
    } catch {
      return void (it.id !== null && startCb(it.id))
    }
    if (it.ctrl.signal.aborted) return
    if (it.id !== null) startCb(it.id)
    log('start', it.id)
    let last = -1
    // The element's own `ended` is not enough. MP3 fed through MediaSource can
    // stop a few frames short of its duration and never fire it, which froze
    // the whole queue on the owner's machine (2026-11-11). So the end is also
    // read from the clock: the audio is all in, playback sits at the end of
    // what was buffered and no longer moves. A stall anywhere else gets 3 s.
    let force: (how: string) => void = () => {}
    const forced = new Promise<string>((r) => (force = r))
    let seenAt = Date.now()
    let seenTime = -1
    const tick = setInterval(() => {
      const now = it.audio.currentTime
      if (now !== seenTime) {
        seenTime = now
        seenAt = Date.now()
      } else {
        const still = Date.now() - seenAt
        const b = it.audio.buffered
        const end = b.length ? b.end(b.length - 1) : 0
        if (it.closed && end > 0 && now >= end - 0.35 && still > 150) return force('end of audio')
        if (still > 3000) return force('stalled')
      }
      if (it.id === null) return
      const t = it.audio.currentTime
      let i = -1
      while (i + 1 < it.words.length && it.words[i + 1].start <= t) i++
      if (i !== last) {
        if (i >= 0) wordsCb(it.id, it.words, i)
        last = i
      }
    }, 30)
    const how = await Promise.race([until(it, it.audio, 'ended', 'error').then(() => 'ended'), forced])
    clearInterval(tick)
    log('end', it.id, how, it.audio.currentTime.toFixed(2))
  }

  async function run() {
    if (running) return
    running = true
    const g = gen
    while (queue.length && g === gen) {
      const it = queue[0]
      await play(it)
      if (g !== gen) return
      queue.shift()
      release(it)
    }
    if (g === gen) {
      running = false
      log('idle')
      idleCb()
    }
  }

  function release(it: Item) {
    it.ctrl.abort()
    it.audio.pause()
    it.audio.removeAttribute('src')
    it.audio.load()
    if (it.url.startsWith('blob:')) URL.revokeObjectURL(it.url)
  }

  return {
    say(id, text, lang) {
      queue.push(make(id, text, lang))
      void run()
    },
    ack(lang) {
      queue.push(make(null, '', lang))
      void run()
    },
    stop() {
      gen++
      running = false
      const old = queue
      queue = []
      old.forEach(release) // pause() is synchronous: sound stops at once
    },
    level() {
      if (!analyser || !tbuf) return 0
      analyser.getByteTimeDomainData(tbuf)
      let sum = 0
      for (const b of tbuf) sum += ((b - 128) / 128) ** 2
      const v = Math.min(1, Math.sqrt(sum / tbuf.length) * 3)
      lv = v > lv ? v : lv * 0.85 + v * 0.15
      return lv
    },
    onStart: (cb) => void (startCb = cb),
    onWords: (cb) => void (wordsCb = cb),
    onIdle: (cb) => void (idleCb = cb),
  }
}
