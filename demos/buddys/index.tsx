'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import noteIcon from '@iconify-icons/hugeicons/music-note-01'
import plusIcon from '@iconify-icons/hugeicons/add-01'
import { Avatar, Bar, Count, Facepile, Meter, Roll, Stage, type Act, type Point, type Rect } from '@/kit'
import '../look.css'
import './buddys.css'

// Buddy's Music Club in one scene: the week's roster. Four weekly piano
// sessions, one per center, each with its volunteers and a status. One
// session needs one more person; a volunteer is picked up from the list and
// dropped on its empty seat, the seat fills, the status turns Ready and the
// count rolls from 3 of 4 to 4 of 4. Started from the stageshow golds
// `reorder` (a row lifted and carried by the hand) and `calendar` (the
// drop's result checked a beat later), laid out like `demos/reko`.
// Plays once when it scrolls into view and holds on the payoff.

type S = { lifted: boolean; at: Point; over: boolean; joined: boolean; ready: boolean }
const START: S = { lifted: false, at: { x: 0, y: 0 }, over: false, joined: false, ready: false }

// Invented sample roster: names, days and times are illustrative
const SESSIONS = [
  { day: 'Mon', center: 'Center 1', time: '4:00 PM', people: ['Aida', 'Timur', 'Alina'] },
  { day: 'Tue', center: 'Center 2', time: '3:30 PM', people: ['Madi', 'Sabina', 'Ruslan'] },
  { day: 'Wed', center: 'Center 3', time: '4:30 PM', people: ['Nurlan', 'Dilnaz', 'Dana'] },
  { day: 'Thu', center: 'Center 4', time: '4:00 PM', people: ['Askar', 'Zhanna', 'Dias'] },
]
const FOCAL = 2

// Volunteers not on a session yet; the story's one is Dana. The rest are
// filler the crop takes.
const POOL: ({ name: string } | { w: number })[] = [
  { name: 'Marat' },
  { name: 'Dana' },
  { name: 'Alua' },
  { name: 'Bekzat' },
  { w: 58 },
  { w: 46 },
  { w: 64 },
]
const WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

const mid = (r: Rect): Point => ({ x: r.x + r.width / 2, y: r.y + r.height / 2 })
const inside = (r: Rect, p: Point) => p.x >= r.x && p.x <= r.x + r.width && p.y >= r.y && p.y <= r.y + r.height

const script = async (a: Act<S>) => {
  await a.wait(900)
  a.mark('grab')
  await a.move(mid(a.rect('dana-av')))
  await a.wait(200)
  const row = a.rect(`row-${FOCAL}`)
  const to = mid(a.rect('seat'))
  await a.drag(
    to,
    (p) => a.put({ lifted: true, at: { x: p.x - 16, y: p.y - 16 }, over: inside(row, p) }),
    { duration: 1300 },
  )
  a.mark('join')
  a.put({ lifted: false, joined: true, at: { x: to.x - 16, y: to.y - 16 } }) // the seat fills
  await a.wait(750)
  a.mark('ready')
  a.put({ ready: true, over: false }) // the status turns and the count follows
  await a.wait(2400)
  await a.move('rest') // off the stage, so the payoff has no pointer in it
}

export default function Buddys() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 566 }}
      initial={START}
      play="once"
      poster={{ ...START, joined: true, ready: true }}
      script={script}
      cursor={{ at: 'rest' }}
      className="fig bd"
    >
      {(s) => (
        <>
          <div className="bd-app" />
          <section className="bd-week">
            <header className="bd-head">
              <span className="bd-mark">
                <Iconify icon={noteIcon} width={16} height={16} aria-hidden />
              </span>
              <div className="bd-titles">
                <div className="bd-title">Piano sessions</div>
                <div className="bd-sub">Weekly, four centers</div>
              </div>
              <div className="bd-tally">
                <Count value={s.ready ? 4 : 3} duration={500} />
                <span>of 4 ready</span>
              </div>
            </header>
            <Meter className="bd-meter" value={s.ready ? 1 : 0.75} tone="success" />

            <div className="bd-list">
              {SESSIONS.map((r, i) => {
                const focal = i === FOCAL
                const open = focal && !s.ready
                return (
                  <div key={r.center} className="bd-row" data-target={`row-${i}`} data-over={(focal && s.over) || undefined}>
                    <span className="bd-day">{r.day}</span>
                    <span className="bd-where">
                      <span className="bd-center">{r.center}</span>
                      <span className="bd-time">{r.time}</span>
                    </span>
                    <span className="bd-status">
                      <span className="bd-badge" data-open={open || undefined}>
                        {focal ? <Roll variant="fade">{s.ready ? 'Ready' : 'Needs 1'}</Roll> : 'Ready'}
                      </span>
                    </span>
                    <span className="bd-people" data-open={(focal && !s.joined) || undefined}>
                      {focal && (
                        <span className="bd-seat" data-target="seat" data-filled={s.joined || undefined}>
                          <Iconify icon={plusIcon} width={12} height={12} aria-hidden />
                        </span>
                      )}
                      <Facepile names={r.people} size={24} />
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="bd-wk">
              {WEEK.map((d, i) => (
                <span key={d} className="bd-wk__day">
                  <span>{d}</span>
                  <span className="bd-wk__dot" data-on={i < 4 || undefined} data-open={(i === FOCAL && !s.ready) || undefined} />
                </span>
              ))}
            </div>
          </section>

          <section className="bd-pool">
            <header className="bd-pool__head">
              <span className="bd-title">Volunteers</span>
              <span className="bd-sub">40+</span>
            </header>
            {POOL.map((p, i) =>
              'name' in p ? (
                <div
                  key={p.name}
                  className="bd-vol"
                  data-target={p.name === 'Dana' ? 'dana' : undefined}
                  data-cursor={p.name === 'Dana' ? 'open' : undefined}
                  data-away={(p.name === 'Dana' && (s.lifted || s.joined)) || undefined}
                >
                  <span data-target={p.name === 'Dana' ? 'dana-av' : undefined} className="bd-vol__av">
                    <Avatar name={p.name} size={24} />
                  </span>
                  <span>{p.name}</span>
                  {p.name === 'Dana' && <span className="bd-vol__to" data-on={s.joined || undefined}>Center 3</span>}
                </div>
              ) : (
                <div key={i} className="bd-vol">
                  <span className="bd-vol__disc" />
                  <Bar w={p.w} h={5} tone={3} />
                </div>
              ),
            )}
          </section>

          {/* The volunteer in the hand: the same avatar the seat will show */}
          <div className="bd-chip" data-on={s.lifted || undefined} data-over={s.over || undefined} style={{ left: s.at.x, top: s.at.y }}>
            <Avatar name="Dana" size={24} />
            <span className="bd-chip__name"><span>Dana</span></span>
          </div>

          <span data-target="rest" className="bd-rest" />
        </>
      )}
    </Stage>
  )
}
