import { type KeyboardEvent, useEffect, useMemo, useState } from 'react'
import {
  Check,
  Copy,
  Film,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import type {
  ContentItem,
  TargetPriorityTier,
  TargetProfile,
  TargetProfileStatus,
} from '../types/database'

const TIER_META: Record<
  TargetPriorityTier,
  { label: string; bg: string; text: string; border: string }
> = {
  primary: {
    label: 'Primary',
    bg: 'bg-teal-50',
    text: 'text-teal-800',
    border: 'border-teal-200',
  },
  secondary: {
    label: 'Secondary',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    border: 'border-amber-200',
  },
  expansion: {
    label: 'Expansion',
    bg: 'bg-sky-50',
    text: 'text-sky-800',
    border: 'border-sky-200',
  },
  retargeting: {
    label: 'Retargeting',
    bg: 'bg-indigo-50',
    text: 'text-indigo-800',
    border: 'border-indigo-200',
  },
}

const STATUS_META: Record<
  TargetProfileStatus,
  { label: string; bg: string; text: string; dot: string; border: string }
> = {
  active: {
    label: 'Active',
    bg: 'bg-emerald-50',
    text: 'text-emerald-800',
    dot: 'bg-emerald-500',
    border: 'border-emerald-200',
  },
  testing: {
    label: 'Testing',
    bg: 'bg-amber-50',
    text: 'text-amber-800',
    dot: 'bg-amber-500',
    border: 'border-amber-200',
  },
  paused: {
    label: 'Paused',
    bg: 'bg-slate-100',
    text: 'text-slate-600',
    dot: 'bg-slate-400',
    border: 'border-slate-200',
  },
  archived: {
    label: 'Archived',
    bg: 'bg-zinc-100',
    text: 'text-zinc-500',
    dot: 'bg-zinc-400',
    border: 'border-zinc-200',
  },
}

const ROLE_OPTIONS = [
  'Clinic Owner',
  'Doctor',
  'Receptionist / Staff',
  'Clinic Manager',
  'Retargeting',
  'Other',
]

const GENDER_OPTIONS = ['All', 'Women', 'Men']

interface FormState {
  code: string
  name: string
  role_type: string
  priority_tier: TargetPriorityTier
  status: TargetProfileStatus
  age_min: number
  age_max: number
  gender: string
  locations: string[]
  meta_interests: string[]
  signals: string[]
  languages: string
  placements: string
  advantage_audience: boolean
  recommended_cta: string
  messaging_angle: string
  linked_content_codes: string[]
  notes: string
  sort_order: number
}

function nextProfileCode(existing: TargetProfile[]): string {
  let max = 0
  for (const p of existing) {
    const m = p.code.match(/^P(\d+)$/i)
    if (m) max = Math.max(max, Number(m[1]))
  }
  return `P${max + 1}`
}

function toFormState(profile: TargetProfile | null, existing: TargetProfile[]): FormState {
  if (!profile) {
    return {
      code: nextProfileCode(existing),
      name: '',
      role_type: 'Clinic Owner',
      priority_tier: 'secondary',
      status: 'active',
      age_min: 25,
      age_max: 42,
      gender: 'All',
      locations: ['Navi Mumbai', 'Mumbai', 'Thane', 'Pune'],
      meta_interests: [],
      signals: [],
      languages: 'English, Hindi, Hinglish',
      placements: 'Instagram Reels, Instagram Stories',
      advantage_audience: false,
      recommended_cta: '',
      messaging_angle: '',
      linked_content_codes: [],
      notes: '',
      sort_order: (existing.reduce((m, r) => Math.max(m, r.sort_order), 0) || 0) + 10,
    }
  }
  return {
    code: profile.code,
    name: profile.name,
    role_type: profile.role_type,
    priority_tier: profile.priority_tier,
    status: profile.status,
    age_min: profile.age_min,
    age_max: profile.age_max,
    gender: profile.gender,
    locations: [...(profile.locations || [])],
    meta_interests: [...(profile.meta_interests || [])],
    signals: [...(profile.signals || [])],
    languages: profile.languages || '',
    placements: profile.placements || '',
    advantage_audience: Boolean(profile.advantage_audience),
    recommended_cta: profile.recommended_cta || '',
    messaging_angle: profile.messaging_angle || '',
    linked_content_codes: [...(profile.linked_content_codes || [])],
    notes: profile.notes || '',
    sort_order: profile.sort_order ?? 100,
  }
}

function TagEditor({
  label,
  hint,
  values,
  onChange,
  placeholder,
  tone = 'slate',
}: {
  label: string
  hint?: string
  values: string[]
  onChange: (next: string[]) => void
  placeholder: string
  tone?: 'slate' | 'teal' | 'amber'
}) {
  const [draft, setDraft] = useState('')

  const chipClass =
    tone === 'teal'
      ? 'bg-teal-50 text-teal-800 border-teal-200'
      : tone === 'amber'
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-slate-100 text-slate-700 border-slate-200'

  const addDraft = () => {
    const parts = draft
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
    if (!parts.length) return
    const seen = new Set(values.map((v) => v.toLowerCase()))
    const next = [...values]
    for (const part of parts) {
      if (!seen.has(part.toLowerCase())) {
        seen.add(part.toLowerCase())
        next.push(part)
      }
    }
    onChange(next)
    setDraft('')
  }

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault()
      addDraft()
    } else if (e.key === 'Backspace' && !draft && values.length > 0) {
      onChange(values.slice(0, -1))
    }
  }

  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label className="text-[12px] font-semibold text-slate-700">{label}</label>
        {hint && <span className="text-[11px] text-slate-400">{hint}</span>}
      </div>
      <div className="rounded-xl border border-slate-200 bg-white p-2.5 focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-[#0F766E]/15">
        {values.length > 0 && (
          <div className="mb-2 flex flex-wrap gap-1.5">
            {values.map((v) => (
              <span
                key={v}
                className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${chipClass}`}
              >
                {v}
                <button
                  type="button"
                  onClick={() => onChange(values.filter((x) => x !== v))}
                  className="rounded-full p-0.5 opacity-60 hover:opacity-100"
                  aria-label={`Remove ${v}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2">
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            placeholder={placeholder}
            className="min-w-0 flex-1 bg-transparent text-[13px] text-slate-900 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={addDraft}
            className="shrink-0 rounded-lg bg-slate-100 px-2.5 py-1 text-[11.5px] font-semibold text-slate-700 hover:bg-slate-200"
          >
            Add
          </button>
        </div>
      </div>
    </div>
  )
}

function formatCopyBlock(p: TargetProfile): string {
  return [
    `${p.code} — ${p.name} (${p.role_type})`,
    `Age: ${p.age_min}–${p.age_max} | Gender: ${p.gender} | Languages: ${p.languages || 'All'}`,
    `Locations: ${(p.locations || []).join(', ') || '—'}`,
    `Meta Interests: ${(p.meta_interests || []).join(', ') || '—'}`,
    `Signals: ${(p.signals || []).join(' • ') || '—'}`,
    `Placements: ${p.placements || '—'} | Advantage+ Audience: ${p.advantage_audience ? 'ON' : 'OFF'}`,
    p.recommended_cta ? `CTA: ${p.recommended_cta}` : '',
    p.linked_content_codes?.length ? `Videos: ${p.linked_content_codes.join(', ')}` : '',
  ]
    .filter(Boolean)
    .join('\n')
}

export function TargetProfilesView({
  profiles,
  items,
  createOpen,
  onOpenCreate,
  onCloseCreate,
  onCreate,
  onUpdate,
  onDelete,
  onOpenContentByCode,
}: {
  profiles: TargetProfile[]
  items: ContentItem[]
  createOpen: boolean
  onOpenCreate: () => void
  onCloseCreate: () => void
  onCreate: (
    payload: Omit<TargetProfile, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) => Promise<void>
  onUpdate: (id: string, patch: Partial<TargetProfile>, toastMsg?: string) => Promise<void>
  onDelete: (target: TargetProfile) => Promise<void>
  onOpenContentByCode: (code: string) => void
}) {
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<'all' | TargetPriorityTier | 'active' | 'testing' | 'paused'>('all')
  const [editing, setEditing] = useState<TargetProfile | null>(null)
  const [form, setForm] = useState<FormState>(() => toFormState(null, profiles))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)

  const drawerOpen = createOpen || editing !== null

  useEffect(() => {
    if (editing) {
      setForm(toFormState(editing, profiles))
      setError(null)
      setConfirmDelete(false)
    } else if (createOpen) {
      setForm(toFormState(null, profiles))
      setError(null)
      setConfirmDelete(false)
    }
  }, [editing, createOpen, profiles])

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return profiles.filter((p) => {
      if (filter === 'active' || filter === 'testing' || filter === 'paused') {
        if (p.status !== filter) return false
      } else if (filter !== 'all' && p.priority_tier !== filter) {
        return false
      }
      if (!q) return true
      const hay = [
        p.code,
        p.name,
        p.role_type,
        p.locations.join(' '),
        p.meta_interests.join(' '),
        p.signals.join(' '),
        p.linked_content_codes.join(' '),
        p.messaging_angle,
      ]
        .join(' ')
        .toLowerCase()
      return hay.includes(q)
    })
  }, [profiles, search, filter])

  const contentCodesAvailable = useMemo(
    () => new Map(items.map((i) => [i.code.toUpperCase(), i])),
    [items],
  )

  const counts = useMemo(
    () => ({
      total: profiles.length,
      active: profiles.filter((p) => p.status === 'active').length,
      primary: profiles.filter((p) => p.priority_tier === 'primary').length,
      interests: profiles.reduce((acc, p) => acc + (p.meta_interests?.length || 0), 0),
    }),
    [profiles],
  )

  const closeDrawer = () => {
    setEditing(null)
    onCloseCreate()
    setConfirmDelete(false)
    setError(null)
  }

  const handleCopy = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(key)
      setTimeout(() => setCopiedId((cur) => (cur === key ? null : cur)), 1600)
    } catch {
      // Clipboard unavailable
    }
  }

  const handleSave = async () => {
    if (!form.code.trim() || !form.name.trim()) {
      setError('Code and Profile Name are required.')
      return
    }
    const min = Math.max(18, Math.min(65, Number(form.age_min) || 18))
    const max = Math.max(min, Math.min(65, Number(form.age_max) || min))
    setSaving(true)
    setError(null)
    const payload = {
      code: form.code.trim().toUpperCase(),
      name: form.name.trim(),
      role_type: form.role_type.trim() || 'Clinic Owner',
      priority_tier: form.priority_tier,
      status: form.status,
      age_min: min,
      age_max: max,
      gender: form.gender || 'All',
      locations: form.locations,
      meta_interests: form.meta_interests,
      signals: form.signals,
      languages: form.languages.trim(),
      placements: form.placements.trim(),
      advantage_audience: form.advantage_audience,
      recommended_cta: form.recommended_cta.trim(),
      messaging_angle: form.messaging_angle.trim(),
      linked_content_codes: form.linked_content_codes.map((c) => c.toUpperCase()),
      notes: form.notes.trim(),
      sort_order: Number(form.sort_order) || 100,
    }
    try {
      if (editing) {
        await onUpdate(editing.id, payload, `Saved ${payload.code} — ${payload.name}`)
      } else {
        await onCreate(payload)
      }
      closeDrawer()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save target profile.')
    } finally {
      setSaving(false)
    }
  }

  const handleDuplicate = async (p: TargetProfile) => {
    const code = nextProfileCode(profiles)
    await onCreate({
      code,
      name: `${p.name} (Copy)`,
      role_type: p.role_type,
      priority_tier: p.priority_tier,
      status: 'testing',
      age_min: p.age_min,
      age_max: p.age_max,
      gender: p.gender,
      locations: [...p.locations],
      meta_interests: [...p.meta_interests],
      signals: [...p.signals],
      languages: p.languages,
      placements: p.placements,
      advantage_audience: p.advantage_audience,
      recommended_cta: p.recommended_cta,
      messaging_angle: p.messaging_angle,
      linked_content_codes: [...p.linked_content_codes],
      notes: p.notes,
      sort_order: (profiles.reduce((m, r) => Math.max(m, r.sort_order), 0) || 0) + 10,
    })
  }

  const handleDeleteClick = async () => {
    if (!editing) return
    if (!confirmDelete) {
      setConfirmDelete(true)
      return
    }
    setSaving(true)
    try {
      await onDelete(editing)
      closeDrawer()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete profile.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Compact Stats Row */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-900/[0.06] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[11.5px] font-medium text-slate-500">Total Profiles</p>
          <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-slate-900 tabular-nums">
            {counts.total}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-900/[0.06] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[11.5px] font-medium text-slate-500">Active Ready</p>
          <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-emerald-700 tabular-nums">
            {counts.active}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-900/[0.06] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[11.5px] font-medium text-slate-500">Primary Beachhead</p>
          <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-[#0F766E] tabular-nums">
            {counts.primary}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-900/[0.06] bg-white px-5 py-4 shadow-[0_1px_2px_rgba(15,23,42,0.03)]">
          <p className="text-[11.5px] font-medium text-slate-500">Meta Interests Saved</p>
          <p className="mt-1 text-[26px] font-bold tracking-[-0.03em] text-slate-900 tabular-nums">
            {counts.interests}
          </p>
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              ['all', 'All'],
              ['primary', 'Primary'],
              ['secondary', 'Secondary'],
              ['expansion', 'Expansion'],
              ['retargeting', 'Retargeting'],
              ['active', 'Active'],
              ['testing', 'Testing'],
              ['paused', 'Paused'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setFilter(id)}
              className={`rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition-all ${
                filter === id
                  ? 'bg-[#111315] text-white shadow-sm'
                  : 'border border-slate-900/[0.07] bg-white text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search role, city, interest..."
            className="w-full rounded-xl border border-slate-900/[0.08] bg-white py-2 pr-3 pl-9 text-[13px] text-slate-900 placeholder:text-slate-400 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
          />
        </div>
      </div>

      {/* Profile Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white/70 px-6 py-16 text-center">
          <Target className="mx-auto h-9 w-9 text-slate-300" />
          <p className="mt-3 text-[15px] font-semibold text-slate-800">No matching target profiles</p>
          <p className="mt-1 text-[13px] text-slate-500">
            Clear your filter or create a new Meta Ads audience profile.
          </p>
          <button
            onClick={onOpenCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#0D9488]"
          >
            <Plus className="h-4 w-4" />
            New Target Profile
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filtered.map((p) => {
            const tier = TIER_META[p.priority_tier] || TIER_META.secondary
            const st = STATUS_META[p.status] || STATUS_META.active
            return (
              <div
                key={p.id}
                onClick={() => setEditing(p)}
                className="group flex cursor-pointer flex-col rounded-2xl border border-slate-900/[0.07] bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.03)] transition-all hover:border-[#0F766E]/35 hover:shadow-[0_8px_24px_-12px_rgba(15,23,42,0.14)]"
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-md bg-[#111315] px-2 py-0.5 text-[11px] font-bold tracking-wide text-white tabular-nums">
                        {p.code}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${tier.bg} ${tier.text} ${tier.border}`}
                      >
                        {tier.label}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ${st.bg} ${st.text} ${st.border}`}
                      >
                        <span className={`h-1.5 w-1.5 rounded-full ${st.dot}`} />
                        {st.label}
                      </span>
                    </div>
                    <h3 className="mt-2 text-[16.5px] font-bold tracking-[-0.02em] text-slate-900 group-hover:text-[#0F766E]">
                      {p.name}
                    </h3>
                    <p className="mt-0.5 text-[12.5px] text-slate-500">
                      {p.role_type} · Age{' '}
                      <strong className="font-semibold text-slate-800">
                        {p.age_min}–{p.age_max}
                      </strong>{' '}
                      · {p.gender}
                    </p>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => void handleCopy(p.id, formatCopyBlock(p))}
                      title="Copy full Meta audience setup"
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    >
                      {copiedId === p.id ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Locations */}
                <div className="mt-4 flex flex-wrap items-center gap-1.5 text-[12px] text-slate-600">
                  <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  {(p.locations || []).slice(0, 6).map((loc) => (
                    <span
                      key={loc}
                      className="rounded-md bg-slate-100 px-2 py-0.5 text-[11.5px] font-medium text-slate-700"
                    >
                      {loc}
                    </span>
                  ))}
                  {p.locations.length > 6 && (
                    <span className="text-[11px] text-slate-400">+{p.locations.length - 6}</span>
                  )}
                </div>

                {/* Meta Interests */}
                <div className="mt-3">
                  <p className="mb-1 text-[10.5px] font-semibold tracking-[0.06em] text-slate-400 uppercase">
                    Meta Interests
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(p.meta_interests || []).slice(0, 6).map((int) => (
                      <span
                        key={int}
                        className="rounded-full border border-teal-200/80 bg-teal-50/70 px-2.5 py-0.5 text-[11.5px] font-medium text-teal-900"
                      >
                        {int}
                      </span>
                    ))}
                    {p.meta_interests.length > 6 && (
                      <span className="px-1.5 py-0.5 text-[11px] font-medium text-slate-400">
                        +{p.meta_interests.length - 6} more
                      </span>
                    )}
                  </div>
                </div>

                {/* Signals */}
                {p.signals?.length > 0 && (
                  <div className="mt-3">
                    <p className="mb-1 text-[10.5px] font-semibold tracking-[0.06em] text-slate-400 uppercase">
                      Signals
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {p.signals.slice(0, 3).map((sig) => (
                        <span
                          key={sig}
                          className="inline-flex items-center gap-1 rounded-md border border-amber-200/70 bg-amber-50/60 px-2 py-0.5 text-[11.5px] text-amber-900"
                        >
                          <Sparkles className="h-3 w-3 shrink-0 text-amber-600" />
                          {sig}
                        </span>
                      ))}
                      {p.signals.length > 3 && (
                        <span className="px-1 py-0.5 text-[11px] text-slate-400">
                          +{p.signals.length - 3} more
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Linked Videos + Edit Footer */}
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Film className="h-3.5 w-3.5 text-slate-400" />
                    {(p.linked_content_codes || []).length === 0 ? (
                      <span className="text-[11.5px] text-slate-400">No linked videos</span>
                    ) : (
                      p.linked_content_codes.map((code) => {
                        const exists = contentCodesAvailable.has(code.toUpperCase())
                        return (
                          <button
                            key={code}
                            onClick={() => exists && onOpenContentByCode(code)}
                            className={`rounded-md px-2 py-0.5 text-[11px] font-semibold tabular-nums transition-colors ${
                              exists
                                ? 'bg-slate-900/[0.06] text-slate-800 hover:bg-[#0F766E] hover:text-white'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                            title={exists ? `Open ${code} script` : 'Script code not found'}
                          >
                            {code}
                          </button>
                        )
                      })
                    )}
                  </div>
                  <span className="shrink-0 text-[12px] font-semibold text-[#0F766E]">
                    Edit →
                  </span>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Slide-Over Edit / Create Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) closeDrawer()
          }}
        >
          <div className="flex h-full w-full max-w-[600px] flex-col bg-[#F9F9F7] shadow-2xl">
            {/* Drawer Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
              <div>
                <p className="text-[11px] font-semibold tracking-[0.08em] text-[#0F766E] uppercase">
                  {editing ? `Edit Profile · ${editing.code}` : 'New Target Profile'}
                </p>
                <h2 className="text-[18px] font-bold tracking-[-0.02em] text-slate-900">
                  {editing ? editing.name : 'Create Meta Ads Audience'}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {editing && (
                  <button
                    type="button"
                    onClick={() => void handleDuplicate(editing)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[12px] font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Duplicate
                  </button>
                )}
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                  aria-label="Close drawer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Form Body */}
            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {error && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px] text-rose-700">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Code
                  </label>
                  <input
                    type="text"
                    value={form.code}
                    onChange={(e) => setForm({ ...form, code: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-bold uppercase text-slate-900 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
                <div className="col-span-2">
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Profile Name
                  </label>
                  <input
                    type="text"
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g., Dental Clinic Owners"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none focus:ring-2 focus:ring-[#0F766E]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Target Role
                  </label>
                  <select
                    value={form.role_type}
                    onChange={(e) => setForm({ ...form, role_type: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Priority Tier
                  </label>
                  <select
                    value={form.priority_tier}
                    onChange={(e) =>
                      setForm({ ...form, priority_tier: e.target.value as TargetPriorityTier })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="primary">Primary</option>
                    <option value="secondary">Secondary</option>
                    <option value="expansion">Expansion</option>
                    <option value="retargeting">Retargeting</option>
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Status
                  </label>
                  <select
                    value={form.status}
                    onChange={(e) =>
                      setForm({ ...form, status: e.target.value as TargetProfileStatus })
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value="active">Active</option>
                    <option value="testing">Testing</option>
                    <option value="paused">Paused</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Age Min
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    value={form.age_min}
                    onChange={(e) => setForm({ ...form, age_min: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-900 tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Age Max
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={65}
                    value={form.age_max}
                    onChange={(e) => setForm({ ...form, age_max: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] font-semibold text-slate-900 tabular-nums focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Gender
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  >
                    {GENDER_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <TagEditor
                label="Locations"
                hint="Press Enter or comma"
                values={form.locations}
                onChange={(locations) => setForm({ ...form, locations })}
                placeholder="Add city (e.g., Bengaluru, Ahmedabad)"
                tone="slate"
              />

              <TagEditor
                label="Meta Interests"
                hint="Copy straight into Ads Manager"
                values={form.meta_interests}
                onChange={(meta_interests) => setForm({ ...form, meta_interests })}
                placeholder="Add interest (e.g., Dentistry, Cosmetology)"
                tone="teal"
              />

              <TagEditor
                label="Signals & Buying Behaviors"
                hint="Who converts best"
                values={form.signals}
                onChange={(signals) => setForm({ ...form, signals })}
                placeholder="Add signal (e.g., 1–5 chair clinic)"
                tone="amber"
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Placements
                  </label>
                  <input
                    type="text"
                    value={form.placements}
                    onChange={(e) => setForm({ ...form, placements: e.target.value })}
                    placeholder="Instagram Reels, Instagram Stories"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                    Languages
                  </label>
                  <input
                    type="text"
                    value={form.languages}
                    onChange={(e) => setForm({ ...form, languages: e.target.value })}
                    placeholder="English, Hindi, Hinglish"
                    className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-3">
                <div>
                  <p className="text-[13px] font-semibold text-slate-800">Advantage+ Audience</p>
                  <p className="text-[11.5px] text-slate-500">
                    Keep OFF for India B2B so Meta respects your exact age &amp; interests.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.advantage_audience}
                  onChange={(e) => setForm({ ...form, advantage_audience: e.target.checked })}
                  className="h-4 w-4 rounded accent-[#0F766E]"
                />
              </label>

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                  Recommended CTA / Offer
                </label>
                <input
                  type="text"
                  value={form.recommended_cta}
                  onChange={(e) => setForm({ ...form, recommended_cta: e.target.value })}
                  placeholder="Free 9-Zone Google Review Check (/free-gbp-report)"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                  Messaging Angle
                </label>
                <textarea
                  rows={2}
                  value={form.messaging_angle}
                  onChange={(e) => setForm({ ...form, messaging_angle: e.target.value })}
                  placeholder="Core pain / hook for this target audience..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <TagEditor
                label="Linked Videos / Script Codes"
                hint="e.g., AD01-V04, AD01-V07"
                values={form.linked_content_codes}
                onChange={(linked_content_codes) =>
                  setForm({ ...form, linked_content_codes: linked_content_codes.map((c) => c.toUpperCase()) })
                }
                placeholder="Add code (e.g., AD01-V05)"
                tone="slate"
              />

              <div>
                <label className="mb-1.5 block text-[12px] font-semibold text-slate-700">
                  Notes
                </label>
                <textarea
                  rows={3}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder="Wave timing, exclusions, learnings from ad tests..."
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-[13px] text-slate-900 focus:border-[#0F766E] focus:outline-none"
                />
              </div>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-slate-200 bg-white px-6 py-4">
              <div>
                {editing && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleDeleteClick()}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-semibold transition-colors ${
                      confirmDelete
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'text-rose-600 hover:bg-rose-50'
                    }`}
                  >
                    <Trash2 className="h-4 w-4" />
                    {confirmDelete ? 'Confirm delete' : 'Delete'}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[13px] font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void handleSave()}
                  className="rounded-xl bg-[#0F766E] px-5 py-2 text-[13px] font-semibold text-white shadow-sm hover:bg-[#0D9488] disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save Changes' : 'Create Profile'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
