'use client'
// The page: a held key becomes a recording, a question, a streamed answer,
// speech, captions and panels. One AbortController and one turn number per
// turn; every async callback checks its turn before it touches state.
import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import dynamic from 'next/dynamic'
import Core from './hud/core'
import Panels from './hud/panels'
import Captions from './hud/captions'
import Ambient from './hud/ambient'
import Boot from './hud/boot'
import { createDictation } from './client/dictation'
import { createRecorder } from './client/recorder'
import { createVoice } from './client/voice'
import { ask } from './client/ask'
import { loadData } from './client/data'
import { createSfx } from './client/sfx'
import { addFact, clearMemory, loadMemory, markBrief, saveTurn } from './client/memory'
import { isBriefing } from './lib/prompt'
import type { AskEvent, Block, CoreProps, CoreState, Datasets, Lang, ListenResponse, Recorder, SceneName, SceneProps, SceneSpec, Sfx, SfxName, Voice, Word } from './lib/contracts'
import './jarvis.css'

// The canned acknowledgement plays only when nothing real has arrived by now.
// At 800 ms it fired just before most answers and delayed them by its own length.
const ACK_MS = 1800
const MIN_HOLD_MS = 250
const MAX_PANELS = 6
const FORGET = /^\s*(forget everything|забудь всё|забудь все)\W*$/i
const MSG = {
  mic: 'Microphone access is blocked. Press / to type instead.',
  silence: 'I did not hear anything. Hold Space and try again.',
  failed: 'The request failed. Try again.',
}
const NO_WORDS: { words: Word[]; index: number } = { words: [], index: 0 }
const LANG_KEY = 'jv_lang'
const LANG_EVENT = 'jv-lang'

// The language spoken into the microphone lives in local storage, so it is
// kept between visits; the page reads it as an external store (the server
// render and the first client render both say 'ru', so they agree).
const readLang = (): Lang => (localStorage.getItem(LANG_KEY) === 'en' ? 'en' : 'ru')
const subscribeLang = (cb: () => void) => {
  window.addEventListener(LANG_EVENT, cb)
  return () => window.removeEventListener(LANG_EVENT, cb)
}
const toggleLang = () => {
  localStorage.setItem(LANG_KEY, readLang() === 'ru' ? 'en' : 'ru')
  window.dispatchEvent(new Event(LANG_EVENT))
}

type Panel = { key: string; block: Block }

// Heavy parts load in the browser only. A scene shows nothing while its chunk
// loads; the 3D core falls back to the 2D core, so the center is never empty.
const CoreFallback = createContext<CoreProps | null>(null)
const Core3D = dynamic(() => import('./hud/core3d'), {
  ssr: false,
  loading: function Loading() {
    const p = useContext(CoreFallback)
    return p ? <Core state={p.state} level={p.level} /> : null
  },
})
const SCENES: Record<SceneName, React.ComponentType<SceneProps>> = {
  globe: dynamic(() => import('./hud/scenes/globe'), { ssr: false }),
  command: dynamic(() => import('./hud/scenes/command'), { ssr: false }),
  network: dynamic(() => import('./hud/scenes/network'), { ssr: false }),
  day: dynamic(() => import('./hud/scenes/day'), { ssr: false }),
  admissions: dynamic(() => import('./hud/scenes/admissions'), { ssr: false }),
}
// `side` is a v2 prop of Panels; typed loosely here so a build without it still compiles.
const BOOT_KEY = 'jv_booted'

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)

