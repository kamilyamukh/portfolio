import type { Lang } from '../lib/contracts'

// Speech to text in the browser (Chrome's Web Speech API). Words appear while
// the key is held and the final text is ready the moment it is released, with
// no upload and no wait. It needs the language up front, so the page keeps a
// language switch. Where the API is missing `supported` is false and the page
// falls back to recording plus the /jarvis/api/listen route.
//
// Why not the server route alone: Fish Audio's transcriber took 1.3 to 2.8 s
// and read a short Russian phrase ("Че там, Джарвис?") as Polish (2026-11-11).

type Alternative = { transcript: string }
type Result = { isFinal: boolean; 0: Alternative }
type ResultEvent = { resultIndex: number; results: { length: number; [i: number]: Result } }
type Recognition = {
  lang: string
  continuous: boolean
  interimResults: boolean
  start(): void
  stop(): void
  abort(): void
  onresult: ((e: ResultEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
}
type RecognitionCtor = new () => Recognition

export interface Dictation {
  readonly supported: boolean
  /** Starts listening in `lang`; `onInterim` gets the text so far. */
  start(lang: Lang, onInterim: (text: string) => void): void
  /** Ends listening and resolves with the final text ('' when nothing was heard). */
  stop(): Promise<string>
  abort(): void
}

export function createDictation(): Dictation {
  const w = window as unknown as { SpeechRecognition?: RecognitionCtor; webkitSpeechRecognition?: RecognitionCtor }
  const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition
  let rec: Recognition | null = null
  let finals = ''
  let interim = ''
  let ended: (() => void) | null = null

  const text = () => (finals + interim).replace(/\s+/g, ' ').trim()

  return {
    supported: Boolean(Ctor),
    start(lang, onInterim) {
      if (!Ctor) return
      rec?.abort()
      finals = ''
      interim = ''
      const r = new Ctor()
      rec = r
      r.lang = lang === 'ru' ? 'ru-RU' : 'en-US'
      r.continuous = true
      r.interimResults = true
      r.onresult = (e) => {
        interim = ''
        for (let i = e.resultIndex; i < e.results.length; i++) {
          const res = e.results[i]
          if (res.isFinal) finals += res[0].transcript + ' '
          else interim += res[0].transcript
        }
        onInterim(text())
      }
      // "no-speech" and "aborted" are ordinary endings; the caller sees ''.
      r.onerror = () => {}
      r.onend = () => {
        if (rec === r) rec = null
        ended?.()
        ended = null
      }
      try {
        r.start()
      } catch {
        rec = null
      }
    },
    stop() {
      const r = rec
      if (!r) return Promise.resolve(text())
      return new Promise<string>((resolve) => {
        // The recognizer finalizes the last words after stop(); do not wait
        // longer than this for it.
        const timer = setTimeout(() => {
          ended = null
          resolve(text())
        }, 600)
        ended = () => {
          clearTimeout(timer)
          resolve(text())
        }
        r.stop()
      })
    },
    abort() {
      ended = null
      rec?.abort()
      rec = null
    },
  }
}
