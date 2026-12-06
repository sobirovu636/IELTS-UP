import { motion } from 'framer-motion'
import { fmtBand } from '../../lib/ielts'

// Geometry: a 240° arc from -210° to 30° (bottom-open dial).
const START = -210
const SWEEP = 240
const polar = (cx: number, cy: number, r: number, deg: number) => {
  const a = (deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as const
}
const arc = (cx: number, cy: number, r: number, from: number, to: number) => {
  const [x1, y1] = polar(cx, cy, r, from)
  const [x2, y2] = polar(cx, cy, r, to)
  return `M ${x1} ${y1} A ${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2} ${y2}`
}

/** Logo mark. The needle sweeps while `thinking`. */
export function UpMark({ size = 32, thinking = false, className = '' }: { size?: number; thinking?: boolean; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} aria-hidden>
      <rect width="64" height="64" rx="16" fill="#5B3DF5" />
      <path d="M14 42a18 18 0 0 1 36 0" fill="none" stroke="#fff" strokeOpacity=".3" strokeWidth="5" strokeLinecap="round" />
      <path d="M14 42a18 18 0 0 1 30-13.4" fill="none" stroke="#D4FF3A" strokeWidth="5" strokeLinecap="round" />
      <motion.g
        style={{ originX: 0, originY: 1 }}
        animate={thinking ? { rotate: [-75, 20, -75] } : { rotate: 0 }}
        transition={thinking ? { duration: 1.4, repeat: Infinity, ease: 'easeInOut' } : { type: 'spring', stiffness: 120 }}
      >
        <path d="M32 42 44 26" stroke="#fff" strokeWidth="5" strokeLinecap="round" />
      </motion.g>
      <circle cx="32" cy="42" r="4.5" fill="#fff" />
    </svg>
  )
}

export function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <UpMark size={30} />
      <span className={`display text-[19px] font-extrabold ${dark ? 'text-white' : 'text-ink'}`}>
        IELTS <span className="text-brand">Up</span>
      </span>
    </span>
  )
}

const bandToDeg = (b: number) => START + ((Math.min(9, Math.max(3, b)) - 3) / 6) * SWEEP

/** 3–9 dial. Needle = estimated band, Zest notch = target band. */
export function BandGauge({ band, target, size = 220, label = 'Overall estimate' }: { band: number | null; target?: number; size?: number; label?: string }) {
  const c = 110
  const r = 88
  const deg = bandToDeg(band ?? 3)
  const ticks = [3, 4, 5, 6, 7, 8, 9]
  return (
    <div className="relative mx-auto w-full" style={{ maxWidth: size }}>
      <svg viewBox="0 0 220 190" className="w-full h-auto" role="img" aria-label={`${label}: band ${fmtBand(band)}${target ? `, target ${fmtBand(target)}` : ''}`}>
        <path d={arc(c, c, r, START, START + SWEEP)} fill="none" stroke="var(--color-line)" strokeWidth="14" strokeLinecap="round" />
        {band != null && (
          <motion.path
            d={arc(c, c, r, START, START + SWEEP)}
            fill="none"
            stroke="url(#gUp)"
            strokeWidth="14"
            strokeLinecap="round"
            initial={{ pathLength: 0 }}
            animate={{ pathLength: (Math.min(9, Math.max(3, band)) - 3) / 6 }}
            transition={{ duration: 1.1, ease: 'easeOut' }}
          />
        )}
        <defs>
          <linearGradient id="gUp" x1="0" x2="1">
            <stop offset="0" stopColor="#5B3DF5" />
            <stop offset="1" stopColor="#8B72FF" />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const [x, y] = polar(c, c, r - 24, bandToDeg(t))
          return (
            <text key={t} x={x} y={y + 4} textAnchor="middle" className="num" fontSize="11" fill="var(--color-muted)">
              {t}
            </text>
          )
        })}
        {target != null && (() => {
          const [x1, y1] = polar(c, c, r - 11, bandToDeg(target))
          const [x2, y2] = polar(c, c, r + 11, bandToDeg(target))
          return <line x1={x1} y1={y1} x2={x2} y2={y2} stroke="#D4FF3A" strokeWidth="6" strokeLinecap="round" style={{ filter: 'drop-shadow(0 0 1.5px #17112E)' }} />
        })()}
        <motion.g style={{ originX: 0.5, originY: 1 }} initial={{ rotate: START + 90 }} animate={{ rotate: deg + 90 }} transition={{ type: 'spring', stiffness: 60, damping: 12 }}>
          <path d={`M ${c - 4} ${c} L ${c} ${c - r + 22} L ${c + 4} ${c} Z`} fill="var(--color-ink)" />
        </motion.g>
        <circle cx={c} cy={c} r="8" fill="var(--color-ink)" />
        <circle cx={c} cy={c} r="3" fill="#D4FF3A" />
      </svg>
      <div className="absolute inset-x-0 bottom-1 text-center">
        <div className="num text-4xl font-bold leading-none">{fmtBand(band)}</div>
        <div className="text-xs text-muted mt-1">{band == null ? 'Answer 5+ questions' : label}</div>
      </div>
    </div>
  )
}

/** Animated hero dial for the landing page. */
export function Dial() {
  return (
    <div className="relative w-full max-w-[340px] mx-auto">
      <svg viewBox="0 0 220 190" className="w-full h-auto" aria-hidden>
        <path d={arc(110, 110, 88, START, START + SWEEP)} fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="16" strokeLinecap="round" />
        <motion.path
          d={arc(110, 110, 88, START, START + SWEEP)}
          fill="none"
          stroke="#D4FF3A"
          strokeWidth="16"
          strokeLinecap="round"
          initial={{ pathLength: 0.2 }}
          animate={{ pathLength: [0.2, 0.84, 0.75] }}
          transition={{ duration: 2.4, ease: 'easeInOut' }}
        />
        {[3, 4, 5, 6, 7, 8, 9].map((t) => {
          const [x, y] = polar(110, 110, 62, bandToDeg(t))
          return (
            <text key={t} x={x} y={y + 4} textAnchor="middle" fontSize="11" fill="rgba(255,255,255,.55)" className="num">
              {t}
            </text>
          )
        })}
        <motion.g
          style={{ originX: 0.5, originY: 1 }}
          initial={{ rotate: bandToDeg(4.2) + 90 }}
          animate={{ rotate: [bandToDeg(4.2) + 90, bandToDeg(8.1) + 90, bandToDeg(7.5) + 90] }}
          transition={{ duration: 2.4, ease: 'easeInOut' }}
        >
          <path d="M 105 110 L 110 30 L 115 110 Z" fill="#fff" />
        </motion.g>
        <circle cx="110" cy="110" r="10" fill="#fff" />
        <circle cx="110" cy="110" r="4" fill="#5B3DF5" />
      </svg>
      <motion.div className="absolute inset-x-0 bottom-0 text-center" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 1.6 }}>
        <div className="num text-5xl font-bold text-white leading-none">7.5</div>
        <div className="text-xs text-white/70 mt-1">band estimate · up from 6.0</div>
      </motion.div>
    </div>
  )
}
