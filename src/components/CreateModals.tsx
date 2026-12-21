import { type FormEvent, useEffect, useMemo, useState } from 'react'
import { Modal } from './Modal'
import type {
  ContentItem,
  ContentStream,
  Series,
  SeriesKind,
} from '../types/database'
import { CTA_TYPES, FORMATS, PILLARS, PLATFORMS, SPECIALTIES, padSeq } from '../lib/format'

const inputCls =
  'w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-[14px] text-stone-900 placeholder:text-stone-400 outline-none transition focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15'
const labelCls = 'mb-1.5 block text-[13px] font-medium text-stone-700'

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
    kind === 'special_ad' ? '#be123c' : stream === 'inorganic' ? '#b45309' : '#D96343'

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
          ? 'New organic series'
          : kind === 'special_ad'
            ? 'New special ad'
            : 'New ad campaign'
      }
      subtitle={`Code: ${nextSeqAndCode.code}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
            {error}
          </div>
        )}

        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-stone-100 p-1">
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
              className={`rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors ${
                kind === opt.value
                  ? 'bg-white font-semibold text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div>
          <label className={labelCls}>Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder={
              kind === 'series'
                ? 'e.g. Funny Receptionist Moments'
                : 'e.g. Dental No-Show Retargeting'
            }
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="What is this series about?"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Goal</label>
            <input
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              placeholder="e.g. Book 30-min demos"
              className={inputCls}
            />
          </div>
          <div>
            <label className={labelCls}>Specialty</label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className={inputCls}
            >
              {SPECIALTIES.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-[13px] font-medium text-stone-700 transition-colors hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#D96343] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#C35032] disabled:opacity-60"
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
  onCreate: (
    payload: Partial<ContentItem> & {
      series_id: string
      code: string
      seq_number: number
      title: string
      stream: ContentStream
    },
  ) => Promise<void>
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
      title={series.kind === 'ad_campaign' ? 'New ad variant' : 'New episode'}
      subtitle={`${series.code} · ${series.title} → ${nextSeqAndCode.code}`}
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] text-rose-700">
            {error}
          </div>
        )}

        <div>
          <label className={labelCls}>Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Doctor checks WhatsApp at 11 PM"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Opening hook</label>
          <input
            value={hook}
            onChange={(e) => setHook(e.target.value)}
            placeholder="The first line that stops the scroll"
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Platform</label>
            <select
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className={inputCls}
            >
              {PLATFORMS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Format</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className={inputCls}
            >
              {FORMATS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className={inputCls}
            >
              {PILLARS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>CTA</label>
            <select
              value={ctaType}
              onChange={(e) => setCtaType(e.target.value)}
              className={inputCls}
            >
              {CTA_TYPES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-[13px] font-medium text-stone-700 transition-colors hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#D96343] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#C35032] disabled:opacity-60"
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
      title="Quick idea"
      subtitle="Save a concept now, sort it into a series later."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-stone-100 p-1">
          {(['organic', 'inorganic'] as ContentStream[]).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStream(s)}
              className={`rounded-lg px-3 py-2 text-[12.5px] font-medium transition-colors ${
                stream === s
                  ? 'bg-white font-semibold text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                  : 'text-stone-500 hover:text-stone-700'
              }`}
            >
              {s === 'organic' ? 'Organic Reel' : 'Paid Ad'}
            </button>
          ))}
        </div>

        <div>
          <label className={labelCls}>Title</label>
          <input
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Funny dentist fear + painless AI booking"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>Rough thought</label>
          <textarea
            rows={3}
            value={thought}
            onChange={(e) => setThought(e.target.value)}
            placeholder="Jot down the hook or angle..."
            className={inputCls}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className={labelCls}>Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className={inputCls}
            >
              {PILLARS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelCls}>Specialty</label>
            <select
              value={specialty}
              onChange={(e) => setSpecialty(e.target.value)}
              className={inputCls}
            >
              {SPECIALTIES.map((sp) => (
                <option key={sp} value={sp}>
                  {sp}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-stone-200 px-4 py-2.5 text-[13px] font-medium text-stone-700 transition-colors hover:bg-stone-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-xl bg-[#D96343] px-5 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#C35032] disabled:opacity-60"
          >
            {saving ? 'Saving...' : 'Save idea'}
          </button>
        </div>
      </form>
    </Modal>
  )
}
