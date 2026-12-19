import type { ContentStatus, ContentStream, NoteType, Profile, SeriesKind } from '../types/database'
import { NOTE_TYPE_META, STATUS_META, getInitials } from '../lib/format'

export function StatusBadge({ status }: { status: ContentStatus }) {
  const m = STATUS_META[status] || STATUS_META.idea
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${m.bg} ${m.text} ${m.border}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${m.dot}`} />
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
      ? 'bg-rose-50 text-rose-800 border-rose-200'
      : stream === 'inorganic'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-teal-50 text-teal-800 border-teal-200'
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight whitespace-nowrap ${palette}`}
    >
      {code}
    </span>
  )
}

export function NoteTypeBadge({ type }: { type: NoteType }) {
  const m = NOTE_TYPE_META[type] || NOTE_TYPE_META.note
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${m.bg} ${m.text} ${m.border}`}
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
      ? 'h-5 w-5 text-[9px]'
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
