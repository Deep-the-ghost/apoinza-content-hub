import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  Download,
  ExternalLink,
  Mail,
  Phone,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from 'lucide-react'
import type { Influencer, OutreachStatus, Priority } from '../types/database'
import {
  INFLUENCER_PLATFORMS,
  OUTREACH_STATUS_META,
  OUTREACH_STATUS_ORDER,
  PRIORITY_META,
  SPECIALTIES,
  formatShortDate,
  isPastDate,
  safeExternalUrl,
  sanitizeTelHref,
} from '../lib/format'

type QuickFilter =
  | 'all'
  | 'not_contacted'
  | 'contacted'
  | 'replied_negotiating'
  | 'agreed'

interface InfluencerFormState {
  name: string
  clinic_name: string
  specialty: string
  city: string
  platform: string
  handle: string
  social_url: string
  secondary_url: string
  followers: string
  followers_count: string
  phone_number: string
  email_address: string
  contact_source: string
  contacted: boolean
  outreach_status: OutreachStatus
  next_followup_date: string
  outcome: string
  fit_notes: string
  estimated_fee_inr: string
  priority: Priority
}

const EMPTY_FORM: InfluencerFormState = {
  name: '',
  clinic_name: '',
  specialty: 'Dental',
  city: '',
  platform: 'Instagram',
  handle: '',
  social_url: '',
  secondary_url: '',
  followers: '',
  followers_count: '',
  phone_number: '',
  email_address: '',
  contact_source: '',
  contacted: false,
  outreach_status: 'not_contacted',
  next_followup_date: '',
  outcome: '',
  fit_notes: '',
  estimated_fee_inr: '',
  priority: 'medium',
}

function toFormState(inf: Influencer | null): InfluencerFormState {
  if (!inf) return EMPTY_FORM
  return {
    name: inf.name || '',
    clinic_name: inf.clinic_name || '',
    specialty: inf.specialty || '',
    city: inf.city || '',
    platform: inf.platform || 'Instagram',
    handle: inf.handle || '',
    social_url: inf.social_url || '',
    secondary_url: inf.secondary_url || '',
    followers: inf.followers || '',
    followers_count: inf.followers_count ? String(inf.followers_count) : '',
    phone_number: inf.phone_number || '',
    email_address: inf.email_address || '',
    contact_source: inf.contact_source || '',
    contacted: Boolean(inf.contacted),
    outreach_status: inf.outreach_status || 'not_contacted',
    next_followup_date: inf.next_followup_date || '',
    outcome: inf.outcome || '',
    fit_notes: inf.fit_notes || '',
    estimated_fee_inr: inf.estimated_fee_inr != null ? String(inf.estimated_fee_inr) : '',
    priority: inf.priority || 'medium',
  }
}

function parseFollowersCount(rawText: string, explicitCount: string): number {
  const manual = Number(explicitCount.replace(/[^\d]/g, ''))
  if (explicitCount.trim() && Number.isFinite(manual) && manual >= 0) return manual
  const cleaned = rawText.trim().toUpperCase().replace(/,/g, '')
  const match = cleaned.match(/([\d.]+)\s*([KMB])?/)
  if (!match) return 0
  const base = Number(match[1])
  if (!Number.isFinite(base)) return 0
  const mult = match[2] === 'M' ? 1_000_000 : match[2] === 'B' ? 1_000_000_000 : match[2] === 'K' ? 1_000 : 1
  return Math.round(base * mult)
}

function csvCell(value: unknown): string {
  const str = String(value ?? '').replace(/\r?\n/g, ' ')
  return `"${str.replace(/"/g, '""')}"`
}