export default function Jarvis() {
  const [state, setState] = useState<CoreState>('idle')
  const [question, setQuestion] = useState('')
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  const [panels, setPanels] = useState<Panel[]>([])
  const [receding, setReceding] = useState(false)
  const [cap, setCap] = useState(NO_WORDS)
  const [typing, setTyping] = useState(false)
  const [connected, setConnected] = useState(true)
  const [now, setNow] = useState<Date | null>(null)
  const [data, setData] = useState<Datasets | null>(null)
  // The scene on screen. `scene` stays mounted while it fades out.
  const [scene, setScene] = useState<SceneSpec | null>(null)
  const [sceneOn, setSceneOn] = useState(false)
  const [boot, setBoot] = useState<'check' | 'run' | 'done'>('check')
  const [muted, setMuted] = useState(true)
  // Tab switches it. The browser's dictation needs it before the first word.
  const lang = useSyncExternalStore(subscribeLang, readLang, (): Lang => 'ru')

  const recorderRef = useRef<Recorder | null>(null)
  const voiceRef = useRef<Voice | null>(null)
  const stateRef = useRef<CoreState>('idle')
  const submitRef = useRef<(text: string, lang: Lang) => void>(() => {})
  const sfxRef = useRef<Sfx | null>(null)
  const bootRef = useRef<'check' | 'run' | 'done'>('check')

  const endBoot = useCallback(() => {
    try {
      sessionStorage.setItem(BOOT_KEY, '1')
    } catch {}
    setBoot('done')
    // The key that ends the start-up must not also start a recording.
    setTimeout(() => (bootRef.current = 'done'), 0)
  }, [])

  const setCore = useCallback((s: CoreState) => {
    stateRef.current = s
    setState(s)
  }, [])

  // Level for the core: the microphone while listening, the voice while speaking.
  const level = useCallback(() => {
    const s = stateRef.current
    if (s === 'listening') return recorderRef.current?.level() ?? 0
    if (s === 'speaking') return voiceRef.current?.level() ?? 0
    return 0
  }, [])

  useEffect(() => {
    const tick = () => setNow(new Date())
    tick()
    const id = setInterval(tick, 1000)
    return () => clearInterval(id)
  }, [])

  useEffect(() => {
    try {
      sfxRef.current = createSfx()
      setMuted(sfxRef.current.muted())
    } catch {}
    let booted = false
    try {
      booted = !!sessionStorage.getItem(BOOT_KEY)
    } catch {}
    if (booted) {
      bootRef.current = 'done'
      setBoot('done')
    } else {
      bootRef.current = 'run'
      setBoot('run')
      try {
        sfxRef.current?.play('boot')
      } catch {}
    }
    loadData().then((r) => setData(r.data))
  }, [])

  // A start-up that never ends (a stuck module) must not hold the page.
  useEffect(() => {
    if (boot !== 'run') return
    const id = setTimeout(endBoot, 8000)
    return () => clearTimeout(id)
  }, [boot, endBoot])

  // A scene that was cleared fades out first, then unmounts.
  useEffect(() => {
    if (sceneOn) return
    const id = setTimeout(() => setScene(null), 700)
    return () => clearTimeout(id)
  }, [sceneOn])

  useEffect(() => {
    // `since` lets the server warm the outreach digest this page will ask for.
    const since = loadMemory().lastBriefAt
    fetch('/jarvis/api/oauth/status' + (since ? `?since=${encodeURIComponent(since)}` : ''))
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { connected?: boolean } | null) => j && setConnected(!!j.connected))
      .catch(() => {})
  }, [])

  useEffect(() => {
    // Per-turn state. All of it is read and written only below.
    let turn = 0
    let ctrl = new AbortController()
    let ackTimer: ReturnType<typeof setTimeout> | undefined
    let capTimer: ReturnType<typeof setTimeout> | undefined
    let sentences = new Map<number, string>()
    let started = new Set<number>()
    let pending = new Map<number, Block[]>()
    let pendingScenes = new Map<number, SceneSpec[]>()
    let clearScene = false // this turn has opened no scene yet
    let sayCount = 0
    let voiceIdle = true
    let finished = true // the answer has ended (done, error or interrupt)
    let doneSeen = false
    let clearOld = false
    let blockN = 0
    let held = false
    let heldAt = 0
    let startP: Promise<void> | null = null
    let micFailed = false
    let toolLabel = '' // what Jarvis is doing, for the line under the core

    // Sounds are fire-and-forget: nothing here may throw into the turn.
    const play = (n: SfxName) => {
      try {
        sfxRef.current?.play(n)
      } catch {}
    }
    const getRecorder = () => (recorderRef.current ??= createRecorder())
    // Live dictation in the browser; the recorder still runs beside it for the
    // core's level and as the fallback when dictation is missing or hears nothing.
    const dictation = createDictation()
    const getVoice = () => {
      if (voiceRef.current) return voiceRef.current
      const v = (voiceRef.current = createVoice())
      v.onStart((id) => {
        started.add(id)
        if (finished && !doneSeen) return
        setCore('speaking')
        setStatus('')
        const text = sentences.get(id)
        // Plain text until real word times arrive for this sentence.
        if (text) setCap({ words: [{ text, start: 0, end: 0 }], index: 0 })
        const due = pending.get(id)
        if (due) {
          pending.delete(id)
          due.forEach(addPanel)
        }
        const sc = pendingScenes.get(id)
        if (sc) {
          pendingScenes.delete(id)
          sc.forEach(openScene)
        }
      })
      v.onWords((id, words, index) => {
        if (!sentences.has(id) || words.length === 0) return
        setCap({ words, index })
      })
      v.onIdle(() => {
        voiceIdle = true
        if (doneSeen && !finished) finish()
        else if (!finished) {
          // He has stopped talking but the answer is still being worked out
          // (tools are running): show that, not a stale caption.
          setCore('thinking')
          setCap(NO_WORDS)
          setStatus(toolLabel || 'Working on it')
        }
      })
      return v
    }

    // Open a scene for the current turn. Stale data is refreshed first; a
    // failed or empty load still opens the scene, with data null.
    function openScene(spec: SceneSpec) {
      const t = turn
      loadData().then((r) => {
        if (turn !== t) return
        setData(r.data)
        setScene(spec)
        setSceneOn(true)
        play('scene')
      })
    }

    function addPanel(block: Block) {
      play('panel')
      const key = `t${turn}-${blockN++}`
      if (clearOld) {
        clearOld = false
        setReceding(false)
        setPanels([{ key, block }])
      } else {
        setPanels((p) => [...p, { key, block }].slice(-MAX_PANELS))
      }
    }

    // Cut everything from the current turn and start a new one.
    function interrupt() {
      turn++
      ctrl.abort()
      ctrl = new AbortController()
      clearTimeout(ackTimer)
      clearTimeout(capTimer)
      voiceRef.current?.stop()
      sentences = new Map()
      started = new Set()
      pending = new Map()
      pendingScenes = new Map()
      sayCount = 0
      voiceIdle = true
      finished = true
      doneSeen = false
      setStatus('')
      setCap(NO_WORDS)
    }

    function finish() {
      finished = true
      const t = turn
      pending.forEach((bs) => bs.forEach(addPanel))
      pending.clear()
      pendingScenes.forEach((ss) => ss.forEach(openScene))
      pendingScenes.clear()
      if (clearScene) {
        clearScene = false
        setSceneOn(false)
      }
      if (clearOld) {
        clearOld = false
        setPanels([])
        setReceding(false)
      }
      setCore('idle')
      setStatus('')
      play('done')
      capTimer = setTimeout(() => turn === t && setCap(NO_WORDS), 2500)
    }

    function fail(message: string) {
      finished = true
      clearTimeout(ackTimer)
      voiceRef.current?.stop()
      setStatus('')
      setCap(NO_WORDS)
      setError(message)
      setCore('error')
      play('error')
    }

    function begin(text: string, lang: Lang) {
      // interrupt() has run for this turn already (Space down or typed send).
      const t = turn
      const signal = ctrl.signal
      const voice = getVoice()
      finished = false
      doneSeen = false
      toolLabel = ''
      clearOld = true
      clearScene = true
      blockN = 0
      setError('')
      setQuestion(text)
      setReceding(true)
      setCore('thinking')
      play('think')

      if (FORGET.test(text)) {
        clearMemory()
        sentences.set(0, lang === 'ru' ? 'Память очищена, сэр.' : 'Memory cleared, sir.')
        sayCount = 1
        voiceIdle = false
        doneSeen = true
        voice.say(0, sentences.get(0)!, lang)
        return
      }

      const mem = loadMemory()
      const askedAt = new Date().toISOString()
      let heard = false
      let spoken = ''
      ackTimer = setTimeout(() => {
        if (turn === t && !heard) voice.ack(lang)
      }, ACK_MS)

      const onEvent = (e: AskEvent) => {
        if (turn !== t) return
        // Development only: the dev server copies this into its log.
        if (process.env.NODE_ENV !== 'production' && e.type !== 'remember') console.info('[jv page]', e.type, e.type === 'speech' ? e.id : e.type === 'show' ? `after ${e.after}` : e.type === 'scene' ? `${e.scene.name} after ${e.after}` : '')
        switch (e.type) {
          case 'speech':
            heard = true
            clearTimeout(ackTimer)
            sentences.set(e.id, e.text)
            spoken += (spoken ? ' ' : '') + e.text
            sayCount++
            voiceIdle = false
            voice.say(e.id, e.text, lang)
            break
          case 'show':
            if (e.after < 0 || started.has(e.after)) addPanel(e.block)
            else pending.set(e.after, [...(pending.get(e.after) ?? []), e.block])
            break
          case 'scene':
            clearScene = false
            if (e.after < 0 || started.has(e.after)) openScene(e.scene)
            else pendingScenes.set(e.after, [...(pendingScenes.get(e.after) ?? []), e.scene])
            break
          case 'tool':
            toolLabel = e.label
            if (stateRef.current !== 'speaking') setStatus(e.label)
            break
          case 'remember':
            addFact(e.text)
            break
          case 'done':
            clearTimeout(ackTimer)
            doneSeen = true
            if (spoken) saveTurn(text, spoken)
            if (isBriefing(text)) markBrief(askedAt)
            if (sayCount === 0 || voiceIdle) finish()
            else setStatus('')
            break
          case 'error':
            fail(e.message)
            break
        }
      }

      ask(
        { text, lang, history: mem.history, memory: mem.facts, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, now: askedAt, lastBriefAt: mem.lastBriefAt },
        onEvent,
        signal,
      )
        .then(() => {
          if (turn === t && !doneSeen && !finished) fail(MSG.failed)
        })
        .catch(() => {
          if (turn === t) fail(MSG.failed)
        })
    }

    submitRef.current = (text, lang) => {
      interrupt()
      begin(text, lang)
    }

    async function listen(t: number, blob: Blob, signal: AbortSignal) {
      try {
        const res = await fetch('/jarvis/api/listen', {
          method: 'POST',
          headers: { 'content-type': blob.type || 'audio/webm' },
          body: blob,
          signal,
        })
        if (turn !== t) return
        if (res.status === 422) return fail(MSG.silence)
        if (!res.ok) return fail(res.status === 401 ? 'The session expired. Reload the page.' : 'I could not make that out. Try again.')
        const j = (await res.json()) as ListenResponse
        if (turn !== t) return
        if (!j.text?.trim()) return fail(MSG.silence)
        begin(j.text.trim(), j.lang)
      } catch {
        if (turn === t && !signal.aborted) fail(MSG.failed)
      }
    }

    function release(cancel: boolean) {
      if (!held) return
      held = false
      if (!cancel) play('heard')
      const t = turn
      const signal = ctrl.signal
      const p = startP
      startP = null
      if (micFailed || !p) return
      p.then(async () => {
        const blob = await getRecorder().stop()
        if (turn !== t) return dictation.abort()
        if (cancel || Date.now() - heldAt < MIN_HOLD_MS) {
          dictation.abort()
          if (!cancel) fail(MSG.silence)
          else setCore('idle')
          return
        }
        const said = dictation.supported ? await dictation.stop() : ''
        if (turn !== t) return
        setStatus('')
        setCore('thinking')
        if (said) begin(said, readLang())
        else await listen(t, blob, signal)
      }).catch(() => {})
    }

    function onKeyDown(e: KeyboardEvent) {
      if (bootRef.current !== 'done') return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (!e.repeat && stateRef.current === 'error') {
        setError('')
        setCore('idle')
      }
      const inField = isTyping(e.target)
      if (e.code === 'Space') {
        if (inField) return
        e.preventDefault()
        if (e.repeat || held) return
        interrupt()
        play('listen')
        held = true
        heldAt = Date.now()
        micFailed = false
        setError('')
        setReceding(false)
        setCore('listening')
        startP = getRecorder().start()
        setQuestion('')
        dictation.start(readLang(), (heard) => held && setQuestion(heard))
        startP.catch(() => {
          dictation.abort()
          micFailed = true
          if (held || stateRef.current === 'listening') fail(MSG.mic)
        })
      } else if (e.key === 'Escape' && !inField) {
        const atRest = !held && stateRef.current === 'idle'
        if (held) release(true)
        interrupt()
        setCore('idle')
        if (atRest) setSceneOn(false)
      } else if (e.code === 'KeyM' && !inField) {
        try {
          const s = sfxRef.current
          if (s) {
            s.setMuted(!s.muted())
            setMuted(s.muted())
            s.play('panel')
          }
        } catch {}
      } else if (e.key === '/' && !inField) {
        e.preventDefault()
        setTyping(true)
      } else if (e.key === 'Tab' && !inField && !held) {
        e.preventDefault()
        toggleLang()
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') release(false)
    }
    const onBlur = () => release(true)

    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    window.addEventListener('blur', onBlur)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      window.removeEventListener('blur', onBlur)
      turn++
      ctrl.abort()
      clearTimeout(ackTimer)
      clearTimeout(capTimer)
      voiceRef.current?.stop()
      dictation.abort()
      recorderRef.current?.dispose()
      voiceRef.current = null
      recorderRef.current = null
    }
  }, [setCore])

  const send = (form: HTMLInputElement) => {
    const text = form.value.trim()
    setTyping(false)
    if (!text) return
    submitRef.current(text, /[Ѐ-ӿ]/.test(text) ? 'ru' : 'en')
  }

  const mode = scene && sceneOn ? (scene.name === 'day' ? 'aura' : 'scene') : 'normal'
  const docked = mode === 'scene'
  const rest = state === 'idle' && panels.length === 0 && !typing
  const line = error || status
  const Scene = scene ? SCENES[scene.name] : null
  const coreProps: CoreProps = { state, level, docked }

  return (
    <div className="jv-page" data-mode={mode} data-boot={boot}>
      {boot === 'run' && <Boot onDone={endBoot} />}
      <div className="jv-shell">
        {now && (
          <div className="jv-clock">
            <span className="jv-time">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })}</span>
            <span className="jv-date">{now.toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}</span>
            <span className="jv-lang" title="Tab switches the language you speak">
              <span data-on={lang === 'ru' || undefined}>RU</span>
              <span data-on={lang === 'en' || undefined}>EN</span>
            </span>
          </div>
        )}
        {!connected && (
          <a className="jv-connect" href="/jarvis/api/oauth/start">
            Connect outreach
          </a>
        )}

        <Ambient data={data} visible={rest && !scene && boot === 'done'} />
        {Scene && scene && (
          <div className={'jv-stage' + (sceneOn ? ' is-on' : '')} data-scene={scene.name}>
            <Scene key={scene.name} data={data} spec={scene} state={state} level={level} />
          </div>
        )}

        <div className="jv-corebox">
          <CoreFallback.Provider value={coreProps}>
            <Core3D {...coreProps} />
          </CoreFallback.Provider>
        </div>
        <Panels blocks={panels} receding={receding} side={mode === 'scene' ? 'right' : 'both'} />

        <p className="jv-question" aria-live="polite">
          {question}
        </p>
        <p className={'jv-line' + (error ? ' is-error' : '')} role={error ? 'alert' : undefined}>
          {line || (rest ? <span className="jv-hint">Hold space · Tab {lang === 'ru' ? 'RU' : 'EN'} · / to type · M sound {muted ? 'off' : 'on'}</span> : null)}
        </p>

        {typing && (
          <input
            className="jv-input"
            autoFocus
            spellCheck={false}
            placeholder="Type a question"
            aria-label="Type a question"
            onKeyDown={(e) => {
              if (e.key === 'Enter') send(e.currentTarget)
              else if (e.key === 'Escape') setTyping(false)
            }}
            onBlur={() => setTyping(false)}
          />
        )}
        <div className="jv-captions">
          <Captions words={cap.words} index={cap.index} />
        </div>
      </div>
    </div>
  )
}
