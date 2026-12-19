import type { ContentItem, ContentStatus, NoteType } from '../types/database'

export const STATUS_META: Record<
  ContentStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  idea: {
    label: 'Idea',
    bg: 'bg-slate-100',
    text: 'text-slate-700',
    dot: 'bg-slate-400',
    border: 'border-slate-200',
  },
  scripting: {
    label: 'Scripting',
    bg: 'bg-sky-50',
    text: 'text-sky-700',
    dot: 'bg-sky-500',
    border: 'border-sky-200',
  },
  review: {
    label: 'Founder Review',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
  },
  approved: {
    label: 'Approved',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  production: {
    label: 'In Production',
    bg: 'bg-indigo-50',
    text: 'text-indigo-700',
    dot: 'bg-indigo-500',
    border: 'border-indigo-200',
  },
  published: {
    label: 'Published',
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    dot: 'bg-teal-600',
    border: 'border-teal-200',
  },
  analyzing: {
    label: 'Analyzing',
    bg: 'bg-cyan-50',
    text: 'text-cyan-800',
    dot: 'bg-cyan-600',
    border: 'border-cyan-200',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-zinc-100',
    text: 'text-zinc-500',
    dot: 'bg-zinc-400',
    border: 'border-zinc-200',
  },
}

export const STATUS_ORDER: ContentStatus[] = [
  'idea',
  'scripting',
  'review',
  'approved',
  'production',
  'published',
  'analyzing',
  'archived',
]

export const NOTE_TYPE_META: Record<
  NoteType,
  { label: string; bg: string; text: string; border: string }
> = {
  note: {
    label: 'Note',
    bg: 'bg-slate-50',
    text: 'text-slate-700',
    border: 'border-slate-200',
  },
  idea: {
    label: 'Idea',
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
  },
  feedback: {
    label: 'Feedback',
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
  },
  change_request: {
    label: 'Needs Change',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  approval: {
    label: 'Approved',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    border: 'border-emerald-200',
  },
}

export const ROLE_LABELS: Record<string, string> = {
  founder: 'Founder',
  'co-founder': 'Co-Founder',
  admin: 'Admin',
  intern: 'Intern',
  editor: 'Editor',
  team: 'Team',
}

export function formatRole(role: string | null | undefined): string {
  const cleaned = (role || '').trim()
  if (!cleaned) return 'Team'
  return ROLE_LABELS[cleaned.toLowerCase()] || cleaned
}

export const PLATFORMS = [
  'Instagram Reels',
  'YouTube Shorts',
  'Meta Ads',
  'LinkedIn',
  'YouTube Long',
  'WhatsApp Status',
]

export const FORMATS = [
  'AI Video',
  'Product Demo',
  'Founder Talking Head',
  'UGC / Influencer',
  'Testimonial',
  'Static / Carousel',
]

export const PILLARS = [
  'Clinic Pain Points',
  'Product-in-Action Demos',
  "Marketing Alone Isn't Enough",
  'Social Proof & Founder Story',
]

export const SPECIALTIES = [
  'All Clinics',
  'Dental',
  'Dermatology',
  'Physiotherapy',
  'Eye Care',
  'Paediatric',
  'Gynaecology',
  'ENT',
  'General Physician',
]

export const CHARACTERS = [
  'Smart Doctor',
  'Receptionist (Saree)',
  'Funny Character',
  'Male Patient',
  'Female Patient',
]

export const CTA_TYPES = [
  '14-day free trial',
  '30-min demo',
  'WhatsApp inquiry',
  'Follow / Share',
]

export function formatNumber(n: number | null | undefined): string {
  const num = Number(n || 0)
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`
  if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}K`
  return num.toLocaleString('en-IN')
}

export function formatINR(n: number | null | undefined): string {
  const num = Number(n || 0)
  return `₹${num.toLocaleString('en-IN', { maximumFractionDigits: 0 })}`
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatRelativeTime(iso: string | null | undefined): string {
  if (!iso) return '—'
  const now = Date.now()
  const then = new Date(iso).getTime()
  const diffSec = Math.max(0, Math.floor((now - then) / 1000))
  if (diffSec < 60) return 'just now'
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`
  if (diffSec < 604800) return `${Math.floor(diffSec / 86400)}d ago`
  return formatDate(iso)
}

export function getEngagementRate(item: Pick<ContentItem, 'views' | 'likes' | 'comments_count' | 'shares' | 'saves'>): number {
  if (!item.views || item.views <= 0) return 0
  const total = Number(item.likes) + Number(item.comments_count) + Number(item.shares) + Number(item.saves)
  return Number(((total / item.views) * 100).toFixed(2))
}

export function getSaveRate(item: Pick<ContentItem, 'views' | 'saves'>): number {
  if (!item.views || item.views <= 0) return 0
  return Number(((Number(item.saves) / item.views) * 100).toFixed(2))
}

export function getCPL(item: Pick<ContentItem, 'ad_spend_inr' | 'leads'>): number | null {
  if (!item.leads || item.leads <= 0 || !item.ad_spend_inr) return null
  return Number((Number(item.ad_spend_inr) / Number(item.leads)).toFixed(0))
}

export function getInitials(name: string): string {
  const parts = (name || 'U').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export function padSeq(n: number): string {
  return String(n).padStart(2, '0')
}

export function safeExternalUrl(url: string): string {
  const trimmed = (url || '').trim()
  if (!trimmed) return ''
  if (/^https?:\/\//i.test(trimmed)) return trimmed
  return `https://${trimmed}`
}