function exportInfluencersCsv(rows: Influencer[]) {
  const headers = [
    'Name',
    'Clinic',
    'Specialty',
    'City',
    'Platform',
    'Handle',
    'Social URL',
    'Secondary URL',
    'Followers',
    'Followers Count',
    'Phone',
    'Email',
    'Contact Source',
    'Contacted',
    'Outreach Status',
    'Last Contacted',
    'Next Follow-up',
    'Outcome',
    'Fit Notes',
    'Estimated Fee (INR)',
    'Priority',
  ]
  const lines = [
    headers.map(csvCell).join(','),
    ...rows.map((r) =>
      [
        r.name,
        r.clinic_name,
        r.specialty,
        r.city,
        r.platform,
        r.handle,
        r.social_url,
        r.secondary_url,
        r.followers,
        r.followers_count || 0,
        r.phone_number,
        r.email_address,
        r.contact_source,
        r.contacted ? 'Yes' : 'No',
        OUTREACH_STATUS_META[r.outreach_status]?.label || r.outreach_status,
        r.last_contacted_at ? formatShortDate(r.last_contacted_at) : '',
        r.next_followup_date || '',
        r.outcome,
        r.fit_notes,
        r.estimated_fee_inr ?? '',
        PRIORITY_META[r.priority]?.label || r.priority,
      ]
        .map(csvCell)
        .join(','),
    ),
  ]
  const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  const stamp = new Date().toISOString().slice(0, 10)
  link.download = `apoinza-influencers-${stamp}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const INPUT_CLS =
  'w-full rounded-xl border border-[#E8E3DA] bg-white px-3.5 py-2.5 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#9B9388] focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15'

const AVATAR_TONES = [
  'bg-[#FDF0EB] text-[#B54325]',
  'bg-[#F4F2EC] text-[#464038]',
  'bg-emerald-50 text-emerald-800',
  'bg-sky-50 text-sky-800',
  'bg-amber-50 text-amber-800',
  'bg-indigo-50 text-indigo-800',
]

function getInitials(name: string): string {
  const clean = name.replace(/^(dr\.?|prof\.?)\s+/i, '').trim()
  const parts = clean.split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'DR'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

function getAvatarTone(name: string): string {
  let hash = 0
  for (let i = 0; i < name.length; i += 1) hash = (hash + name.charCodeAt(i)) % AVATAR_TONES.length
  return AVATAR_TONES[hash]
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      title={`Copy ${label}`}
      aria-label={`Copy ${label}`}
      onClick={(e) => {
        e.stopPropagation()
        void navigator.clipboard.writeText(value)
        setCopied(true)
        setTimeout(() => setCopied(false), 1400)
      }}
      className="shrink-0 rounded-md p-1 text-[#C9C1B5] transition hover:bg-[#F4F2EC] hover:text-[#464038] group-hover/contact:text-[#6E675D]"
    >
      {copied ? (
        <Check className="h-3.5 w-3.5 text-emerald-600" />
      ) : (
        <Copy className="h-3.5 w-3.5" />
      )}
    </button>
  )
}

export function InfluencersView({
  influencers,
  createOpen,
  onOpenCreate,
  onCloseCreate,
  onCreate,
  onUpdate,
  onDelete,
}: {
  influencers: Influencer[]
  createOpen: boolean
  onOpenCreate: () => void
  onCloseCreate: () => void
  onCreate: (payload: Omit<Influencer, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>) => Promise<void>
  onUpdate: (id: string, patch: Partial<Influencer>, toastMsg?: string) => Promise<void>
  onDelete: (target: Influencer) => Promise<void>
}) {
  const [query, setQuery] = useState('')
  const [quickFilter, setQuickFilter] = useState<QuickFilter>('all')
  const [specialtyFilter, setSpecialtyFilter] = useState('all')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [editing, setEditing] = useState<Influencer | null>(null)
  const [focusOutcome, setFocusOutcome] = useState(false)

  const kpis = useMemo(() => {
    const total = influencers.length
    const contacted = influencers.filter((i) => i.contacted).length
    const replied = influencers.filter(
      (i) => i.outreach_status === 'replied' || i.outreach_status === 'negotiating',
    ).length
    const agreed = influencers.filter(
      (i) => i.outreach_status === 'agreed' || i.outreach_status === 'completed',
    ).length
    return { total, contacted, replied, agreed }
  }, [influencers])

  const specialtyOptions = useMemo(() => {
    const set = new Set<string>()
    for (const inf of influencers) {
      const sp = (inf.specialty || '').trim()
      if (sp) set.add(sp)
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b))
  }, [influencers])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return influencers
      .filter((i) => {
        if (quickFilter === 'not_contacted' && i.contacted) return false
        if (quickFilter === 'contacted' && !i.contacted) return false
        if (
          quickFilter === 'replied_negotiating' &&
          i.outreach_status !== 'replied' &&
          i.outreach_status !== 'negotiating'
        ) {
          return false
        }
        if (
          quickFilter === 'agreed' &&
          i.outreach_status !== 'agreed' &&
          i.outreach_status !== 'completed'
        ) {
          return false
        }
        if (specialtyFilter !== 'all' && (i.specialty || '').trim() !== specialtyFilter) return false
        if (!q) return true
        return [
          i.name,
          i.clinic_name,
          i.city,
          i.specialty,
          i.handle,
          i.email_address,
          i.phone_number,
          i.outcome,
          i.platform,
        ].some((field) => (field || '').toLowerCase().includes(q))
      })
      .sort((a, b) => {
        const pDiff = (PRIORITY_META[a.priority]?.rank ?? 9) - (PRIORITY_META[b.priority]?.rank ?? 9)
        if (pDiff !== 0) return pDiff
        return (b.followers_count || 0) - (a.followers_count || 0) || a.name.localeCompare(b.name)
      })
  }, [influencers, query, quickFilter, specialtyFilter])

  async function handleToggleContacted(inf: Influencer) {
    setBusyId(inf.id)
    try {
      if (!inf.contacted) {
        const nextStatus: OutreachStatus =
          inf.outreach_status === 'not_contacted' ? 'dm_sent' : inf.outreach_status
        await onUpdate(
          inf.id,
          {
            contacted: true,
            outreach_status: nextStatus,
            last_contacted_at: new Date().toISOString(),
          },
          `Marked ${inf.name} as contacted`,
        )
      } else {
        const resetStatus =
          inf.outreach_status === 'dm_sent' ||
          inf.outreach_status === 'email_sent' ||
          inf.outreach_status === 'whatsapp_sent'
            ? 'not_contacted'
            : inf.outreach_status
        await onUpdate(
          inf.id,
          {
            contacted: false,
            outreach_status: resetStatus,
            last_contacted_at: null,
          },
          `Marked ${inf.name} as not contacted`,
        )
      }
    } finally {
      setBusyId(null)
    }
  }

  async function handleStatusChange(inf: Influencer, status: OutreachStatus) {
    setBusyId(inf.id)
    try {
      const patch: Partial<Influencer> = { outreach_status: status }
      if (status === 'not_contacted') {
        patch.contacted = false
        patch.last_contacted_at = null
      } else {
        patch.contacted = true
        if (!inf.last_contacted_at) {
          patch.last_contacted_at = new Date().toISOString()
        }
      }
      await onUpdate(
        inf.id,
        patch,
        `${inf.name}: ${OUTREACH_STATUS_META[status].label}`,
      )
    } finally {
      setBusyId(null)
    }
  }

  const filterPills: { id: QuickFilter; label: string }[] = [
    { id: 'all', label: 'All' },
    { id: 'not_contacted', label: 'Not Contacted' },
    { id: 'contacted', label: 'Contacted' },
    { id: 'replied_negotiating', label: 'Replied' },
    { id: 'agreed', label: 'Agreed' },
  ]

  const hasFilters = query.trim() !== '' || quickFilter !== 'all' || specialtyFilter !== 'all'

  return (
    <div className="space-y-6">
      {/* Simple 1-line Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.02em] text-[#1F1C18]">
            Creator directory
          </h2>
          <span className="text-[13px] text-[#6E675D] tabular-nums">
            {kpis.total} verified doctors
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => exportInfluencersCsv(filtered)}
            disabled={filtered.length === 0}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E8E3DA] bg-white px-3.5 py-2 text-[13px] font-medium text-[#464038] transition hover:bg-[#FAF9F6] disabled:opacity-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add
          </button>
        </div>
      </div>

      {/* Ultra-clean 4-number strip */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="surface-card px-5 py-4.5">
          <p className="font-display text-[32px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {kpis.total}
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#6E675D]">Total doctors</p>
        </div>
        <div className="surface-card px-5 py-4.5">
          <p className="font-display text-[32px] font-medium leading-none tracking-[-0.025em] text-[#D96343] tabular-nums">
            {kpis.contacted}
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#6E675D]">Contacted</p>
        </div>
        <div className="surface-card px-5 py-4.5">
          <p className="font-display text-[32px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {kpis.replied}
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#6E675D]">Replied</p>
        </div>
        <div className="surface-card px-5 py-4.5">
          <p className="font-display text-[32px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {kpis.agreed}
          </p>
          <p className="mt-1.5 text-[12.5px] text-[#6E675D]">Agreed</p>
        </div>
      </div>

      {/* Single Clean Search & Filter Bar */}
      <div className="surface-card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative flex-1 lg:max-w-sm">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B9388]"
            aria-hidden="true"
          />
          <input
            type="search"
            name="influencer_search"
            aria-label="Search doctors"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name, clinic, city, handle…"
            className="w-full rounded-xl border border-[#E8E3DA] bg-[#F4F2EC] py-2 pl-9 pr-3 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#9B9388] focus:border-[#D96343] focus:bg-white focus:ring-2 focus:ring-[#D96343]/15"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center gap-1">
            {filterPills.map((pill) => {
              const active = quickFilter === pill.id
              return (
                <button
                  key={pill.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setQuickFilter(pill.id)}
                  className={`rounded-lg px-3 py-1.5 text-[12.5px] font-medium transition ${
                    active
                      ? 'bg-[#1F1C18] text-white'
                      : 'text-[#575046] hover:bg-[#F4F2EC] hover:text-[#1F1C18]'
                  }`}
                >
                  {pill.label}
                </button>
              )
            })}
          </div>

          <select
            aria-label="Filter by specialty"
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="rounded-xl border border-[#E8E3DA] bg-white px-3 py-1.5 text-[12.5px] font-medium text-[#464038] outline-none focus:border-[#D96343]"
          >
            <option value="all">All specialties</option>
            {specialtyOptions.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setQuickFilter('all')
                setSpecialtyFilter('all')
              }}
              className="px-1.5 text-[12px] font-medium text-[#D96343] hover:underline"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="surface-card px-6 py-16 text-center">
          <Users className="mx-auto h-7 w-7 text-[#C9C1B5]" aria-hidden="true" />
          <p className="mt-3 text-[15px] font-semibold text-[#1F1C18]">
            {influencers.length === 0 ? 'No doctors added yet' : 'No matching doctors'}
          </p>
          <p className="mx-auto mt-1 max-w-sm text-[13.5px] text-[#6E675D]">
            {influencers.length === 0
              ? 'Add clinic-owning doctors to track outreach, contacts, and replies.'
              : 'Try a different filter or search term.'}
          </p>
          {influencers.length === 0 ? (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-[#D96343] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#C35032]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Doctor
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setQuickFilter('all')
                setSpecialtyFilter('all')
              }}
              className="mt-5 rounded-xl border border-[#E8E3DA] bg-white px-4 py-2 text-[13px] font-medium text-[#464038] hover:bg-[#FAF9F6]"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Spacious 5-Column Desktop Table */}
          <div className="surface-card hidden overflow-hidden lg:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="border-b border-[#E8E3DA] bg-[#FAFAF8] text-[11px] font-semibold tracking-[0.06em] text-[#6E675D] uppercase">
                    <th className="px-6 py-3.5">Doctor</th>
                    <th className="px-4 py-3.5">Niche &amp; Reach</th>
                    <th className="px-4 py-3.5">Contact</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-6 py-3.5 text-right">Next Step</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1]">
                  {filtered.map((inf) => {
                    const sMeta =
                      OUTREACH_STATUS_META[inf.outreach_status] || OUTREACH_STATUS_META.not_contacted
                    const overdue =
                      inf.next_followup_date &&
                      !['agreed', 'completed', 'declined'].includes(inf.outreach_status) &&
                      isPastDate(inf.next_followup_date)
                    const isBusy = busyId === inf.id
                    return (
                      <tr
                        key={inf.id}
                        onClick={() => {
                          setFocusOutcome(false)
                          setEditing(inf)
                        }}
                        className="group cursor-pointer transition-colors hover:bg-[#F4F2EC]"
                      >
                        {/* 1. Doctor */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-3.5">
                            <div
                              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${getAvatarTone(
                                inf.name,
                              )}`}
                            >
                              {getInitials(inf.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-[14px] font-semibold text-[#1F1C18] transition-colors group-hover:text-[#D96343]">
                                {inf.name}
                              </p>
                              <p className="mt-0.5 max-w-[240px] truncate text-[12.5px] text-[#6E675D]">
                                {[inf.clinic_name, inf.city].filter(Boolean).join(' · ') || '—'}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* 2. Niche & Reach */}
                        <td className="px-4 py-4">
                          <p className="text-[13.5px] text-[#2E2A25]">
                            <span>{inf.specialty || 'Healthcare'}</span>
                            {inf.followers && (
                              <span className="ml-1.5 font-semibold text-[#1F1C18] tabular-nums">
                                · {inf.followers}
                              </span>
                            )}
                          </p>
                          <a
                            href={safeExternalUrl(inf.social_url)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="mt-0.5 inline-flex items-center gap-1 text-[12px] text-[#6E675D] transition hover:text-[#D96343]"
                          >
                            <span className="max-w-[160px] truncate">
                              {inf.handle || inf.platform || 'Profile'}
                            </span>
                            <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                          </a>
                        </td>

                        {/* 3. Contact */}
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          {inf.email_address || inf.phone_number ? (
                            <div className="space-y-0.5 text-[12.5px]">
                              {inf.email_address && (
                                <div className="group/contact flex items-center gap-1">
                                  <a
                                    href={`mailto:${inf.email_address.trim()}`}
                                    className="max-w-[180px] truncate text-[#464038] hover:text-[#D96343] hover:underline"
                                  >
                                    {inf.email_address}
                                  </a>
                                  <CopyButton value={inf.email_address} label="email" />
                                </div>
                              )}
                              {inf.phone_number && (
                                <div className="group/contact flex items-center gap-1">
                                  <a
                                    href={sanitizeTelHref(inf.phone_number)}
                                    className="max-w-[150px] truncate text-[#575046] tabular-nums hover:text-[#D96343] hover:underline"
                                  >
                                    {inf.phone_number}
                                  </a>
                                  <CopyButton value={inf.phone_number} label="phone" />
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-[12.5px] text-[#9B9388]">DM only</span>
                          )}
                        </td>

                        {/* 4. Status */}
                        <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                          <div className="flex items-center gap-2.5">
                            <button
                              type="button"
                              role="switch"
                              aria-checked={inf.contacted}
                              aria-label={`Mark ${inf.name} as ${inf.contacted ? 'not contacted' : 'contacted'}`}
                              disabled={isBusy}
                              onClick={() => void handleToggleContacted(inf)}
                              className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors disabled:opacity-60 ${
                                inf.contacted
                                  ? 'border-[#D96343] bg-[#D96343]'
                                  : 'border-[#D9CFC0] bg-[#E8E3DA]'
                              }`}
                            >
                              <span
                                className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                                  inf.contacted ? 'translate-x-4' : 'translate-x-0.5'
                                }`}
                              />
                            </button>

                            <select
                              aria-label={`Outreach status for ${inf.name}`}
                              value={inf.outreach_status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(inf, e.target.value as OutreachStatus)
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium outline-none transition disabled:opacity-60 ${sMeta.bg} ${sMeta.text} ${sMeta.border}`}
                            >
                              {OUTREACH_STATUS_ORDER.map((st) => (
                                <option key={st} value={st} className="bg-white text-[#2E2A25]">
                                  {OUTREACH_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>

                        {/* 5. Next Step */}
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-3">
                            {(inf.next_followup_date || inf.outcome) && (
                              <span
                                className={`hidden max-w-[140px] truncate text-[12px] xl:inline ${
                                  overdue ? 'font-medium text-rose-600' : 'text-[#6E675D]'
                                }`}
                              >
                                {inf.next_followup_date
                                  ? `${overdue ? 'Overdue ' : ''}${formatShortDate(inf.next_followup_date)}`
                                  : inf.outcome}
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 text-[12.5px] font-semibold text-[#6E675D] transition group-hover:text-[#D96343]">
                              Open
                              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                            </span>
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Mobile & Tablet Card List */}
          <div className="space-y-3 lg:hidden">
            {filtered.map((inf) => {
              const sMeta =
                OUTREACH_STATUS_META[inf.outreach_status] || OUTREACH_STATUS_META.not_contacted
              const overdue =
                inf.next_followup_date &&
                !['agreed', 'completed', 'declined'].includes(inf.outreach_status) &&
                isPastDate(inf.next_followup_date)
              const isBusy = busyId === inf.id
              return (
                <div
                  key={inf.id}
                  onClick={() => {
                    setFocusOutcome(false)
                    setEditing(inf)
                  }}
                  className="surface-card cursor-pointer space-y-3 p-4.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${getAvatarTone(
                          inf.name,
                        )}`}
                      >
                        {getInitials(inf.name)}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-[14.5px] font-semibold text-[#1F1C18]">
                          {inf.name}
                        </p>
                        <p className="truncate text-[12.5px] text-[#6E675D]">
                          {[inf.specialty, inf.followers, inf.city].filter(Boolean).join(' · ')}
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 text-[12px] font-semibold text-[#D96343]">
                      Open →
                    </span>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-3 text-[12.5px]"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <a
                      href={safeExternalUrl(inf.social_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-[#464038] hover:text-[#D96343]"
                    >
                      {inf.handle || inf.platform}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    {inf.email_address ? (
                      <a href={`mailto:${inf.email_address.trim()}`} className="truncate text-[#6E675D]">
                        {inf.email_address}
                      </a>
                    ) : inf.phone_number ? (
                      <a href={sanitizeTelHref(inf.phone_number)} className="text-[#6E675D] tabular-nums">
                        {inf.phone_number}
                      </a>
                    ) : (
                      <span className="text-[#9B9388]">DM only</span>
                    )}
                  </div>

                  <div
                    className="flex items-center justify-between gap-2 border-t border-[#EFEAE1] pt-3"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      role="switch"
                      aria-checked={inf.contacted}
                      disabled={isBusy}
                      onClick={() => void handleToggleContacted(inf)}
                      className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#575046]"
                    >
                      <span
                        className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                          inf.contacted ? 'border-[#D96343] bg-[#D96343]' : 'border-[#D9CFC0] bg-[#E8E3DA]'
                        }`}
                      >
                        <span
                          className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                            inf.contacted ? 'translate-x-4' : 'translate-x-0.5'
                          }`}
                        />
                      </span>
                      {inf.contacted ? 'Contacted' : 'Not contacted'}
                    </button>

                    <select
                      aria-label={`Outreach status for ${inf.name}`}
                      value={inf.outreach_status}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleStatusChange(inf, e.target.value as OutreachStatus)
                      }
                      className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium outline-none ${sMeta.bg} ${sMeta.text} ${sMeta.border}`}
                    >
                      {OUTREACH_STATUS_ORDER.map((st) => (
                        <option key={st} value={st} className="bg-white text-[#2E2A25]">
                          {OUTREACH_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(inf.outcome || inf.next_followup_date) && (
                    <div className="surface-inset px-3 py-2 text-[12.5px] text-[#575046]">
                      {inf.outcome && <p className="leading-snug">{inf.outcome}</p>}
                      {inf.next_followup_date && (
                        <p
                          className={`mt-1 text-[11.5px] font-medium tabular-nums ${
                            overdue ? 'text-rose-600' : 'text-[#6E675D]'
                          }`}
                        >
                          {overdue ? 'Overdue · ' : 'Follow-up '}
                          {formatShortDate(inf.next_followup_date)}
                        </p>
                      )}
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        </>
      )}

      {/* Clean Slide-Over Drawer */}
      {(createOpen || editing !== null) && (
        <InfluencerDrawer
          key={editing?.id || 'new-influencer'}
          influencer={editing}
          autoFocusOutcome={focusOutcome}
          onClose={() => {
            setEditing(null)
            setFocusOutcome(false)
            onCloseCreate()
          }}
          onCreate={onCreate}
          onUpdate={onUpdate}
          onDelete={onDelete}
        />
      )}
    </div>
  )
}

function InfluencerDrawer({
  influencer,
  autoFocusOutcome,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: {
  influencer: Influencer | null
  autoFocusOutcome: boolean
  onClose: () => void
  onCreate: (payload: Omit<Influencer, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>) => Promise<void>
  onUpdate: (id: string, patch: Partial<Influencer>, toastMsg?: string) => Promise<void>
  onDelete: (target: Influencer) => Promise<void>
}) {
  const isEdit = influencer !== null
  const [initialState] = useState<InfluencerFormState>(() => toFormState(influencer))
  const [form, setForm] = useState<InfluencerFormState>(initialState)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty = useMemo(
    () => JSON.stringify(form) !== JSON.stringify(initialState),
    [form, initialState],
  )

  const handleSafeClose = useCallback(() => {
    if (saving || deleting) return
    if (isDirty && !window.confirm('Discard unsaved creator changes?')) {
      return
    }
    onClose()
  }, [saving, deleting, isDirty, onClose])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleSafeClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSafeClose])

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  function update<K extends keyof InfluencerFormState>(key: K, value: InfluencerFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Enter the doctor or creator name.')
      return
    }
    if (!form.social_url.trim()) {
      setError('Add a primary social profile URL.')
      return
    }
    if (form.email_address.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email_address.trim())) {
      setError('Enter a valid email address or leave it blank.')
      return
    }

    const normalizedStatus: OutreachStatus = form.outreach_status
    const contactedBool = normalizedStatus === 'not_contacted' ? form.contacted : true
    const finalStatus: OutreachStatus =
      contactedBool && normalizedStatus === 'not_contacted' ? 'dm_sent' : normalizedStatus

    const payload = {
      name: form.name.trim(),
      clinic_name: form.clinic_name.trim(),
      specialty: form.specialty.trim(),
      city: form.city.trim(),
      platform: form.platform.trim() || 'Instagram',
      handle: form.handle.trim(),
      social_url: safeExternalUrl(form.social_url),
      secondary_url: form.secondary_url.trim() ? safeExternalUrl(form.secondary_url) : '',
      followers: form.followers.trim(),
      followers_count: parseFollowersCount(form.followers, form.followers_count),
      phone_number: form.phone_number.trim(),
      email_address: form.email_address.trim(),
      contact_source: form.contact_source.trim(),
      contacted: contactedBool,
      outreach_status: finalStatus,
      last_contacted_at: contactedBool
        ? influencer?.last_contacted_at || new Date().toISOString()
        : null,
      next_followup_date: form.next_followup_date.trim() || null,
      outcome: form.outcome.trim(),
      fit_notes: form.fit_notes.trim(),
      estimated_fee_inr:
        form.estimated_fee_inr.trim() === ''
          ? null
          : Math.max(0, Math.round(Number(form.estimated_fee_inr))),
      priority: form.priority,
    }

    setSaving(true)
    setError(null)
    try {
      if (isEdit && influencer) {
        await onUpdate(influencer.id, payload, `Saved ${payload.name}`)
      } else {
        await onCreate(payload)
      }
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save creator. Try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete() {
    if (!influencer) return
    setDeleting(true)
    try {
      await onDelete(influencer)
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete creator.')
      setDeleting(false)
    }
  }

  const specialtySuggestions = Array.from(
    new Set([
      'Dental',
      'Dermatology',
      'Physiotherapy',
      'Eye Care',
      'Paediatric',
      'Gynaecology',
      'ENT',
      'General Physician',
      'Healthcare Creator',
      ...SPECIALTIES.filter((s) => s !== 'All Clinics'),
    ]),
  )

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1C18]/30 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleSafeClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isEdit ? form.name : 'Add doctor'}
        className="flex h-full w-full max-w-lg flex-col border-l border-[#E8E3DA] bg-white shadow-2xl"
      >
        {/* Header */}
        <header className="shrink-0 border-b border-[#EFEAE1] px-6 py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate font-display text-[22px] font-medium tracking-[-0.02em] text-[#1F1C18]">
                {isEdit ? form.name || influencer?.name : 'Add Doctor'}
              </h3>
              <p className="mt-0.5 text-[13px] text-[#6E675D]">
                {isEdit
                  ? [form.clinic_name, form.specialty, form.city].filter(Boolean).join(' · ') ||
                    'Clinic profile'
                  : 'Track outreach, replies, and contact info'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleSafeClose}
              aria-label="Close drawer"
              className="rounded-lg p-1.5 text-[#9B9388] transition hover:bg-[#F4F2EC] hover:text-[#464038]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>

          {isEdit && (form.social_url || form.secondary_url || form.phone_number || form.email_address) && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {form.social_url && (
                <a
                  href={safeExternalUrl(form.social_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F2EC] px-3 py-1.5 text-[12px] font-medium text-[#464038] transition hover:bg-[#FDF0EB] hover:text-[#D96343]"
                >
                  {form.platform || 'Social'}
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {form.secondary_url && (
                <a
                  href={safeExternalUrl(form.secondary_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F2EC] px-3 py-1.5 text-[12px] font-medium text-[#464038] transition hover:bg-[#FDF0EB] hover:text-[#D96343]"
                >
                  Website
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
              {form.phone_number && (
                <a
                  href={sanitizeTelHref(form.phone_number)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F2EC] px-3 py-1.5 text-[12px] font-medium text-[#464038] transition hover:bg-[#FDF0EB] hover:text-[#D96343]"
                >
                  <Phone className="h-3 w-3" />
                  Call
                </a>
              )}
              {form.email_address && (
                <a
                  href={`mailto:${form.email_address.trim()}`}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#F4F2EC] px-3 py-1.5 text-[12px] font-medium text-[#464038] transition hover:bg-[#FDF0EB] hover:text-[#D96343]"
                >
                  <Mail className="h-3 w-3" />
                  Email
                </a>
              )}
            </div>
          )}
        </header>

        {/* Scrollable Body */}
        <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-6 overflow-y-auto px-6 py-6">
            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-700"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {/* Outreach */}
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-[11px] font-semibold tracking-[0.06em] text-[#6E675D] uppercase">
                  Outreach
                </h4>
                <label className="inline-flex cursor-pointer items-center gap-2 text-[12.5px] font-medium text-[#464038]">
                  <button
                    type="button"
                    role="switch"
                    aria-checked={form.contacted}
                    onClick={() => {
                      const next = !form.contacted
                      setForm((prev) => ({
                        ...prev,
                        contacted: next,
                        outreach_status:
                          next && prev.outreach_status === 'not_contacted'
                            ? 'dm_sent'
                            : !next &&
                                ['dm_sent', 'email_sent', 'whatsapp_sent'].includes(prev.outreach_status)
                              ? 'not_contacted'
                              : prev.outreach_status,
                      }))
                    }}
                    className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full border transition-colors ${
                      form.contacted ? 'border-[#D96343] bg-[#D96343]' : 'border-[#D9CFC0] bg-[#E8E3DA]'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${
                        form.contacted ? 'translate-x-4' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                  <span>Contacted</span>
                </label>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="dr-status" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Status
                  </label>
                  <select
                    id="dr-status"
                    value={form.outreach_status}
                    onChange={(e) => {
                      const st = e.target.value as OutreachStatus
                      setForm((prev) => ({
                        ...prev,
                        outreach_status: st,
                        contacted: st !== 'not_contacted',
                      }))
                    }}
                    className={INPUT_CLS}
                  >
                    {OUTREACH_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {OUTREACH_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="dr-followup" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Follow-up
                  </label>
                  <input
                    id="dr-followup"
                    type="date"
                    value={form.next_followup_date}
                    onChange={(e) => update('next_followup_date', e.target.value)}
                    className={INPUT_CLS}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="dr-outcome" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                  Outcome
                </label>
                <textarea
                  id="dr-outcome"
                  rows={3}
                  autoFocus={autoFocusOutcome}
                  value={form.outcome}
                  onChange={(e) => update('outcome', e.target.value)}
                  placeholder="Log replies, quoted fee, or next steps…"
                  className={INPUT_CLS}
                />
              </div>

              <div>
                <label htmlFor="dr-fit" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                  Notes
                </label>
                <textarea
                  id="dr-fit"
                  rows={2}
                  value={form.fit_notes}
                  onChange={(e) => update('fit_notes', e.target.value)}
                  placeholder="Why they fit Apoinza, tone, clinic size…"
                  className={INPUT_CLS}
                />
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                <div>
                  <label htmlFor="dr-fee" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Est. fee (INR)
                  </label>
                  <input
                    id="dr-fee"
                    type="number"
                    min={0}
                    step={500}
                    value={form.estimated_fee_inr}
                    onChange={(e) => update('estimated_fee_inr', e.target.value)}
                    placeholder="5000"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>
                <div>
                  <label htmlFor="dr-priority" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Priority
                  </label>
                  <select
                    id="dr-priority"
                    value={form.priority}
                    onChange={(e) => update('priority', e.target.value as Priority)}
                    className={INPUT_CLS}
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>
            </section>

            {/* Profile */}
            <section className="space-y-4 border-t border-[#EFEAE1] pt-6">
              <h4 className="text-[11px] font-semibold tracking-[0.06em] text-[#6E675D] uppercase">
                Profile &amp; Contact
              </h4>

              <div className="grid grid-cols-2 gap-3.5">
                <div className="col-span-2">
                  <label htmlFor="dr-name" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Doctor Name *
                  </label>
                  <input
                    id="dr-name"
                    required
                    value={form.name}
                    onChange={(e) => update('name', e.target.value)}
                    placeholder="Dr. Aditi Sharma"
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="dr-clinic" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Clinic
                  </label>
                  <input
                    id="dr-clinic"
                    value={form.clinic_name}
                    onChange={(e) => update('clinic_name', e.target.value)}
                    placeholder="SmileCare Dental"
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="dr-city" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    City
                  </label>
                  <input
                    id="dr-city"
                    value={form.city}
                    onChange={(e) => update('city', e.target.value)}
                    placeholder="Mumbai"
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="dr-specialty" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Specialty
                  </label>
                  <input
                    id="dr-specialty"
                    list="dr-specialty-list"
                    value={form.specialty}
                    onChange={(e) => update('specialty', e.target.value)}
                    placeholder="Dental"
                    className={INPUT_CLS}
                  />
                  <datalist id="dr-specialty-list">
                    {specialtySuggestions.map((s) => (
                      <option key={s} value={s} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label htmlFor="dr-followers" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Followers
                  </label>
                  <input
                    id="dr-followers"
                    value={form.followers}
                    onChange={(e) => update('followers', e.target.value)}
                    placeholder="18.5K"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>

                <div>
                  <label htmlFor="dr-platform" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Platform
                  </label>
                  <select
                    id="dr-platform"
                    value={form.platform}
                    onChange={(e) => update('platform', e.target.value)}
                    className={INPUT_CLS}
                  >
                    {INFLUENCER_PLATFORMS.map((p) => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                    {!INFLUENCER_PLATFORMS.includes(form.platform) && form.platform && (
                      <option value={form.platform}>{form.platform}</option>
                    )}
                  </select>
                </div>

                <div>
                  <label htmlFor="dr-handle" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Handle
                  </label>
                  <input
                    id="dr-handle"
                    value={form.handle}
                    onChange={(e) => update('handle', e.target.value)}
                    placeholder="@draditisharma"
                    className={INPUT_CLS}
                  />
                </div>

                <div className="col-span-2">
                  <label htmlFor="dr-social-url" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Profile URL *
                  </label>
                  <input
                    id="dr-social-url"
                    type="url"
                    required
                    value={form.social_url}
                    onChange={(e) => update('social_url', e.target.value)}
                    placeholder="https://instagram.com/draditisharma"
                    className={INPUT_CLS}
                  />
                </div>

                <div className="col-span-2">
                  <label htmlFor="dr-secondary-url" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Website URL
                  </label>
                  <input
                    id="dr-secondary-url"
                    type="url"
                    value={form.secondary_url}
                    onChange={(e) => update('secondary_url', e.target.value)}
                    placeholder="https://clinicwebsite.com"
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="dr-email" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Email
                  </label>
                  <input
                    id="dr-email"
                    type="email"
                    value={form.email_address}
                    onChange={(e) => update('email_address', e.target.value)}
                    placeholder="clinic@example.com"
                    className={INPUT_CLS}
                  />
                </div>

                <div>
                  <label htmlFor="dr-phone" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Phone
                  </label>
                  <input
                    id="dr-phone"
                    type="tel"
                    value={form.phone_number}
                    onChange={(e) => update('phone_number', e.target.value)}
                    placeholder="+91 98200 00000"
                    className={`${INPUT_CLS} tabular-nums`}
                  />
                </div>

                <div className="col-span-2">
                  <label htmlFor="dr-source" className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Contact source
                  </label>
                  <input
                    id="dr-source"
                    value={form.contact_source}
                    onChange={(e) => update('contact_source', e.target.value)}
                    placeholder="Instagram bio, clinic website, Google Maps…"
                    className={INPUT_CLS}
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Sticky Footer */}
          <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-[#EFEAE1] bg-[#FAFAF8] px-6 py-4">
            <div>
              {isEdit && influencer && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              )}
              {isEdit && influencer && confirmDelete && (
                <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[12px]">
                  <span className="font-medium text-rose-800">Delete?</span>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => void handleConfirmDelete()}
                    className="rounded bg-rose-600 px-2 py-0.5 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                  >
                    {deleting ? '…' : 'Yes'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded p-0.5 text-[#6E675D] hover:bg-white"
                    aria-label="Cancel delete"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleSafeClose}
                className="rounded-xl border border-[#E8E3DA] bg-white px-4 py-2 text-[13px] font-medium text-[#464038] transition hover:bg-[#FAF9F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="btn-accent rounded-xl px-4 py-2 text-[13px] font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving…' : isEdit ? 'Save' : 'Add Doctor'}
              </button>
            </div>
          </footer>
        </form>
      </div>
    </div>
  )
}
