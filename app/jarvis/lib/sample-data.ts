import type { Datasets } from './contracts'

// Invented sample data in the real shape, for preview pages and tests only.
// Never shown on the real page: that reads /jarvis/api/data.

const day = (i: number) => new Date(Date.UTC(2026, 10, 11) - i * 86400000).toISOString().slice(0, 10)
const wave = (i: number, base: number, amp: number) => Math.max(0, Math.round(base + amp * Math.sin(i / 3.1) + (amp / 2) * Math.cos(i / 1.7)))

export const SAMPLE: Datasets = {
  fetchedAt: '2026-11-11T09:00:00.000Z',
  totals: { sent: 4247, replied: 664, bounced: 39, draftsWaiting: 8, tasksOpen: 181, newReplies24h: 3 },
  activity: Array.from({ length: 30 }, (_, k) => {
    const i = 29 - k
    return { date: day(i), sent: i % 7 === 0 || i % 7 === 6 ? 0 : wave(i, 22, 14), replied: wave(i + 2, 5, 4) }
  }),
  heat: Array.from({ length: 182 }, (_, k) => {
    const i = 181 - k
    return { date: day(i), count: i % 7 === 0 || i % 7 === 6 ? wave(i, 2, 2) : wave(i, 26, 20) }
  }),
  stages: [
    { stage: 'interested', count: 212 },
    { stage: 'call', count: 64 },
    { stage: 'referred', count: 58 },
    { stage: 'form', count: 21 },
    { stage: 'declined', count: 231 },
    { stage: 'closed', count: 70 },
  ],
  campaigns: [
    { name: 'Linguistics, wave 3', sent: 620, replied: 118 },
    { name: 'Cognitive science labs', sent: 540, replied: 96 },
    { name: 'Astronomy data', sent: 480, replied: 61 },
    { name: 'Public health', sent: 455, replied: 72 },
    { name: 'Databases and systems', sent: 410, replied: 49 },
    { name: 'Music cognition', sent: 380, replied: 88 },
    { name: 'Economics of behavior', sent: 350, replied: 44 },
    { name: 'Neuroscience, wave 1', sent: 320, replied: 52 },
  ],
  geo: [
    { tz: 'America/New_York', label: 'New York', lat: 40.71, lon: -74.01, sent: 1180, replied: 201 },
    { tz: 'America/Los_Angeles', label: 'Los Angeles', lat: 34.05, lon: -118.24, sent: 760, replied: 118 },
    { tz: 'Europe/London', label: 'London', lat: 51.51, lon: -0.13, sent: 610, replied: 104 },
    { tz: 'America/Chicago', label: 'Chicago', lat: 41.85, lon: -87.65, sent: 430, replied: 62 },
    { tz: 'Europe/Berlin', label: 'Berlin', lat: 52.5, lon: 13.37, sent: 290, replied: 47 },
    { tz: 'Europe/Zurich', label: 'Zurich', lat: 47.38, lon: 8.53, sent: 160, replied: 31 },
    { tz: 'Asia/Tokyo', label: 'Tokyo', lat: 35.65, lon: 139.74, sent: 140, replied: 12 },
    { tz: 'Australia/Sydney', label: 'Sydney', lat: -33.87, lon: 151.22, sent: 120, replied: 17 },
    { tz: 'America/Toronto', label: 'Toronto', lat: 43.65, lon: -79.38, sent: 118, replied: 22 },
    { tz: 'Asia/Dubai', label: 'Dubai', lat: 25.3, lon: 55.3, sent: 64, replied: 9 },
    { tz: 'Asia/Singapore', label: 'Singapore', lat: 1.28, lon: 103.85, sent: 58, replied: 8 },
    { tz: 'Europe/Paris', label: 'Paris', lat: 48.87, lon: 2.33, sent: 96, replied: 14 },
  ],
  network: {
    nodes: [
      { id: 'p1', label: 'David Adler', kind: 'person', weight: 3 },
      { id: 'p2', label: 'Chen Yang', kind: 'person', weight: 2 },
      { id: 'p3', label: 'Gary Thorne', kind: 'person', weight: 1 },
      { id: 'p4', label: 'Maria Lopes', kind: 'person', weight: 2 },
      { id: 'p5', label: 'Ines Baker', kind: 'person', weight: 1 },
      { id: 'p6', label: 'Tomas Keller', kind: 'person', weight: 1 },
      { id: 'u1', label: 'qmul.ac.uk', kind: 'place', weight: 2 },
      { id: 'u2', label: 'upenn.edu', kind: 'place', weight: 2 },
      { id: 'u3', label: 'ethz.ch', kind: 'place', weight: 2 },
    ],
    edges: [
      { from: 'p1', to: 'p2' },
      { from: 'p1', to: 'p3' },
      { from: 'p4', to: 'p5' },
      { from: 'p4', to: 'p6' },
      { from: 'p1', to: 'u1' },
      { from: 'p3', to: 'u1' },
      { from: 'p2', to: 'u2' },
      { from: 'p4', to: 'u3' },
      { from: 'p6', to: 'u3' },
    ],
  },
  applications: [
    { college: 'Dickinson College', owner: 'kamilya', round: 'EA', status: 'in_progress', deadline: '2026-11-15' },
    { college: 'Wake Forest University', owner: 'kamilya', round: 'EA', status: 'planned', deadline: '2026-11-15' },
    { college: 'Illinois Institute of Technology', owner: 'milan', round: 'EA', status: 'planned', deadline: '2026-11-15' },
    { college: 'Gettysburg College', owner: 'kamilya', round: 'EA', status: 'submitted', deadline: '2026-11-15' },
    { college: 'Carleton College', owner: 'kamilya', round: 'ED2', status: 'planned', deadline: '2027-01-15' },
    { college: 'Grinnell College', owner: 'milan', round: 'RD', status: 'planned', deadline: '2027-01-05' },
    { college: 'Colby College', owner: 'kamilya', round: 'RD', status: 'in_progress', deadline: '2027-01-01' },
    { college: 'Oberlin College', owner: 'milan', round: 'RD', status: 'submitted', deadline: '2027-01-15' },
  ],
  calls: [
    { label: 'Libkin and Martens', startsAtUtc: '2026-11-11T10:00:00Z', confirmed: false, platform: null },
    { label: 'Ben Baker', startsAtUtc: '2026-11-11T14:00:00Z', confirmed: true, platform: 'zoom' },
    { label: 'Erez Yoeli', startsAtUtc: '2026-11-11T15:00:00Z', confirmed: false, platform: null },
    { label: 'Hromkovic and Lacher', startsAtUtc: '2026-11-12T12:00:00Z', confirmed: true, platform: 'meet' },
  ],
  deadlines: [
    { label: 'Send the one-page note', date: '2026-11-11', kind: 'task' },
    { label: 'Dickinson College, EA', date: '2026-11-15', kind: 'application' },
    { label: 'Wake Forest University, EA', date: '2026-11-15', kind: 'application' },
  ],
}
