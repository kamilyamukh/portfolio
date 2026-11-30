import type { Recorder } from '../lib/contracts'

// Hold-to-talk capture. Browser only: nothing here runs at module load.
// The stream stays open between turns so the second press starts at once.

export function createRecorder(): Recorder {
  let stream: MediaStream | null = null
  let ctx: AudioContext | null = null
  let analyser: AnalyserNode | null = null
  let rec: MediaRecorder | null = null
  let chunks: Blob[] = []
  let buf: Uint8Array<ArrayBuffer> | null = null
  let lv = 0

  async function open() {
    if (stream && stream.getTracks().every((t) => t.readyState === 'live')) return
    // Rejects with the browser's own error (NotAllowedError when refused).
    stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    })
    ctx?.close()
    ctx = new AudioContext()
    analyser = ctx.createAnalyser()
    analyser.fftSize = 512
    buf = new Uint8Array(analyser.fftSize)
    ctx.createMediaStreamSource(stream).connect(analyser) // not wired to the speakers
  }

  return {
    async start() {
      await open()
      if (ctx?.state === 'suspended') await ctx.resume()
      chunks = []
      rec = new MediaRecorder(stream!, { mimeType: 'audio/webm;codecs=opus' })
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data)
      rec.start()
    },
    stop() {
      return new Promise<Blob>((resolve, reject) => {
        const r = rec
        if (!r || r.state === 'inactive') return reject(new Error('not recording'))
        r.onstop = () => resolve(new Blob(chunks, { type: 'audio/webm' }))
        r.onerror = () => reject(new Error('recording failed'))
        r.stop()
        rec = null
      })
    },
    level() {
      if (!analyser || !buf) return 0
      analyser.getByteTimeDomainData(buf)
      let sum = 0
      for (const b of buf) sum += ((b - 128) / 128) ** 2
      const v = Math.min(1, Math.sqrt(sum / buf.length) * 3)
      lv = v > lv ? v : lv * 0.85 + v * 0.15 // fast attack, slow release
      return lv
    },
    dispose() {
      if (rec && rec.state !== 'inactive') rec.stop()
      stream?.getTracks().forEach((t) => t.stop())
      ctx?.close()
      stream = ctx = analyser = rec = null
    },
  }
}
