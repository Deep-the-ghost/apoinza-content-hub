import type { ContentStatus, ContentStream, NoteType, Profile, SeriesKind } from '../types/database'
import { getInitials } from '../lib/format'

const MUTED_STATUS: Record<
  ContentStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  idea: {
    label: 'Idea',
    bg: 'bg-stone-100/80',
    text: 'text-stone-600',
    dot: 'bg-stone-400',
    border: 'border-stone-200/80',
  },
  scripting: {
    label: 'Scripting',
    bg: 'bg-stone-100',
    text: 'text-stone-700',
    dot: 'bg-stone-500',
    border: 'border-stone-200',
  },
  review: {
    label: 'In Review',
    bg: 'bg-amber-50/90',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200/80',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-emerald-50/80',
    text: 'text-emerald-800',
    dot: 'bg-emerald-600',
    border: 'border-emerald-200/70',
  },
  production: {
    label: 'Production',
    bg: 'bg-stone-100',
    text: 'text-stone-800',
    dot: 'bg-stone-600',
    border: 'border-stone-200',
  },
  published: {
    label: 'Published',
    bg: 'bg-teal-50/80',
    text: 'text-teal-800',
    dot: 'bg-teal-600',
    border: 'border-teal-200/70',
  },
  analyzing: {
    label: 'Analyzing',
    bg: 'bg-teal-50/60',
    text: 'text-teal-800',
    dot: 'bg-teal-500',
    border: 'border-teal-200/60',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-stone-50',
    text: 'text-stone-400',
    dot: 'bg-stone-300',
    border: 'border-stone-200/60',
  },
}

const MUTED_NOTE: Record<
  NoteType,
  { label: string; bg: string; text: string; border: string }
> = {
  note: {
    label: 'Note',
    bg: 'bg-stone-100/80',
    text: 'text-stone-700',
    border: 'border-stone-200/80',
  },
  idea: {
    label: 'Idea',
    bg: 'bg-teal-50/70',
    text: 'text-teal-800',
    border: 'border-teal-200/70',
  },
  feedback: {
    label: 'Feedback',
    bg: 'bg-stone-100',
    text: 'text-stone-700',
    border: 'border-stone-200',
  },
  change_request: {
    label: 'Needs Change',
    bg: 'bg-amber-50/80',
    text: 'text-amber-800',
    border: 'border-amber-200/80',
  },
  approval: {
    label: 'Approved',
    bg: 'bg-emerald-50/80',
    text: 'text-emerald-800',
    border: 'border-emerald-200/70',
  },
}

export function StatusBadge({ status }: { status: ContentStatus }) {
  const m = MUTED_STATUS[status] || MUTED_STATUS.idea
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${m.bg} ${m.text} ${m.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} aria-hidden="true" />
      {m.label}
    </span>
  )
}

export function CodeBadge({
  code,
  stream,
  kind,
}: {
  code: string
  stream: ContentStream
  kind?: SeriesKind
}) {
  const palette =
    kind === 'special_ad' || code.startsWith('SP')
      ? 'bg-rose-50/80 text-rose-800 border-rose-200/70'
      : stream === 'inorganic'
        ? 'bg-amber-50/80 text-amber-800 border-amber-200/70'
        : 'bg-teal-50/80 text-teal-800 border-teal-200/70'
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium tracking-tight whitespace-nowrap ${palette}`}
    >
      {code}
    </span>
  )
}

export function NoteTypeBadge({ type }: { type: NoteType }) {
  const m = MUTED_NOTE[type] || MUTED_NOTE.note
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${m.bg} ${m.text} ${m.border}`}
    >
      {m.label}
    </span>
  )
}

export function Avatar({
  profile,
  name,
  color,
  size = 'sm',
}: {
  profile?: Profile | null
  name?: string
  color?: string
  size?: 'xs' | 'sm' | 'md'
}) {
  const displayName = profile?.full_name || name || 'Team'
  const bg = profile?.avatar_color || color || '#0f766e'
  const dim =
    size === 'xs'
      ? 'h-5 w-5 text-[10px]'
      : size === 'md'
        ? 'h-9 w-9 text-xs'
        : 'h-7 w-7 text-[11px]'
  return (
    <span
      title={displayName}
      style={{ backgroundColor: bg }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-white ${dim}`}
    >
      {getInitials(displayName)}
    </span>
  )
}
