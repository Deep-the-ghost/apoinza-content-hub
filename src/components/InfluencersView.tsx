import { type FormEvent, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  Check,
  Download,
  ExternalLink,
  Mail,
  Pencil,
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
  formatINR,
  formatShortDate,
  isPastDate,
  safeExternalUrl,
  sanitizeTelHref,
} from '../lib/format'
import { Modal } from './Modal'

type QuickFilter =
  | 'all'
  | 'not_contacted'
  | 'contacted'
  | 'replied_negotiating'
  | 'agreed'
  | 'has_contact'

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
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all')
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
    const withContact = influencers.filter(
      (i) => Boolean((i.email_address || '').trim() || (i.phone_number || '').trim()),
    ).length
    return { total, contacted, replied, agreed, withContact }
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
        if (
          quickFilter === 'has_contact' &&
          !(i.email_address || '').trim() &&
          !(i.phone_number || '').trim()
        ) {
          return false
        }
        if (specialtyFilter !== 'all' && (i.specialty || '').trim() !== specialtyFilter) return false
        if (priorityFilter !== 'all' && i.priority !== priorityFilter) return false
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
  }, [influencers, query, quickFilter, specialtyFilter, priorityFilter])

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

  const filterPills: { id: QuickFilter; label: string; count: number }[] = [
    { id: 'all', label: 'All', count: kpis.total },
    { id: 'not_contacted', label: 'Not Contacted', count: kpis.total - kpis.contacted },
    { id: 'contacted', label: 'Contacted', count: kpis.contacted },
    { id: 'replied_negotiating', label: 'Replied / Negotiating', count: kpis.replied },
    { id: 'agreed', label: 'Agreed', count: kpis.agreed },
    { id: 'has_contact', label: 'Has Contact Info', count: kpis.withContact },
  ]

  const hasFilters =
    query.trim() !== '' ||
    quickFilter !== 'all' ||
    specialtyFilter !== 'all' ||
    priorityFilter !== 'all'

  return (
    <div className="space-y-5">
      {/* KPI Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Influencers</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {kpis.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Contacted</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-teal-700 tabular-nums">
            {kpis.contacted}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Replied / Negotiating</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-amber-700 tabular-nums">
            {kpis.replied}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Agreed / Active</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-700 tabular-nums">
            {kpis.agreed}
          </p>
        </div>
        <div className="col-span-2 rounded-2xl border border-slate-200 bg-white p-4 sm:col-span-1">
          <p className="text-[11px] font-medium text-slate-500">With Email / Phone</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
            {kpis.withContact}
          </p>
        </div>
      </div>

      {/* Filters & Actions */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              name="influencer_search"
              aria-label="Search influencers"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, clinic, city, specialty, handle, email, or phone…"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by specialty"
              value={specialtyFilter}
              onChange={(e) => setSpecialtyFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            >
              <option value="all">All Specialties</option>
              {specialtyOptions.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by priority"
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | Priority)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            >
              <option value="all">All Priorities</option>
              <option value="high">High Priority</option>
              <option value="medium">Medium Priority</option>
              <option value="low">Low Priority</option>
            </select>

            <button
              type="button"
              onClick={() => exportInfluencersCsv(filtered)}
              disabled={filtered.length === 0}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Export CSV
            </button>

            <button
              type="button"
              onClick={onOpenCreate}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 lg:hidden"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Influencer
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {filterPills.map((pill) => {
            const active = quickFilter === pill.id
            return (
              <button
                key={pill.id}
                type="button"
                aria-pressed={active}
                onClick={() => setQuickFilter(pill.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            )
          })}
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setQuickFilter('all')
                setSpecialtyFilter('all')
                setPriorityFilter('all')
              }}
              className="ml-auto text-xs font-semibold text-teal-700 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
            >
              Clear Filters
            </button>
          )}
        </div>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Users className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {influencers.length === 0
              ? 'No influencers added yet'
              : 'No matching influencers found'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            {influencers.length === 0
              ? 'Track doctor creators, clinic owners, outreach status, phone/email, follow-ups, and outcomes in one place.'
              : 'Try adjusting your search query, status pill, specialty, or priority filter.'}
          </p>
          {influencers.length === 0 ? (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Influencer
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setQuickFilter('all')
                setSpecialtyFilter('all')
                setPriorityFilter('all')
              }}
              className="mt-4 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white lg:block">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[960px] text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-[11px] font-semibold text-slate-500">
                    <th className="px-4 py-3">Creator &amp; Clinic</th>
                    <th className="px-3 py-3">Specialty</th>
                    <th className="px-3 py-3">Social &amp; Reach</th>
                    <th className="px-3 py-3">Contact</th>
                    <th className="px-3 py-3 text-center">Contacted</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3">Outcome</th>
                    <th className="px-3 py-3">Follow-up</th>
                    <th className="px-3 py-3">Priority</th>
                    <th className="px-4 py-3 text-right">Edit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered.map((inf) => {
                    const pMeta = PRIORITY_META[inf.priority] || PRIORITY_META.medium
                    const sMeta =
                      OUTREACH_STATUS_META[inf.outreach_status] || OUTREACH_STATUS_META.not_contacted
                    const overdue =
                      inf.next_followup_date &&
                      !['agreed', 'completed', 'declined'].includes(inf.outreach_status) &&
                      isPastDate(inf.next_followup_date)
                    const isBusy = busyId === inf.id
                    return (
                      <tr key={inf.id} className="align-top transition-colors hover:bg-slate-50/70">
                        <td className="px-4 py-3.5">
                          <div className="max-w-[190px] space-y-0.5">
                            <p className="font-semibold text-slate-900 break-words">{inf.name}</p>
                            {(inf.clinic_name || inf.city) && (
                              <p className="text-[11px] text-slate-500 break-words">
                                {[inf.clinic_name, inf.city].filter(Boolean).join(' • ')}
                              </p>
                            )}
                            {inf.estimated_fee_inr != null && (
                              <p className="text-[11px] font-medium text-slate-600 tabular-nums">
                                Est. {formatINR(inf.estimated_fee_inr)}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          {inf.specialty ? (
                            <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700 whitespace-nowrap">
                              {inf.specialty}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="space-y-1">
                            <a
                              href={safeExternalUrl(inf.social_url)}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                            >
                              <span className="max-w-[130px] truncate">
                                {inf.handle || inf.platform || 'Profile'}
                              </span>
                              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                            </a>
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                              <span>{inf.platform}</span>
                              {inf.followers && (
                                <span className="font-semibold text-slate-700 tabular-nums">
                                  {inf.followers}
                                </span>
                              )}
                            </div>
                            {inf.secondary_url && (
                              <a
                                href={safeExternalUrl(inf.secondary_url)}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-teal-700 hover:underline"
                              >
                                Secondary link
                                <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                              </a>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3.5">
                          <div className="max-w-[180px] space-y-1">
                            {inf.phone_number ? (
                              <a
                                href={sanitizeTelHref(inf.phone_number)}
                                className="flex items-center gap-1 text-slate-700 hover:text-teal-700 hover:underline tabular-nums"
                              >
                                <Phone className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                <span className="truncate">{inf.phone_number}</span>
                              </a>
                            ) : null}
                            {inf.email_address ? (
                              <a
                                href={`mailto:${inf.email_address.trim()}`}
                                className="flex items-center gap-1 text-slate-700 hover:text-teal-700 hover:underline"
                              >
                                <Mail className="h-3 w-3 shrink-0 text-slate-400" aria-hidden="true" />
                                <span className="truncate">{inf.email_address}</span>
                              </a>
                            ) : null}
                            {!inf.phone_number && !inf.email_address && (
                              <span className="text-[11px] text-slate-400">Not listed</span>
                            )}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 text-center">
                          <button
                            type="button"
                            role="switch"
                            aria-checked={inf.contacted}
                            aria-label={`Mark ${inf.name} as ${inf.contacted ? 'not contacted' : 'contacted'}`}
                            disabled={isBusy}
                            onClick={() => void handleToggleContacted(inf)}
                            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/40 disabled:opacity-60 ${
                              inf.contacted
                                ? 'border-teal-700 bg-teal-700'
                                : 'border-slate-300 bg-slate-200'
                            }`}
                          >
                            <span
                              className={`inline-flex h-4 w-4 transform items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
                                inf.contacted ? 'translate-x-5' : 'translate-x-0.5'
                              }`}
                            >
                              {inf.contacted && (
                                <Check className="h-2.5 w-2.5 text-teal-700" aria-hidden="true" />
                              )}
                            </span>
                          </button>
                          {inf.last_contacted_at && (
                            <p className="mt-1 text-[10px] text-slate-400 tabular-nums">
                              {formatShortDate(inf.last_contacted_at)}
                            </p>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <select
                            aria-label={`Outreach status for ${inf.name}`}
                            value={inf.outreach_status}
                            disabled={isBusy}
                            onChange={(e) =>
                              void handleStatusChange(inf, e.target.value as OutreachStatus)
                            }
                            className={`rounded-full border px-2.5 py-1 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-60 ${sMeta.bg} ${sMeta.text} ${sMeta.border}`}
                          >
                            {OUTREACH_STATUS_ORDER.map((st) => (
                              <option key={st} value={st} className="bg-white text-slate-800">
                                {OUTREACH_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </td>

                        <td className="px-3 py-3.5">
                          <button
                            type="button"
                            onClick={() => {
                              setFocusOutcome(true)
                              setEditing(inf)
                            }}
                            className="group max-w-[165px] rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                          >
                            {inf.outcome ? (
                              <p className="line-clamp-2 text-[11px] leading-snug text-slate-700">
                                {inf.outcome}
                              </p>
                            ) : (
                              <span className="text-[11px] text-slate-400 group-hover:text-teal-700">
                                Add outcome…
                              </span>
                            )}
                          </button>
                        </td>

                        <td className="px-3 py-3.5 whitespace-nowrap">
                          {inf.next_followup_date ? (
                            <span
                              className={`text-[11px] font-medium tabular-nums ${
                                overdue ? 'text-rose-700' : 'text-slate-700'
                              }`}
                            >
                              {formatShortDate(inf.next_followup_date)}
                              {overdue && (
                                <span className="block text-[10px] font-semibold">Overdue</span>
                              )}
                            </span>
                          ) : (
                            <span className="text-slate-400">—</span>
                          )}
                        </td>

                        <td className="px-3 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${pMeta.bg} ${pMeta.text} ${pMeta.border}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${pMeta.dot}`} />
                            {pMeta.label}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-right">
                          <button
                            type="button"
                            aria-label={`Edit ${inf.name}`}
                            onClick={() => {
                              setFocusOutcome(false)
                              setEditing(inf)
                            }}
                            className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                          >
                            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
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
              const pMeta = PRIORITY_META[inf.priority] || PRIORITY_META.medium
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
                  className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900">{inf.name}</p>
                      {(inf.clinic_name || inf.city) && (
                        <p className="text-xs text-slate-500">
                          {[inf.clinic_name, inf.city].filter(Boolean).join(' • ')}
                        </p>
                      )}
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        {inf.specialty && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                            {inf.specialty}
                          </span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${pMeta.bg} ${pMeta.text} ${pMeta.border}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${pMeta.dot}`} />
                          {pMeta.label}
                        </span>
                        {inf.followers && (
                          <span className="rounded-md bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 tabular-nums">
                            {inf.followers}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-label={`Edit ${inf.name}`}
                      onClick={() => {
                        setFocusOutcome(false)
                        setEditing(inf)
                      }}
                      className="shrink-0 rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <a
                      href={safeExternalUrl(inf.social_url)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                    >
                      {inf.handle || inf.platform}
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    </a>
                    {inf.phone_number && (
                      <a
                        href={sanitizeTelHref(inf.phone_number)}
                        className="inline-flex items-center gap-1 text-slate-700 hover:underline tabular-nums"
                      >
                        <Phone className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        {inf.phone_number}
                      </a>
                    )}
                    {inf.email_address && (
                      <a
                        href={`mailto:${inf.email_address.trim()}`}
                        className="inline-flex items-center gap-1 truncate text-slate-700 hover:underline"
                      >
                        <Mail className="h-3 w-3 text-slate-400" aria-hidden="true" />
                        {inf.email_address}
                      </a>
                    )}
                    {!inf.phone_number && !inf.email_address && (
                      <span className="text-slate-400">Contact not listed</span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        role="switch"
                        aria-checked={inf.contacted}
                        aria-label={`Mark ${inf.name} as ${inf.contacted ? 'not contacted' : 'contacted'}`}
                        disabled={isBusy}
                        onClick={() => void handleToggleContacted(inf)}
                        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors ${
                          inf.contacted
                            ? 'border-teal-700 bg-teal-700'
                            : 'border-slate-300 bg-slate-200'
                        }`}
                      >
                        <span
                          className={`inline-flex h-4 w-4 transform items-center justify-center rounded-full bg-white shadow-sm transition-transform ${
                            inf.contacted ? 'translate-x-5' : 'translate-x-0.5'
                          }`}
                        >
                          {inf.contacted && (
                            <Check className="h-2.5 w-2.5 text-teal-700" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                      <span className="text-xs font-medium text-slate-600">
                        {inf.contacted ? 'Contacted' : 'Not contacted'}
                      </span>
                    </div>

                    <select
                      aria-label={`Outreach status for ${inf.name}`}
                      value={inf.outreach_status}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleStatusChange(inf, e.target.value as OutreachStatus)
                      }
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-medium outline-none ${sMeta.bg} ${sMeta.text} ${sMeta.border}`}
                    >
                      {OUTREACH_STATUS_ORDER.map((st) => (
                        <option key={st} value={st} className="bg-white text-slate-800">
                          {OUTREACH_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                  </div>

                  {(inf.outcome || inf.next_followup_date) && (
                    <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                      {inf.outcome && <p className="leading-snug">{inf.outcome}</p>}
                      {inf.next_followup_date && (
                        <p
                          className={`mt-1 text-[11px] font-medium tabular-nums ${
                            overdue ? 'text-rose-700' : 'text-slate-500'
                          }`}
                        >
                          Follow-up: {formatShortDate(inf.next_followup_date)}
                          {overdue ? ' (Overdue)' : ''}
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

      {/* Create / Edit Modal */}
      {(createOpen || editing !== null) && (
        <InfluencerModal
          key={editing?.id || 'new-influencer'}
          open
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

function InfluencerModal({
  open,
  influencer,
  autoFocusOutcome,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: {
  open: boolean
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

  useEffect(() => {
    if (!open || !isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [open, isDirty])

  function handleSafeClose() {
    if (saving || deleting) return
    if (isDirty && !window.confirm('Discard unsaved influencer changes?')) {
      return
    }
    onClose()
  }

  function update<K extends keyof InfluencerFormState>(key: K, value: InfluencerFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!form.name.trim()) {
      setError('Enter the creator or doctor name.')
      return
    }
    if (!form.social_url.trim()) {
      setError('Add a primary social profile URL so the team can verify the creator.')
      return
    }
    if (form.email_address.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email_address.trim())) {
      setError('Enter a valid email address or leave the email field blank.')
      return
    }

    const normalizedStatus: OutreachStatus = form.outreach_status
    const contactedBool =
      normalizedStatus === 'not_contacted' ? form.contacted : true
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
        form.estimated_fee_inr.trim() === '' ? null : Math.max(0, Math.round(Number(form.estimated_fee_inr))),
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
      setError(err instanceof Error ? err.message : 'Could not save influencer. Try again.')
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
      setError(err instanceof Error ? err.message : 'Could not delete influencer.')
      setDeleting(false)
    }
  }

  const specialtySuggestions = Array.from(
    new Set(['Dental', 'Dermatology', 'Physiotherapy', 'Eye Care', 'Paediatric', 'Gynaecology', 'ENT', 'General Physician', 'Healthcare Creator', ...SPECIALTIES.filter((s) => s !== 'All Clinics')]),
  )

  return (
    <Modal
      open={open}
      onClose={handleSafeClose}
      title={isEdit ? `Edit ${influencer?.name}` : 'Add Influencer'}
      subtitle="Track profile links, verified contact info, outreach status, follow-up dates, and outcomes."
      maxWidth="max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
          >
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        {/* Section 1: Identity & Social */}
        <div className="space-y-3">
          <p className="text-xs font-semibold text-slate-800">Profile &amp; Audience</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="inf-name" className="mb-1 block text-xs font-medium text-slate-700">
                Name *
              </label>
              <input
                id="inf-name"
                name="name"
                autoComplete="off"
                required
                value={form.name}
                onChange={(e) => update('name', e.target.value)}
                placeholder="Dr. Aditi Sharma…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-clinic" className="mb-1 block text-xs font-medium text-slate-700">
                Clinic Name
              </label>
              <input
                id="inf-clinic"
                name="clinic_name"
                autoComplete="off"
                value={form.clinic_name}
                onChange={(e) => update('clinic_name', e.target.value)}
                placeholder="SmileCare Dental Studio…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-specialty" className="mb-1 block text-xs font-medium text-slate-700">
                Specialty
              </label>
              <input
                id="inf-specialty"
                name="specialty"
                list="inf-specialty-list"
                autoComplete="off"
                value={form.specialty}
                onChange={(e) => update('specialty', e.target.value)}
                placeholder="Dental, Dermatology…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
              <datalist id="inf-specialty-list">
                {specialtySuggestions.map((s) => (
                  <option key={s} value={s} />
                ))}
              </datalist>
            </div>

            <div>
              <label htmlFor="inf-city" className="mb-1 block text-xs font-medium text-slate-700">
                City
              </label>
              <input
                id="inf-city"
                name="city"
                autoComplete="off"
                value={form.city}
                onChange={(e) => update('city', e.target.value)}
                placeholder="Mumbai, Pune, Bengaluru…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-platform" className="mb-1 block text-xs font-medium text-slate-700">
                Platform
              </label>
              <select
                id="inf-platform"
                name="platform"
                value={form.platform}
                onChange={(e) => update('platform', e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                {INFLUENCER_PLATFORMS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
                {!INFLUENCER_PLATFORMS.includes(form.platform) && form.platform && (
                  <option value={form.platform}>{form.platform}</option>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="inf-handle" className="mb-1 block text-xs font-medium text-slate-700">
                Handle
              </label>
              <input
                id="inf-handle"
                name="handle"
                autoComplete="off"
                spellCheck={false}
                value={form.handle}
                onChange={(e) => update('handle', e.target.value)}
                placeholder="@draditisharma…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="inf-social-url" className="mb-1 block text-xs font-medium text-slate-700">
                Primary Social URL *
              </label>
              <input
                id="inf-social-url"
                name="social_url"
                type="url"
                required
                autoComplete="off"
                spellCheck={false}
                value={form.social_url}
                onChange={(e) => update('social_url', e.target.value)}
                placeholder="https://instagram.com/draditisharma…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-secondary-url" className="mb-1 block text-xs font-medium text-slate-700">
                Secondary URL
              </label>
              <input
                id="inf-secondary-url"
                name="secondary_url"
                type="url"
                autoComplete="off"
                spellCheck={false}
                value={form.secondary_url}
                onChange={(e) => update('secondary_url', e.target.value)}
                placeholder="https://youtube.com/@…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-followers" className="mb-1 block text-xs font-medium text-slate-700">
                Followers
              </label>
              <input
                id="inf-followers"
                name="followers"
                autoComplete="off"
                value={form.followers}
                onChange={(e) => update('followers', e.target.value)}
                placeholder="18.5K…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
          </div>
        </div>

        {/* Section 2: Contact Info */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-800">Contact Details</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="inf-phone" className="mb-1 block text-xs font-medium text-slate-700">
                Phone Number
              </label>
              <input
                id="inf-phone"
                name="phone_number"
                type="tel"
                inputMode="tel"
                autoComplete="off"
                value={form.phone_number}
                onChange={(e) => update('phone_number', e.target.value)}
                placeholder="+91 98200 00000…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
            <div>
              <label htmlFor="inf-email" className="mb-1 block text-xs font-medium text-slate-700">
                Email Address
              </label>
              <input
                id="inf-email"
                name="email_address"
                type="email"
                inputMode="email"
                autoComplete="off"
                spellCheck={false}
                value={form.email_address}
                onChange={(e) => update('email_address', e.target.value)}
                placeholder="clinic@example.com…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
            <div>
              <label htmlFor="inf-source" className="mb-1 block text-xs font-medium text-slate-700">
                Contact Source
              </label>
              <input
                id="inf-source"
                name="contact_source"
                autoComplete="off"
                value={form.contact_source}
                onChange={(e) => update('contact_source', e.target.value)}
                placeholder="IG bio, clinic website…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
          </div>
        </div>

        {/* Section 3: Outreach & Outcome */}
        <div className="space-y-3 border-t border-slate-100 pt-4">
          <p className="text-xs font-semibold text-slate-800">Outreach &amp; Outcome</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-medium text-slate-800 sm:col-span-2">
              <input
                type="checkbox"
                name="contacted"
                checked={form.contacted}
                onChange={(e) => {
                  const checked = e.target.checked
                  setForm((prev) => ({
                    ...prev,
                    contacted: checked,
                    outreach_status:
                      checked && prev.outreach_status === 'not_contacted'
                        ? 'dm_sent'
                        : !checked &&
                            ['dm_sent', 'email_sent', 'whatsapp_sent'].includes(prev.outreach_status)
                          ? 'not_contacted'
                          : prev.outreach_status,
                  }))
                }}
                className="h-4 w-4 rounded border-slate-300 text-teal-700 accent-teal-700"
              />
              <span>Contacted (mark outreach started)</span>
            </label>

            <div>
              <label htmlFor="inf-status" className="mb-1 block text-xs font-medium text-slate-700">
                Outreach Status
              </label>
              <select
                id="inf-status"
                name="outreach_status"
                value={form.outreach_status}
                onChange={(e) => {
                  const st = e.target.value as OutreachStatus
                  setForm((prev) => ({
                    ...prev,
                    outreach_status: st,
                    contacted: st === 'not_contacted' ? false : true,
                  }))
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                {OUTREACH_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {OUTREACH_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="inf-priority" className="mb-1 block text-xs font-medium text-slate-700">
                Priority
              </label>
              <select
                id="inf-priority"
                name="priority"
                value={form.priority}
                onChange={(e) => update('priority', e.target.value as Priority)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="inf-followup" className="mb-1 block text-xs font-medium text-slate-700">
                Next Follow-up Date
              </label>
              <input
                id="inf-followup"
                name="next_followup_date"
                type="date"
                value={form.next_followup_date}
                onChange={(e) => update('next_followup_date', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="inf-fee" className="mb-1 block text-xs font-medium text-slate-700">
                Estimated Fee (INR)
              </label>
              <input
                id="inf-fee"
                name="estimated_fee_inr"
                type="number"
                inputMode="numeric"
                min={0}
                step={500}
                value={form.estimated_fee_inr}
                onChange={(e) => update('estimated_fee_inr', e.target.value)}
                placeholder="5000…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="inf-outcome" className="mb-1 block text-xs font-medium text-slate-700">
                Outcome / What Happened
              </label>
              <textarea
                id="inf-outcome"
                name="outcome"
                rows={2}
                autoFocus={autoFocusOutcome}
                value={form.outcome}
                onChange={(e) => update('outcome', e.target.value)}
                placeholder="Log replies, quoted price, barter offer, or why they declined…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="inf-fit" className="mb-1 block text-xs font-medium text-slate-700">
                Fit Notes
              </label>
              <textarea
                id="inf-fit"
                name="fit_notes"
                rows={2}
                value={form.fit_notes}
                onChange={(e) => update('fit_notes', e.target.value)}
                placeholder="Why they match Apoinza (e.g. runs busy multi-chair clinic, posts reels for doctors)…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            {isEdit && influencer && !confirmDelete && (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Delete Influencer
              </button>
            )}
            {isEdit && influencer && confirmDelete && (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs">
                <span className="font-medium text-rose-800">Delete permanently?</span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-lg bg-rose-600 px-2.5 py-1 font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {deleting ? 'Deleting…' : 'Confirm'}
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg p-1 text-slate-500 hover:bg-white"
                  aria-label="Cancel delete"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={handleSafeClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
            >
              {saving ? 'Saving…' : isEdit ? 'Save Changes' : 'Add Influencer'}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  )
}
