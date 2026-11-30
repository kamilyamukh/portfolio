'use client'

import { Icon as Iconify } from '@iconify/react/offline'
import invoiceIcon from '@iconify-icons/hugeicons/invoice-01'
import { Avatar, Bar, Check, Connector, Count, Meter, Roll, Stage, Swap, type Act } from '@/kit'
import '../look.css'
import './reko.css'

// Reko in one scene: a bank statement with one payment that has no document,
// the invoice Reko read arrives beside it, a line ties the payment to it and
// the payment turns Matched, then one click files the e-invoice. Started from
// the stageshow gold `payout-flow`: same two cards and connector, a new story.
// Plays once when it scrolls into view and holds on the payoff.

type S = { step: number; matched: boolean; filed: boolean }
const START: S = { step: 0, matched: false, filed: false }

// Real words only on the payment the story is about; the rest are amounts
// beside placeholder names. The focal payment is the second row, so on a
// phone it is the last row above the invoice that lands under it.
const FOCAL = 1
const ROWS = [
  { w: 58, amount: '₸1,250,000' },
  { name: 'Alatau Print', amount: '₸480,000' },
  { w: 44, amount: '₸96,500' },
  { w: 64, amount: '₸312,000' },
  // Filler the crop takes on the page; on a phone it fills the pane until the
  // invoice lands on it
  { w: 50 },
  { w: 70 },
  { w: 42 },
  { w: 60 },
]

const script = async (a: Act<S>) => {
  await a.wait(600)
  a.mark('arrive')
  a.put({ step: 1 }) // the statement slides aside as the invoice arrives
  await a.wait(1500)
  a.mark('match')
  a.put({ step: 2 }) // the line draws from the payment to its invoice
  await a.wait(800)
  a.put({ matched: true }) // the payment turns Matched and the count follows
  await a.wait(1200)
  a.mark('file')
  await a.click({ at: 'file', x: 0.82, y: 0.55 })
  a.put({ step: 3 }) // filing
  await a.wait(1200)
  a.put({ filed: true })
  await a.wait(500)
  a.mark('done')
  a.put({ step: 4 }) // the note lands
  await a.move('rest') // off the button, so the payoff is not under the pointer
}

export default function Reko() {
  return (
    <Stage<S>
      width={680}
      height={420}
      compact={{ below: 580, width: 358, height: 566 }}
      initial={START}
      play="once"
      poster={{ step: 4, matched: true, filed: true }}
      script={script}
      cursor={{ at: 'rest' }}
      className="fig rk"
    >
      {(s, rect, layout) => {
        const compact = layout === 'compact'
        const row = rect(`row-${FOCAL}`)
        const pill = rect('pill')
        const card = rect('invoice')
        // Wide: straight across from the payment's row to its invoice. Phone:
        // straight down from the payment's status to the invoice under it.
        // The pill is right-aligned and changes width when it turns Matched,
        // so the line hangs from a fixed distance off its right edge.
        const down = pill.x + pill.width - 28
        return (
          <>
            <section className="rk-statement" data-aside={s.step >= 1 || undefined}>
              <span className="rk-muted">Payments matched</span>
              <div className="rk-total">
                <Count value={s.matched ? 5 : 4} duration={500} />
                <span>of 5</span>
              </div>
              <Meter value={s.matched ? 1 : 0.8} tone="success" />
              <div className="rk-head">
                <span className="rk-strong">Statement</span>
                <Bar w={40} h={5} tone={2} />
              </div>
              {ROWS.map((r, i) => (
                <div key={i} className="rk-row" data-target={`row-${i}`}>
                  {r.name ? <Avatar name={r.name} size={22} /> : <span className="rk-bank" />}
                  {r.name ? <span>{r.name}</span> : <Bar w={r.w!} h={5} tone={3} />}
                  {r.amount && (
                    <>
                      <span className="rk-amount">{r.amount}</span>
                      <span className="rk-status">
                        <span className="rk-badge" data-target={i === FOCAL ? 'pill' : undefined} data-open={(i === FOCAL && !s.matched) || undefined}>
                          {i === FOCAL ? <Roll variant="fade">{s.matched ? 'Matched' : 'No invoice'}</Roll> : 'Matched'}
                        </span>
                      </span>
                    </>
                  )}
                </div>
              ))}
            </section>

            <section className="rk-invoice" data-target="invoice" data-in={s.step >= 1 || undefined}>
              <div className="rk-invoice__head" style={{ ['--i' as string]: 0 }}>
                <span className="rk-invoice__mark">
                  <Iconify icon={invoiceIcon} width={16} height={16} aria-hidden />
                </span>
                <span className="rk-strong">Invoice № 218</span>
              </div>
              <div className="rk-invoice__amount" style={{ ['--i' as string]: 1 }}>
                ₸480,000
              </div>
              <div className="rk-fields" style={{ ['--i' as string]: 2 }}>
                <div className="rk-field">
                  <span className="rk-muted">From</span>
                  <span>Alatau Print</span>
                </div>
                <div className="rk-field">
                  <span className="rk-muted">Date</span>
                  <span>Oct 14</span>
                </div>
                <div className="rk-field">
                  <span className="rk-muted">Due</span>
                  <span>Oct 28</span>
                </div>
              </div>
              {/* Each state is its own centered group crossfading in one cell,
                  so nothing re-centers or slides sideways between states */}
              <div className="rk-button" data-target="file" data-filed={s.filed || undefined} style={{ ['--i' as string]: 3 }}>
                <span className="rk-state" data-on={s.step < 3 || undefined}>
                  File e-invoice
                </span>
                <span className="rk-state" data-on={s.step >= 3 || undefined}>
                  <Check on={s.filed} pending={!s.filed} size={14} />
                  <Swap id={s.filed ? 'filed' : 'filing'}>{s.filed ? 'Filed' : 'Filing'}</Swap>
                </span>
              </div>
            </section>

            {row.width > 0 && card.width > 0 && (
              <Connector
                show={s.step >= 2}
                from={compact ? { x: down, y: pill.y + pill.height + 4 } : { x: row.x + row.width + 6, y: row.y + row.height / 2 }}
                to={compact ? { x: down, y: card.y } : { x: card.x, y: row.y + row.height / 2 }}
                route="straight"
              />
            )}

            <div className="rk-note" data-in={s.step >= 4 || undefined} style={{ left: card.x, top: card.y + card.height + 16 }}>
              Sent to the state e-invoice system
            </div>

            <span data-target="rest" className="rk-rest" />
          </>
        )
      }}
    </Stage>
  )
}
