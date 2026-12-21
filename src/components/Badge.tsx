import type { ContentStatus, ContentStream, NoteType, Profile, SeriesKind } from '../types/database'
import { getInitials } from '../lib/format'

const MUTED_STATUS: Record<
  ContentStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  idea: {
    label: 'Idea',
    bg: 'bg-[#F4F2EC]',
    text: 'text-[#6E675D]',
    dot: 'bg-[#A69E92]',
    border: 'border-[#E8E3DA]',
  },
  scripting: {
    label: 'Scripting',
    bg: 'bg-[#F7F5F0]',
    text: 'text-[#544D44]',
    dot: 'bg-[#8A8175]',
    border: 'border-[#E3DDD2]',
  },
  review: {
    label: 'In Review',
    bg: 'bg-[#FEF6E8]',
    text: 'text-[#9A6012]',
    dot: 'bg-[#D99026]',
    border: 'border-[#F2DEC0]',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-[#EEF7F2]',
    text: 'text-[#1E6B47]',
    dot: 'bg-[#2B8A5C]',
    border: 'border-[#CEE6D8]',
  },
  production: {
    label: 'Production',
    bg: 'bg-[#FDF0EB]',
    text: 'text-[#B54325]',
    dot: 'bg-[#D96343]',
    border: 'border-[#F3D0C4]',
  },
  published: {
    label: 'Published',
    bg: 'bg-[#FDF0EB]',
    text: 'text-[#9C351B]',
    dot: 'bg-[#D96343]',
    border: 'border-[#EEC4B5]',
  },
  analyzing: {
    label: 'Analyzing',
    bg: 'bg-[#F4F2EC]',
    text: 'text-[#4F473E]',
    dot: 'bg-[#C35032]',
    border: 'border-[#E2DBD0]',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-[#FAF9F6]',
    text: 'text-[#9B9388]',
    dot: 'bg-[#C9C2B8]',
    border: 'border-[#ECE7DF]',
  },
}

const MUTED_NOTE: Record<
  NoteType,
  { label: string; bg: string; text: string; border: string }
> = {
  note: {
    label: 'Note',
    bg: 'bg-[#F4F2EC]',
    text: 'text-[#544D44]',
    border: 'border-[#E3DDD2]',
  },
  idea: {
    label: 'Idea',
    bg: 'bg-[#FDF0EB]',
    text: 'text-[#B54325]',
    border: 'border-[#F3D0C4]',
  },
  feedback: {
    label: 'Feedback',
    bg: 'bg-[#F4F2EC]',
    text: 'text-[#4F473E]',
    border: 'border-[#E3DDD2]',
  },
  change_request: {
    label: 'Needs Change',
    bg: 'bg-[#FEF6E8]',
    text: 'text-[#9A6012]',
    border: 'border-[#F2DEC0]',
  },
  approval: {
    label: 'Approved',
    bg: 'bg-[#EEF7F2]',
    text: 'text-[#1E6B47]',
    border: 'border-[#CEE6D8]',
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
      ? 'bg-[#FDF0EB] text-[#9C351B] border-[#EEC4B5]'
      : stream === 'inorganic'
        ? 'bg-[#FDF0EB] text-[#B54325] border-[#F3D0C4]'
        : 'bg-[#F4F2EC] text-[#464038] border-[#E3DDD2]'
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
  const rawBg = profile?.avatar_color || color || '#D96343'
  const bg = rawBg.toLowerCase() === '#0f766e' ? '#D96343' : rawBg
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
