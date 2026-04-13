import type { State } from '../types/timeline'

export interface StateColor {
  bg: string
  border: string
  text: string
  /** Tailwind classes for the overlay card (includes opacity/backdrop) */
  tw: string
}

export const STATE_COLORS: Record<State, StateColor> = {
  Stop: {
    bg: '#0f172a',
    border: '#64748b',
    text: '#f1f5f9',
    tw: 'bg-slate-900/80 text-slate-100 border-slate-500',
  },
  Slow: {
    bg: '#082f49',
    border: '#38bdf8',
    text: '#e0f2fe',
    tw: 'bg-sky-950/85 text-sky-100 border-sky-400',
  },
  Medium: {
    bg: '#451a03',
    border: '#fbbf24',
    text: '#fef3c7',
    tw: 'bg-amber-950/85 text-amber-100 border-amber-400',
  },
  Fast: {
    bg: '#431407',
    border: '#fb923c',
    text: '#ffedd5',
    tw: 'bg-orange-950/85 text-orange-100 border-orange-400',
  },
  Tease: {
    bg: '#2e1065',
    border: '#a78bfa',
    text: '#ede9fe',
    tw: 'bg-violet-950/85 text-violet-100 border-violet-400',
  },
  Edge: {
    bg: '#4c0519',
    border: '#fb7185',
    text: '#ffe4e6',
    tw: 'bg-rose-950/85 text-rose-100 border-rose-400',
  },
}
