// The main prompt cache's time left, counting down on the surface's frame clock so the pane need not
// redraw while the session sits idle. `expiresAt` and `now` come from the hooks module's $.clock.
import type { ClientModule } from 'claude-code'

type Props = { expiresAt: number; now: number; ttlMs: number; color: string; warn: string; cold: string }
type Ref = { left: number; ticks: number; lastNow: number }
type State = { ref: Ref }

const fmt = (ms: number) => {
  if (ms <= 0) return 'cold'
  const s = Math.ceil(ms / 1000)
  const m = Math.floor(s / 60)
  return m < 60 ? `${m}:${String(s % 60).padStart(2, '0')}` : `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}`
}

const CacheTtl: ClientModule<Props, State> = (props, surface) => {
  const { Text } = surface.elements
  const ref = surface.state?.ref ?? { left: 0, ticks: 0, lastNow: -1 }
  if (props.now !== ref.lastNow) {
    // A fresh reading from the hooks module: restart the local count from it.
    ref.lastNow = props.now
    ref.left = props.expiresAt - props.now
    ref.ticks = 0
  }
  if (surface.state === undefined) {
    surface.setState({ ref })
    surface.every(1000, () => {
      if (ref.left - ref.ticks * 1000 > 0) {
        ref.ticks += 1
        surface.setState({ ref })
      }
    })
  }
  const left = ref.left - ref.ticks * 1000
  // Amber in the last fifth of its life, so a break can end before the rewrite.
  const color = left <= 0 ? props.cold : left <= props.ttlMs / 5 ? props.warn : props.color
  return <Text color={color}>{fmt(left)}</Text>
}

export default CacheTtl
