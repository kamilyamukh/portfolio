// Fish Audio helpers. Server only; the key never leaves process.env.

const BASE = 'https://api.fish.audio'

export const fishHeaders = (model: string): Record<string, string> => ({
  Authorization: `Bearer ${process.env.FISH_API_KEY}`,
  model,
})

export const fishUrl = (path: string) => BASE + path

export const voiceId = () => process.env.FISH_VOICE_ID

export const ttsBody = (text: string, extra: object = {}) =>
  JSON.stringify({ text, reference_id: voiceId(), format: 'mp3', latency: 'balanced', ...extra })
