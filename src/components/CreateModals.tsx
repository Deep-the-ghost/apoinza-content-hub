import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Modal } from './Modal'
import type {
  ContentItem,
  ContentStream,
  Series,
  SeriesKind,
} from '../types/database'
import { CTA_TYPES, FORMATS, PILLARS, PLATFORMS, SPECIALTIES, padSeq } from '../lib/format'

export function NewSeriesModal({
  open,
  onClose,
  defaultStream,
  existingSeries,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  defaultStream: ContentStream
  existingSeries: Series[]
  onCreate: (payload: {
    code: string
    stream: ContentStream
    kind: SeriesKind
    seq_number: number
    title: string
    description: string
    goal: string
    target_specialty: string
    accent_color: string
  }) => Promise<void>
}) {
  const [stream, setStream] = useState<ContentStream>(defaultStream)
  const [kind, setKind] = useState<SeriesKind>(
    defaultStream === 'organic' ? 'series' : 'ad_campaign',
  )
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [goal, setGoal] = useState('')
  const [specialty, setSpecialty] = useState('All Clinics')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setStream(defaultStream)
    setKind(defaultStream === 'organic' ? 'series' : 'ad_campaign')
    setTitle('')
    setDescription('')
    setGoal('')
    setSpecialty('All Clinics')
    setError(null)
  }, [open, defaultStream])

  const nextSeqAndCode = useMemo(() => {
    const matches = existingSeries.filter((s) => s.kind === kind)
    const maxSeq = matches.reduce((m, s) => Math.max(m, s.seq_number), 0)
    const nextSeq = maxSeq + 1
    const prefix = kind === 'series' ? 'S' : kind === 'ad_campaign' ? 'AD' : 'SP'
    return { seq: nextSeq, code: `${prefix}${padSeq(nextSeq)}` }
  }, [existingSeries, kind])

  const accentColor =
    kind === 'special_ad' ? '#be123c' : stream === 'inorganic' ? '#b45309' : '#0f766e'

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    setError(null)
    try {
      await onCreate({
        code: nextSeqAndCode.code,
        stream: kind === 'series' ? 'organic' : 'inorganic',
        kind,
        seq_number: nextSeqAndCode.seq,
        title: title.trim(),
        description: description.trim(),
        goal: goal.trim(),
        target_specialty: specialty,
        accent_color: accentColor,
      })
      setTitle('')
      setDescription('')
      setGoal('')
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create series.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={
        kind === 'series'
          ? 'New Organic Series'
          : kind === 'special_ad'
            ? 'New Special Ad'
            : 'New Paid Ad Campaign'
      }
      subtitle={`Auto-assigned sequential code: ${nextSeqAndCode.code}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-2">
          {[
            { value: 'series' as SeriesKind, label: 'Organic Series', s: 'organic' as ContentStream },
            { value: 'ad_campaign' as SeriesKind, label: 'Ad Campaign', s: 'inorganic' as ContentStream },
            { value: 'special_ad' as SeriesKind, label: 'Special Ad', s: 'inorganic' as ContentStream },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => {
                setKind(opt.value)
                setStream(opt.s)
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                kind === opt.value
                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === 'series'
                ? 'e.g. Funny Receptionist Moments'
                : 'e.g. Dental No-Show Retargeting'
            }
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Description / Angle
          </label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this series or campaign about?"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Goal</label>
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Book 30-min demos"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">
              Target Specialty
            </label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {SPECIALTIES.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? 'Creating...' : `Create ${nextSeqAndCode.code}`}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function NewContentModal({
  open,
  onClose,
  series,
  existingItems,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  series: Series | null
  existingItems: ContentItem[]
  onCreate: (payload: Partial<ContentItem> & { series_id: string; code: string; seq_number: number; title: string; stream: ContentStream }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [hook, setHook] = useState('')
  const [platform, setPlatform] = useState(
    series?.stream === 'inorganic' ? 'Meta Ads' : 'Instagram Reels',
  )
  const [format, setFormat] = useState('AI Video')
  const [pillar, setPillar] = useState(PILLARS[0])
  const [specialty, setSpecialty] = useState(series?.target_specialty || 'All Clinics')
  const [ctaType, setCtaType] = useState(CTA_TYPES[0])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open || !series) return
    setTitle('')
    setHook('')
    setPlatform(series.stream === 'inorganic' ? 'Meta Ads' : 'Instagram Reels')
    setFormat('AI Video')
    setPillar(PILLARS[0])
    setSpecialty(series.target_specialty || 'All Clinics')
    setCtaType(CTA_TYPES[0])
    setError(null)
  }, [open, series?.id, series?.stream, series?.target_specialty])

  const nextSeqAndCode = useMemo(() => {
    if (!series) return { seq: 1, code: 'NEW-01' }
    const siblingMax = existingItems
      .filter((i) => i.series_id === series.id)
      .reduce((m, i) => Math.max(m, i.seq_number), 0)
    const seq = siblingMax + 1
    const unit = series.kind === 'ad_campaign' ? 'V' : 'E'
    return { seq, code: `${series.code}-${unit}${padSeq(seq)}` }
  }, [series, existingItems])

  if (!series) return null

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!series || !title.trim()) return
    setSaving(true)
    setError(null)
    try {
      await onCreate({
        series_id: series.id,
        code: nextSeqAndCode.code,
        seq_number: nextSeqAndCode.seq,
        stream: series.stream,
        title: title.trim(),
        hook: hook.trim(),
        platform,
        format,
        pillar,
        target_specialty: specialty,
        cta_type: ctaType,
        status: 'scripting',
      })
      setTitle('')
      setHook('')
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create item.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={series.kind === 'ad_campaign' ? 'New Ad Variant' : 'New Episode'}
      subtitle={`${series.code} · ${series.title} → auto-code ${nextSeqAndCode.code}`}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Title
          </label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Doctor checks WhatsApp at 11 PM"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Opening Hook (First 3 Seconds)
          </label>
          <input
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="The exact line that stops the scroll"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {PILLARS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">CTA</label>
            <select
              value={ctaType}
              onChange={(e) => setCtaType(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {CTA_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? 'Creating...' : `Create ${nextSeqAndCode.code}`}
          </button>
        </div>
      </form>
    </Modal>
  )
}

export function QuickIdeaModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean
  onClose: () => void
  onCreate: (payload: {
    title: string
    thought: string
    stream: ContentStream
    pillar: string
    target_specialty: string
  }) => Promise<void>
}) {
  const [title, setTitle] = useState('')
  const [thought, setThought] = useState('')
  const [stream, setStream] = useState<ContentStream>('organic')
  const [pillar, setPillar] = useState(PILLARS[0])
  const [specialty, setSpecialty] = useState('All Clinics')
  const [saving, setSaving] = useState(false)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSaving(true)
    try {
      await onCreate({
        title: title.trim(),
        thought: thought.trim(),
        stream,
        pillar,
        target_specialty: specialty,
      })
      setTitle('')
      setThought('')
      onClose()
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Quick Capture Idea"
      subtitle="Save a raw reel or ad idea in 5 seconds — assign it to a Series later."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2">
          {(['organic', 'inorganic'] as ContentStream[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStream(s)}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold capitalize transition ${
                stream === s
                  ? s === 'organic'
                    ? 'border-teal-600 bg-teal-50 text-teal-800'
                    : 'border-amber-600 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              {s === 'organic' ? 'Organic Reel Idea' : 'Paid Ad Idea'}
            </button>
          ))}
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">Idea Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Funny dentist fear + painless AI booking"
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-slate-700">
            Rough Thought / Hook
          </label>
          <textarea
            rows={3}
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="Dump your idea before you forget it..."
            className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {PILLARS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-700">Specialty</label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-teal-600"
            >
              {SPECIALTIES.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save to Inbox'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
