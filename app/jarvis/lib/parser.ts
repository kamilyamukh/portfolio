import type { AskEvent, Block, SceneSpec } from './contracts'

// Turns the model's text stream into events: one `speech` per sentence, and
// `show` / `scene` / `remember` from the inline tags. Tags may be split across chunks.
// `validate` and `validateScene` are passed in (the route gives it `validateBlock` and `validateScene`) so this file
// imports nothing and loads under plain Node for its tests.

const OPEN = { '<show>': 'show', '<scene>': 'scene', '<remember>': 'remember' } as const
const CLOSE = { show: '</show>', scene: '</scene>', remember: '</remember>' } as const
const SENTENCE_END = /[.!?…]+(?=\s)/

export function createParser(emit: (e: AskEvent) => void, validate: (raw: unknown) => Block | null, validateScene: (raw: unknown) => SceneSpec | null = () => null) {
  let buf = ''
  let pend = ''
  let body = ''
  let mode: 'text' | 'show' | 'scene' | 'remember' = 'text'
  let nextId = 0

  const speak = (raw: string) => {
    const text = raw.replace(/[*#`<>]/g, '').replace(/\s+/g, ' ').trim()
    if (/[\p{L}\p{N}]/u.test(text)) emit({ type: 'speech', id: nextId++, text })
  }
  const drain = () => {
    for (let m = SENTENCE_END.exec(pend); m; m = SENTENCE_END.exec(pend)) {
      speak(pend.slice(0, m.index + m[0].length))
      pend = pend.slice(m.index + m[0].length)
    }
  }
  const flush = () => {
    speak(pend)
    pend = ''
  }
  const finish = () => {
    if (mode === 'show') {
      let block: Block | null = null
      try {
        block = validate(JSON.parse(body))
      } catch {
        // broken JSON: drop it
      }
      if (block) emit({ type: 'show', after: nextId - 1, block })
    } else if (mode === 'scene') {
      let scene: SceneSpec | null = null
      try {
        scene = validateScene(JSON.parse(body))
      } catch {
        // broken JSON: drop it
      }
      if (scene) emit({ type: 'scene', after: nextId - 1, scene })
    } else {
      const text = body.trim().slice(0, 200)
      if (text) emit({ type: 'remember', text })
    }
    mode = 'text'
    body = ''
  }

  function step(): boolean {
    if (mode !== 'text') {
      const close = CLOSE[mode]
      const at = buf.indexOf(close)
      if (at >= 0) {
        body += buf.slice(0, at)
        buf = buf.slice(at + close.length)
        finish()
        return true
      }
      // keep a possible partial closing tag in the buffer
      let keep = Math.min(close.length - 1, buf.length)
      while (keep > 0 && !close.startsWith(buf.slice(buf.length - keep))) keep--
      body += buf.slice(0, buf.length - keep)
      buf = buf.slice(buf.length - keep)
      return false
    }
    const lt = buf.indexOf('<')
    if (lt < 0) {
      pend += buf
      buf = ''
      drain()
      return false
    }
    pend += buf.slice(0, lt)
    buf = buf.slice(lt)
    drain()
    for (const [tag, kind] of Object.entries(OPEN)) {
      if (buf.startsWith(tag)) {
        flush()
        mode = kind
        buf = buf.slice(tag.length)
        return true
      }
    }
    if (Object.keys(OPEN).some((tag) => tag.startsWith(buf))) return false // maybe a tag split across chunks
    pend += '<' // not a tag; the '<' is stripped when spoken
    buf = buf.slice(1)
    return true
  }

  return {
    push(delta: string) {
      buf += delta
      while (step());
    },
    end() {
      if (mode === 'text') {
        pend += buf
        flush()
      } // an unclosed tag at the end is dropped
      buf = ''
    },
  }
}
