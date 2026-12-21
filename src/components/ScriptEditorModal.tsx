import { type FormEvent, type ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowRight,
  Check,
  Copy,
  ExternalLink,
  PenLine,
  RotateCcw,
  Rocket,
  Save,
  Send,
  ThumbsUp,
  Trash2,
  X,
} from 'lucide-react'
import { supabase } from '../lib/supabase'
import type {
  ContentItem,
  ContentNote,
  ContentRevision,
  ContentStatus,
  MetricSnapshot,
  NoteType,
  Priority,
  Profile,
  Series,
} from '../types/database'
import {
  CHARACTERS,
  CTA_TYPES,
  FORMATS,
  PILLARS,
  PLATFORMS,
  SPECIALTIES,
  STATUS_META,
  STATUS_ORDER,
  formatDate,
  formatINR,
  formatNumber,
  formatRelativeTime,
  formatRole,
  getCPL,
  getEngagementRate,
  getSaveRate,
  safeExternalUrl,
} from '../lib/format'
import { Avatar, CodeBadge, NoteTypeBadge } from './Badge'

type Tab = 'script' | 'performance' | 'notes_history'
type ScriptMode = 'read' | 'write'
type HistoryFilter = 'all' | 'script' | 'hook' | 'caption'

const EDITABLE_KEYS: (keyof ContentItem)[] = [
  'title',
  'problem_solved',
  'apoinza_feature',
  'hook',
  'script_body',
  'visual_cues',
  'caption',
  'cta_text',
  'cta_type',
  'platform',
  'format',
  'pillar',
  'target_specialty',
  'duration_sec',
  'status',
  'priority',
  'video_url',
  'asset_url',
  'scheduled_date',
  'published_date',
  'views',
  'likes',
  'comments_count',
  'shares',
  'saves',
  'avg_watch_sec',
  'retention_pct',
  'clicks',
  'leads',
  'demos_booked',
  'customers_won',
  'ad_spend_inr',
  'went_well',
  'went_wrong',
  'next_action',
]

function checkFormDirty(form: Partial<ContentItem>, item: ContentItem | null): boolean {
  if (!item) return false
  for (const key of EDITABLE_KEYS) {
    const a = form[key] ?? ''
    const b = item[key] ?? ''
    if (String(a) !== String(b)) return true
  }
  const aChars = (form.characters_used || []).join('|')
  const bChars = (item.characters_used || []).join('|')
  return aChars !== bChars
}

/** Auto-resizing textarea for distraction-free writing */
function AutoTextarea({
  value,
  onChange,
  placeholder,
  minRows = 3,
  className = '',
  id,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  minRows?: number
  className?: string
  id?: string
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.max(el.scrollHeight, minRows * 26)}px`
  }, [value, minRows])

  return (
    <textarea
      ref={ref}
      id={id}
      rows={minRows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full resize-none overflow-hidden bg-transparent outline-none ${className}`}
    />
  )
}

/** Renders parenthetical stage/SFX cues inline in muted italics */
function renderInlineCues(text: string): ReactNode[] {
  const parts = text.split(/(\([^)]{2,90}\))/g)
  return parts.map((part, idx) => {
    if (/^\([^)]+\)$/.test(part)) {
      return (
        <span key={idx} className="text-[14px] italic text-[#7A7166]">
          {part}
        </span>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

/** Calm editorial screenplay renderer */
function ScreenplayRenderer({ text }: { text: string }) {
  const lines = text.split('\n')

  return (
    <div className="max-w-[65ch] space-y-3.5 text-[15.5px] leading-[1.85] text-[#2E2A25]">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim()
        if (!line) return <div key={idx} className="h-2.5" />

        // Timestamp / Beat header: [0-1s HOOK], [1-16s PROBLEM], [SFX: ...]
        const beatMatch = line.match(/^\[([^\]]{2,80})\]\s*(.*)$/)
        if (beatMatch) {
          const tag = beatMatch[1].trim()
          const rest = beatMatch[2].trim()
          const isCueTag = /^(sfx|camera|cam|cut|visual|b-roll|on-screen|text|audio|music|vo|overlay)\b/i.test(tag)
          const isHookTag = /hook/i.test(tag)

          if (isCueTag) {
            return (
              <div key={idx} className="flex flex-wrap items-baseline gap-2 pt-0.5 text-[13.5px] italic text-[#6E675D]">
                <span className="rounded-md border border-[#E8E3DA] bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[10.5px] font-medium not-italic text-[#575046]">
                  {tag}
                </span>
                {rest && <span>{rest}</span>}
              </div>
            )
          }

          return (
            <div key={idx} className={idx === 0 ? 'space-y-2' : 'space-y-2 pt-6'}>
              <span
                className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[10.5px] font-semibold tracking-[0.06em] uppercase ${
                  isHookTag
                    ? 'border-[#F3D0C4] bg-[#FDF0EB] text-[#B54325]'
                    : 'border-[#E5DFD5] bg-[#EFEAE1] text-[#4F483E]'
                }`}
              >
                {tag}
              </span>
              {rest && <p className="text-[15.5px] leading-[1.85] text-[#2E2A25]">{renderInlineCues(rest)}</p>}
            </div>
          )
        }

        // Standalone stage / SFX / camera cue line
        if (/^\((sfx|camera|cut|visual|b-roll|on-screen|text|music|audio)/i.test(line) || /^(sfx|camera|visual|on-screen text|cut to|b-roll)\s*:/i.test(line)) {
          return (
            <p key={idx} className="border-l-2 border-[#D9CFC0] pl-3.5 text-[14px] italic leading-[1.7] text-[#6E675D]">
              {line}
            </p>
          )
        }

        if (/^[-—_]{3,}$/.test(line)) {
          return <hr key={idx} className="my-6 border-[#E8E3DA]" />
        }

        // Speaker dialogue line: "DOCTOR: ..."
        const speakerMatch = line.match(/^([A-Z][A-Za-z0-9\s/()&.'-]{1,34}):\s+(.+)$/)
        if (speakerMatch) {
          const speaker = speakerMatch[1].trim()
          const dialogue = speakerMatch[2].trim()
          const isMetaLabel = /^(note|tip|cta|scene|setting|location|duration|format|caption|hook)\b/i.test(speaker)
          if (isMetaLabel) {
            return (
              <p key={idx} className="text-[14.5px] leading-[1.78] text-[#575046]">
                <span className="font-semibold text-[#1F1C18]">{speaker}:</span>{' '}
                {renderInlineCues(dialogue)}
              </p>
            )
          }
          return (
            <p key={idx} className="text-[15.5px] leading-[1.85] text-[#2E2A25]">
              <span className="mr-2 font-mono text-[11.5px] font-semibold tracking-[0.06em] uppercase text-[#1F1C18]">
                {speaker}:
              </span>
              {renderInlineCues(dialogue)}
            </p>
          )
        }

        return (
          <p key={idx} className="text-[15.5px] leading-[1.85] text-[#2E2A25]">
            {renderInlineCues(line)}
          </p>
        )
      })}
    </div>
  )
}

/** Quiet key-value metadata row for the Details sidebar */
function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[78px_minmax(0,1fr)] items-center gap-2 py-1.5">
      <span className="text-[12px] text-[#9B9388]">{label}</span>
      <div className="min-w-0">{children}</div>
    </div>
  )
}

const DETAIL_CONTROL_CLS =
  'w-full rounded-md bg-transparent px-2 py-1 text-[12.5px] text-[#2E2A25] outline-none transition hover:bg-[#F4F2EC]/80 focus:bg-[#F4F2EC] focus:ring-1 focus:ring-[#D96343]/25'

const WRITE_FIELD_CLS =
  'w-full rounded-xl border border-[#EFEAE1] bg-[#FAF9F6] px-4 py-3 outline-none transition focus-within:border-[#E9BFB0] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#D96343]/15'

export function ScriptEditorModal({
  item,
  seriesList,
  profiles,
  currentUser,
  onClose,
  onSaveItem,
  onDeleteItem,
  onPromoteToAd,
  onNoteAdded,
}: {
  item: ContentItem | null
  seriesList: Series[]
  profiles: Profile[]
  currentUser: Profile | null
  onClose: () => void
  onSaveItem: (id: string, patch: Partial<ContentItem>) => Promise<void>
  onDeleteItem: (item: ContentItem) => Promise<void>
  onPromoteToAd: (item: ContentItem) => Promise<void>
  onNoteAdded: () => void
}) {
  const [tab, setTab] = useState<Tab>('script')
  const [scriptMode, setScriptMode] = useState<ScriptMode>('read')
  const [form, setForm] = useState<Partial<ContentItem>>({})
  const [saving, setSaving] = useState(false)
  const [savedToast, setSavedToast] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [copiedCaption, setCopiedCaption] = useState(false)
  const [copiedScript, setCopiedScript] = useState(false)

  // Notes, revisions, metric snapshots
  const [notes, setNotes] = useState<ContentNote[]>([])
  const [revisions, setRevisions] = useState<ContentRevision[]>([])
  const [snapshots, setSnapshots] = useState<MetricSnapshot[]>([])
  const [newNoteBody, setNewNoteBody] = useState('')
  const [newNoteType, setNewNoteType] = useState<NoteType>('note')
  const [snapLabel, setSnapLabel] = useState('Day 7 check')
  const [historyFilter, setHistoryFilter] = useState<HistoryFilter>('all')
  const [busySub, setBusySub] = useState(false)

  const isDirty = useMemo(() => checkFormDirty(form, item), [form, item])

  useEffect(() => {
    if (!item) return
    setForm({ ...item })
    setTab('script')
    setScriptMode((item.script_body || '').trim().length > 0 ? 'read' : 'write')
    setHistoryFilter('all')
    void loadRelated(item.id)
  }, [item?.id])

  const attemptClose = useCallback(() => {
    if (isDirty && !window.confirm('You have unsaved changes. Discard them and close?')) {
      return
    }
    onClose()
  }, [isDirty, onClose])

  useEffect(() => {
    if (!item) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        attemptClose()
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault()
        if (!saving) void handleSave()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  async function loadRelated(contentId: string) {
    const [nRes, rRes, mRes] = await Promise.all([
      supabase
        .from('content_notes')
        .select('*')
        .eq('content_id', contentId)
        .order('created_at', { ascending: false }),
      supabase
        .from('content_revisions')
        .select('*')
        .eq('content_id', contentId)
        .order('version_num', { ascending: false }),
      supabase
        .from('metric_snapshots')
        .select('*')
        .eq('content_id', contentId)
        .order('recorded_at', { ascending: true }),
    ])
    setNotes((nRes.data as ContentNote[]) || [])
    setRevisions((rRes.data as ContentRevision[]) || [])
    setSnapshots((mRes.data as MetricSnapshot[]) || [])
  }

  const parentSeries = useMemo(
    () => seriesList.find((s) => s.id === item?.series_id) || null,
    [seriesList, item?.series_id],
  )

  const filteredRevisions = useMemo(() => {
    if (historyFilter === 'all') return revisions
    if (historyFilter === 'script') {
      return revisions.filter((r) =>
        (r.changed_fields || []).some((f) => f === 'script_body') || Boolean(r.script_body),
      )
    }
    if (historyFilter === 'hook') {
      return revisions.filter((r) =>
        (r.changed_fields || []).some((f) => f === 'hook') || Boolean(r.hook),
      )
    }
    return revisions.filter((r) =>
      (r.changed_fields || []).some((f) => f === 'caption') || Boolean(r.caption),
    )
  }, [revisions, historyFilter])

  if (!item) return null

  const metricsPreview = {
    views: Number(form.views ?? item.views ?? 0),
    likes: Number(form.likes ?? item.likes ?? 0),
    comments_count: Number(form.comments_count ?? item.comments_count ?? 0),
    shares: Number(form.shares ?? item.shares ?? 0),
    saves: Number(form.saves ?? item.saves ?? 0),
    leads: Number(form.leads ?? item.leads ?? 0),
    ad_spend_inr: Number(form.ad_spend_inr ?? item.ad_spend_inr ?? 0),
  }

  const engRate = getEngagementRate(metricsPreview)
  const saveRate = getSaveRate(metricsPreview)
  const cpl = getCPL(metricsPreview)
  const currentStatus = (form.status as ContentStatus) || item.status

  async function handleSave() {
    if (!item) return
    setSaving(true)
    try {
      await onSaveItem(item.id, {
        title: form.title,
        problem_solved: form.problem_solved || '',
        apoinza_feature: form.apoinza_feature || '',
        hook: form.hook,
        script_body: form.script_body,
        visual_cues: form.visual_cues,
        caption: form.caption,
        cta_text: form.cta_text,
        cta_type: form.cta_type,
        platform: form.platform,
        format: form.format,
        pillar: form.pillar,
        target_specialty: form.target_specialty,
        characters_used: form.characters_used,
        duration_sec: form.duration_sec ? Number(form.duration_sec) : null,
        status: form.status,
        priority: form.priority,
        video_url: form.video_url,
        asset_url: form.asset_url,
        scheduled_date: form.scheduled_date || null,
        published_date: form.published_date || null,
        views: Number(form.views || 0),
        likes: Number(form.likes || 0),
        comments_count: Number(form.comments_count || 0),
        shares: Number(form.shares || 0),
        saves: Number(form.saves || 0),
        avg_watch_sec: Number(form.avg_watch_sec || 0),
        retention_pct: Number(form.retention_pct || 0),
        clicks: Number(form.clicks || 0),
        leads: Number(form.leads || 0),
        demos_booked: Number(form.demos_booked || 0),
        customers_won: Number(form.customers_won || 0),
        ad_spend_inr: Number(form.ad_spend_inr || 0),
        went_well: form.went_well,
        went_wrong: form.went_wrong,
        next_action: form.next_action,
        is_sample: false,
      })
      setSavedToast(true)
      setTimeout(() => setSavedToast(false), 2000)
      await loadRelated(item.id)
    } finally {
      setSaving(false)
    }
  }

  async function handleAddNote(e: FormEvent, overrideType?: NoteType, overrideBody?: string) {
    e.preventDefault()
    const body = (overrideBody ?? newNoteBody).trim()
    if (!body || !item || !currentUser) return
    setBusySub(true)
    try {
      await supabase.from('content_notes').insert({
        content_id: item.id,
        author_id: currentUser.id,
        note_type: overrideType || newNoteType,
        body,
      })
      setNewNoteBody('')
      await loadRelated(item.id)
      onNoteAdded()
    } finally {
      setBusySub(false)
    }
  }

  async function handleSendForReview() {
    if (!item || !currentUser) return
    setBusySub(true)
    try {
      await onSaveItem(item.id, { status: 'review' })
      setForm((prev) => ({ ...prev, status: 'review' }))
      await supabase.from('content_notes').insert({
        content_id: item.id,
        author_id: currentUser.id,
        note_type: 'note',
        body: 'Sent for founder review.',
      })
      await loadRelated(item.id)
      onNoteAdded()
    } finally {
      setBusySub(false)
    }
  }

  async function handleQuickApproval(approve: boolean) {
    if (!item || !currentUser) return
    setBusySub(true)
    try {
      const nextStatus: ContentStatus = approve ? 'approved' : 'scripting'
      await onSaveItem(item.id, {
        status: nextStatus,
        ...(approve ? { approved_by: currentUser.id, approved_at: new Date().toISOString() } : {}),
      })
      setForm((prev) => ({ ...prev, status: nextStatus }))
      await supabase.from('content_notes').insert({
        content_id: item.id,
        author_id: currentUser.id,
        note_type: approve ? 'approval' : 'change_request',
        body: approve
          ? 'Script approved for production.'
          : 'Requested changes — check notes before recording.',
      })
      await loadRelated(item.id)
      onNoteAdded()
    } finally {
      setBusySub(false)
    }
  }

  async function handleLogSnapshot() {
    if (!item || !currentUser) return
    setBusySub(true)
    try {
      await handleSave()
      await supabase.from('metric_snapshots').insert({
        content_id: item.id,
        label: snapLabel.trim() || `Check ${snapshots.length + 1}`,
        views: metricsPreview.views,
        likes: metricsPreview.likes,
        comments_count: metricsPreview.comments_count,
        shares: metricsPreview.shares,
        saves: metricsPreview.saves,
        clicks: Number(form.clicks || 0),
        leads: metricsPreview.leads,
        ad_spend_inr: metricsPreview.ad_spend_inr,
        recorded_by: currentUser.id,
      })
      await loadRelated(item.id)
    } finally {
      setBusySub(false)
    }
  }

  async function handleRestoreRevision(rev: ContentRevision) {
    if (!item) return
    if (!window.confirm(`Restore version v${rev.version_num}? Your current draft will be saved in history first.`)) {
      return
    }
    setForm((prev) => ({
      ...prev,
      title: rev.title,
      hook: rev.hook,
      script_body: rev.script_body,
      visual_cues: rev.visual_cues,
      caption: rev.caption,
    }))
    await onSaveItem(item.id, {
      title: rev.title,
      hook: rev.hook,
      script_body: rev.script_body,
      visual_cues: rev.visual_cues,
      caption: rev.caption,
    })
    await loadRelated(item.id)
    setTab('script')
    setScriptMode('read')
  }

  function handleCopyShareLink() {
    if (!item) return
    const url = `${window.location.origin}${window.location.pathname}#/content/${item.code}`
    void navigator.clipboard.writeText(url)
    setCopiedLink(true)
    setTimeout(() => setCopiedLink(false), 1800)
  }

  function handleCopyCaption() {
    const parts = [form.caption?.trim(), form.cta_text?.trim()].filter(Boolean)
    const text = parts.join('\n\n')
    if (!text) return
    void navigator.clipboard.writeText(text)
    setCopiedCaption(true)
    setTimeout(() => setCopiedCaption(false), 1800)
  }

  function handleCopyScript() {
    const sections = [
      form.hook?.trim() ? `[HOOK]\n${form.hook.trim()}` : '',
      form.script_body?.trim() || '',
    ].filter(Boolean)
    const text = sections.join('\n\n')
    if (!text) return
    void navigator.clipboard.writeText(text)
    setCopiedScript(true)
    setTimeout(() => setCopiedScript(false), 1800)
  }

  function toggleCharacter(name: string) {
    const cur = form.characters_used || []
    const next = cur.includes(name) ? cur.filter((c) => c !== name) : [...cur, name]
    setForm((prev) => ({ ...prev, characters_used: next }))
  }

  const creator = profiles.find((p) => p.id === item.created_by)
  const updater = profiles.find((p) => p.id === item.updated_by)

  const chartData = snapshots.map((s) => ({
    label: s.label,
    views: Number(s.views),
    leads: Number(s.leads),
  }))

  const hasScript = Boolean((form.script_body || '').trim())
  const hasCaptionOrCta = Boolean(form.caption?.trim() || form.cta_text?.trim())
  const scriptWordCount = ((form.script_body || '').trim().match(/\S+/g) || []).length
  const estReadSec = scriptWordCount > 0 ? Math.max(5, Math.round((scriptWordCount / 130) * 60)) : 0
  const statusMeta = STATUS_META[currentStatus] || STATUS_META.idea

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#1F1C18]/30 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) attemptClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={form.title || item.title}
        className="flex h-full w-full max-w-5xl flex-col bg-white shadow-2xl"
      >
        {/* Minimal Single-Row Header */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-[#EFEAE1] bg-white px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <CodeBadge code={item.code} stream={item.stream} />
            <select
              aria-label="Content status"
              value={currentStatus}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, status: e.target.value as ContentStatus }))
              }
              className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-[12px] font-medium outline-none transition focus:ring-2 focus:ring-[#D96343]/25 ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
            >
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st} className="bg-white text-[#2E2A25]">
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <span className="hidden text-[12px] text-[#9B9388] sm:inline">
              {savedToast ? (
                <span className="text-emerald-700">Saved</span>
              ) : isDirty ? (
                <span className="text-amber-700">Unsaved</span>
              ) : (
                'Saved'
              )}
            </span>

            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              title="Save changes (Ctrl/Cmd + S)"
              className="btn-accent inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-[12.5px] font-semibold disabled:opacity-60"
            >
              {savedToast ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Saved
                </>
              ) : (
                <>
                  <Save className="h-3.5 w-3.5" />
                  {saving ? 'Saving…' : 'Save'}
                </>
              )}
            </button>

            <button
              type="button"
              onClick={attemptClose}
              className="rounded-lg p-1.5 text-[#9B9388] transition hover:bg-[#F4F2EC] hover:text-[#464038]"
              aria-label="Close editor"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Canvas */}
        <div className="flex-1 overflow-y-auto bg-white">
          {/* Title & Tabs */}
          <div className="mx-auto max-w-5xl px-5 pt-7 sm:px-8">
            <input
              value={form.title || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Untitled episode"
              className="w-full border-0 bg-transparent font-display text-[28px] font-medium leading-[1.15] tracking-[-0.025em] text-[#1F1C18] placeholder:text-[#C9C1B5] focus:outline-none sm:text-[32px]"
            />

            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12.5px] text-[#9B9388]">
              <p>
                {parentSeries ? parentSeries.title : item.stream === 'organic' ? 'Organic Series' : 'Paid Ad Campaign'}
                {' · '}
                {creator?.full_name || 'Team'}
                {' · '}
                Updated {formatRelativeTime(item.updated_at)}
                {updater?.full_name ? ` by ${updater.full_name}` : ''}
              </p>

              <div className="flex items-center gap-4">
                {(currentStatus === 'idea' || currentStatus === 'scripting') && (
                  <button
                    type="button"
                    disabled={busySub}
                    onClick={() => void handleSendForReview()}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-[#C35032] transition hover:text-[#8F321A] hover:underline disabled:opacity-60"
                  >
                    <Send className="h-3 w-3" />
                    Send for review
                  </button>
                )}
                {currentStatus === 'review' && (
                  <button
                    type="button"
                    disabled={busySub}
                    onClick={() => void handleQuickApproval(true)}
                    className="inline-flex items-center gap-1 text-[12px] font-medium text-emerald-700 transition hover:text-emerald-900 hover:underline disabled:opacity-60"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    Approve script
                  </button>
                )}
              </div>
            </div>

            {/* 3 Simple Tabs */}
            <nav className="mt-6 flex items-center gap-6 border-b border-[#E8E3DA]" aria-label="Editor sections">
              {[
                { id: 'script' as Tab, label: 'Script' },
                { id: 'performance' as Tab, label: 'Stats' },
                {
                  id: 'notes_history' as Tab,
                  label: 'Notes & History',
                  count: notes.length + revisions.length,
                },
              ].map((t) => {
                const active = tab === t.id
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
                    className={`relative flex items-center gap-1.5 pb-3 text-[13.5px] font-medium transition ${
                      active ? 'text-[#1F1C18]' : 'text-[#9B9388] hover:text-[#464038]'
                    }`}
                  >
                    <span>{t.label}</span>
                    {typeof t.count === 'number' && t.count > 0 && (
                      <span className={`text-[11.5px] tabular-nums ${active ? 'text-[#575046]' : 'text-[#9B9388]'}`}>
                        {t.count}
                      </span>
                    )}
                    {active && (
                      <span className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-[#D96343]" />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Tab Content */}
          <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8">
            {/* TAB 1: SCRIPT */}
            {tab === 'script' && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_248px]">
                {/* Main Column */}
                <div className="min-w-0 max-w-3xl">
                  {/* Top Toolbar: Read / Write Toggle */}
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-lg border border-[#E8E3DA] bg-[#F4F2EC] p-0.5">
                      <button
                        type="button"
                        onClick={() => setScriptMode('read')}
                        className={`rounded-md px-3.5 py-1 text-[12.5px] font-medium transition ${
                          scriptMode === 'read'
                            ? 'bg-white text-[#1F1C18] shadow-xs'
                            : 'text-[#6E675D] hover:text-[#2E2A25]'
                        }`}
                      >
                        Read
                      </button>
                      <button
                        type="button"
                        onClick={() => setScriptMode('write')}
                        className={`rounded-md px-3.5 py-1 text-[12.5px] font-medium transition ${
                          scriptMode === 'write'
                            ? 'bg-white text-[#1F1C18] shadow-xs'
                            : 'text-[#6E675D] hover:text-[#2E2A25]'
                        }`}
                      >
                        Write
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      {scriptWordCount > 0 && (
                        <span className="text-[12px] text-[#9B9388] tabular-nums">
                          {scriptWordCount} words · ~{estReadSec}s read
                        </span>
                      )}
                      {form.duration_sec && (
                        <span className="rounded-md bg-[#F4F2EC] px-2 py-0.5 font-mono text-[11.5px] font-medium text-[#575046] tabular-nums">
                          {form.duration_sec}s target
                        </span>
                      )}
                      {(hasScript || form.hook?.trim()) && (
                        <button
                          type="button"
                          onClick={handleCopyScript}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#E8E3DA] bg-white px-2.5 py-1 text-[12px] font-medium text-[#575046] transition hover:border-[#D9CFC0] hover:bg-[#FAF9F6] hover:text-[#1F1C18]"
                        >
                          {copiedScript ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Copied
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Copy script
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Sleek Problem -> Feature Brief Bar */}
                  <section className="mb-6 rounded-2xl border border-[#EFEAE1] bg-[#FAF9F6] px-5 py-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:items-start">
                      <div className="min-w-0">
                        <p className="mb-1 text-[11px] font-medium tracking-wide text-[#9B9388] uppercase">
                          Problem
                        </p>
                        {scriptMode === 'read' ? (
                          form.problem_solved?.trim() ? (
                            <p className="text-[14px] font-medium leading-snug text-[#2E2A25]">
                              {form.problem_solved}
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setScriptMode('write')}
                              className="text-[13px] text-[#9B9388] hover:text-[#464038]"
                            >
                              + Add clinic problem
                            </button>
                          )
                        ) : (
                          <AutoTextarea
                            value={form.problem_solved || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, problem_solved: val }))}
                            placeholder="Missed 11 PM WhatsApp enquiries…"
                            minRows={1}
                            className="text-[14px] font-medium leading-snug text-[#2E2A25] placeholder:text-[#C9C1B5]"
                          />
                        )}
                      </div>

                      <div className="hidden pt-5 text-[#C9C1B5] sm:block" aria-hidden="true">
                        <ArrowRight className="h-4 w-4" />
                      </div>

                      <div className="min-w-0 border-t border-[#EFEAE1] pt-3 sm:border-t-0 sm:pt-0">
                        <p className="mb-1 text-[11px] font-medium tracking-wide text-[#C35032]/80 uppercase">
                          Apoinza Feature
                        </p>
                        {scriptMode === 'read' ? (
                          form.apoinza_feature?.trim() ? (
                            <p className="text-[14px] font-medium leading-snug text-[#2E2A25]">
                              {form.apoinza_feature}
                            </p>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setScriptMode('write')}
                              className="text-[13px] text-[#9B9388] hover:text-[#464038]"
                            >
                              + Add feature or service
                            </button>
                          )
                        ) : (
                          <AutoTextarea
                            value={form.apoinza_feature || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, apoinza_feature: val }))}
                            placeholder="24/7 WhatsApp booking & auto-reply…"
                            minRows={1}
                            className="text-[14px] font-medium leading-snug text-[#2E2A25] placeholder:text-[#C9C1B5]"
                          />
                        )}
                      </div>
                    </div>
                  </section>

                  {/* READ MODE: Warm Paper Sheet */}
                  {scriptMode === 'read' && (
                    <article
                      onDoubleClick={() => setScriptMode('write')}
                      className="rounded-2xl border border-[#E8E3DA] bg-[#FAF9F6] px-6 py-7 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] sm:px-10 sm:py-9"
                    >
                      {/* 1. Hook */}
                      <section className="pb-6">
                        <p className="mb-2 font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#C35032] uppercase">
                          Hook · 0–1s
                        </p>
                        {form.hook?.trim() ? (
                          <p className="border-l-[2.5px] border-[#D96343] pl-4 font-display text-[21px] font-normal leading-[1.45] text-[#1F1C18] sm:text-[22px]">
                            {form.hook}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="border-l-2 border-[#E8E3DA] pl-4 text-[14px] text-[#9B9388] hover:text-[#464038]"
                          >
                            + Add opening hook
                          </button>
                        )}
                      </section>

                      {/* 2. Full Script */}
                      <section className="border-t border-[#E8E3DA] py-6">
                        {hasScript ? (
                          <ScreenplayRenderer text={form.script_body || ''} />
                        ) : (
                          <div className="py-10 text-center">
                            <p className="font-display text-[19px] text-[#6E675D]">No script written yet.</p>
                            <button
                              type="button"
                              onClick={() => setScriptMode('write')}
                              className="btn-accent mt-3.5 inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-[12.5px] font-semibold"
                            >
                              <PenLine className="h-3.5 w-3.5" />
                              Start writing
                            </button>
                          </div>
                        )}
                      </section>

                      {/* 3. Visuals */}
                      <section className="border-t border-[#E8E3DA] py-6">
                        <p className="mb-2 font-mono text-[10.5px] font-semibold tracking-[0.08em] text-[#9B9388] uppercase">
                          Visuals
                        </p>
                        {form.visual_cues?.trim() ? (
                          <p className="whitespace-pre-wrap text-[14.5px] leading-[1.75] text-[#575046]">
                            {form.visual_cues}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[13px] text-[#9B9388] hover:text-[#464038]"
                          >
                            + Add visual cues
                          </button>
                        )}
                      </section>

                      {/* 4. Caption & CTA */}
                      <section className="border-t border-[#EFEAE1] pt-6">
                        <div className="mb-2 flex items-center justify-between gap-2">
                          <p className="text-[11px] font-medium tracking-wide text-[#9B9388] uppercase">
                            Caption &amp; CTA
                          </p>
                          {hasCaptionOrCta && (
                            <button
                              type="button"
                              onClick={handleCopyCaption}
                              className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12px] font-medium text-[#6E675D] transition hover:bg-[#EFEAE1] hover:text-[#1F1C18]"
                            >
                              {copiedCaption ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                                  Copied
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Copy caption
                                </>
                              )}
                            </button>
                          )}
                        </div>

                        {form.caption?.trim() ? (
                          <p className="whitespace-pre-wrap text-[14.5px] leading-[1.75] text-[#464038]">
                            {form.caption}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[13px] text-[#9B9388] hover:text-[#464038]"
                          >
                            + Add caption
                          </button>
                        )}

                        {form.cta_text?.trim() && (
                          <p className="mt-3 border-l-2 border-[#D9CFC0] pl-3.5 text-[14px] text-[#464038]">
                            <span className="font-medium text-[#1F1C18]">CTA:</span> {form.cta_text}
                          </p>
                        )}
                      </section>
                    </article>
                  )}

                  {/* WRITE MODE: Distraction-Free Stacked Form */}
                  {scriptMode === 'write' && (
                    <div className="space-y-6">
                      <div>
                        <label htmlFor="script-hook" className="mb-1.5 block text-[12px] font-medium text-[#6E675D]">
                          0–1s Hook
                        </label>
                        <div className={WRITE_FIELD_CLS}>
                          <AutoTextarea
                            id="script-hook"
                            value={form.hook || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, hook: val }))}
                            placeholder="Write the scroll-stopping opening line…"
                            minRows={2}
                            className="text-[15.5px] font-medium leading-relaxed text-[#1F1C18] placeholder:text-[#C9C1B5]"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-baseline justify-between gap-2">
                          <label htmlFor="script-body" className="text-[12px] font-medium text-[#6E675D]">
                            Full Script
                          </label>
                          <span className="text-[11.5px] text-[#9B9388]">
                            [0-1s HOOK] · SPEAKER: line · (SFX: cue)
                          </span>
                        </div>
                        <div className={WRITE_FIELD_CLS}>
                          <AutoTextarea
                            id="script-body"
                            value={form.script_body || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, script_body: val }))}
                            placeholder={`[0-1s HOOK]\nDOCTOR: ...\n\n[1-16s PROBLEM]\nRECEPTIONIST: ...\n(SFX: phone ringing)\n\n[16-26s SOLUTION]\n...\n\n[26-30s CTA]\n...`}
                            minRows={12}
                            className="text-[15.5px] leading-[1.8] text-[#2E2A25] placeholder:text-[#C9C1B5]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="script-visuals" className="mb-1.5 block text-[12px] font-medium text-[#6E675D]">
                          Visual Cues
                        </label>
                        <div className={WRITE_FIELD_CLS}>
                          <AutoTextarea
                            id="script-visuals"
                            value={form.visual_cues || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, visual_cues: val }))}
                            placeholder="Camera angles, character shots, on-screen text…"
                            minRows={3}
                            className="text-[14.5px] leading-[1.75] text-[#2E2A25] placeholder:text-[#C9C1B5]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="script-caption" className="mb-1.5 block text-[12px] font-medium text-[#6E675D]">
                          Caption
                        </label>
                        <div className={WRITE_FIELD_CLS}>
                          <AutoTextarea
                            id="script-caption"
                            value={form.caption || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, caption: val }))}
                            placeholder="Instagram / YouTube caption and hashtags…"
                            minRows={3}
                            className="text-[14.5px] leading-[1.75] text-[#2E2A25] placeholder:text-[#C9C1B5]"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="script-cta" className="mb-1.5 block text-[12px] font-medium text-[#6E675D]">
                          CTA Text
                        </label>
                        <input
                          id="script-cta"
                          value={form.cta_text || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, cta_text: e.target.value }))}
                          placeholder="Spoken or pinned call to action…"
                          className="w-full rounded-xl bg-[#FAF9F6] px-4 py-2.5 text-[14.5px] text-[#2E2A25] outline-none transition placeholder:text-[#C9C1B5] focus:bg-[#FAF9F6] focus:ring-2 focus:ring-[#D96343]/25"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Sidebar: Quiet Details */}
                <aside className="lg:border-l lg:border-[#EFEAE1] lg:pl-6">
                  <p className="mb-3 text-[11px] font-medium tracking-wide text-[#9B9388] uppercase">
                    Details
                  </p>

                  <div className="space-y-0.5">
                    <DetailRow label="Specialty">
                      <select
                        value={form.target_specialty || 'All Clinics'}
                        onChange={(e) => setForm((prev) => ({ ...prev, target_specialty: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        {SPECIALTIES.map((sp) => (
                          <option key={sp} value={sp}>{sp}</option>
                        ))}
                      </select>
                    </DetailRow>

                    <DetailRow label="Platform">
                      <select
                        value={form.platform || 'Instagram Reels'}
                        onChange={(e) => setForm((prev) => ({ ...prev, platform: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        {PLATFORMS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </DetailRow>

                    <DetailRow label="Format">
                      <select
                        value={form.format || 'AI Video'}
                        onChange={(e) => setForm((prev) => ({ ...prev, format: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        {FORMATS.map((f) => (
                          <option key={f} value={f}>{f}</option>
                        ))}
                      </select>
                    </DetailRow>

                    <DetailRow label="Duration">
                      <input
                        type="number"
                        min={5}
                        value={form.duration_sec ?? ''}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            duration_sec: e.target.value ? Number(e.target.value) : null,
                          }))
                        }
                        placeholder="30 sec"
                        className={`${DETAIL_CONTROL_CLS} tabular-nums placeholder:text-[#C9C1B5]`}
                      />
                    </DetailRow>

                    <DetailRow label="Pillar">
                      <select
                        value={form.pillar || PILLARS[0]}
                        onChange={(e) => setForm((prev) => ({ ...prev, pillar: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        {PILLARS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </DetailRow>

                    <DetailRow label="Priority">
                      <select
                        value={form.priority || 'medium'}
                        onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value as Priority }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                      </select>
                    </DetailRow>

                    <DetailRow label="CTA Type">
                      <select
                        value={form.cta_type || CTA_TYPES[0]}
                        onChange={(e) => setForm((prev) => ({ ...prev, cta_type: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      >
                        {CTA_TYPES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </DetailRow>
                  </div>

                  {/* Cast */}
                  <div className="mt-5 border-t border-[#EFEAE1] pt-4">
                    <p className="mb-2 text-[12px] text-[#9B9388]">Cast</p>
                    <div className="flex flex-wrap gap-1.5">
                      {CHARACTERS.map((char) => {
                        const active = (form.characters_used || []).includes(char)
                        return (
                          <button
                            key={char}
                            type="button"
                            onClick={() => toggleCharacter(char)}
                            className={`rounded-md px-2 py-1 text-[11.5px] font-medium transition ${
                              active
                                ? 'bg-[#FDF0EB] text-[#B54325] ring-1 ring-[#F3D0C4]'
                                : 'bg-[#FAF9F6] text-[#6E675D] hover:bg-[#F4F2EC] hover:text-[#2E2A25]'
                            }`}
                          >
                            {char}
                          </button>
                        )
                      })}
                    </div>
                  </div>

                  {/* Dates & Links */}
                  <div className="mt-5 space-y-0.5 border-t border-[#EFEAE1] pt-4">
                    <DetailRow label="Scheduled">
                      <input
                        type="date"
                        value={form.scheduled_date || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, scheduled_date: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      />
                    </DetailRow>
                    <DetailRow label="Published">
                      <input
                        type="date"
                        value={form.published_date || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, published_date: e.target.value }))}
                        className={DETAIL_CONTROL_CLS}
                      />
                    </DetailRow>
                    <DetailRow label="Video Link">
                      <div className="flex items-center gap-1">
                        <input
                          value={form.video_url || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, video_url: e.target.value }))}
                          placeholder="Paste URL…"
                          className={`${DETAIL_CONTROL_CLS} placeholder:text-[#C9C1B5]`}
                        />
                        {form.video_url && (
                          <a
                            href={safeExternalUrl(form.video_url)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open video URL"
                            className="shrink-0 rounded p-1 text-[#9B9388] hover:bg-[#F4F2EC] hover:text-[#C35032]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </DetailRow>
                    <DetailRow label="Asset Link">
                      <div className="flex items-center gap-1">
                        <input
                          value={form.asset_url || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, asset_url: e.target.value }))}
                          placeholder="Flow / Drive…"
                          className={`${DETAIL_CONTROL_CLS} placeholder:text-[#C9C1B5]`}
                        />
                        {form.asset_url && (
                          <a
                            href={safeExternalUrl(form.asset_url)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open asset URL"
                            className="shrink-0 rounded p-1 text-[#9B9388] hover:bg-[#F4F2EC] hover:text-[#C35032]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </DetailRow>
                  </div>

                  {/* Subtle Bottom Actions */}
                  <div className="mt-6 space-y-0.5 border-t border-[#EFEAE1] pt-4">
                    {item.stream === 'organic' && (
                      <button
                        type="button"
                        onClick={() => void onPromoteToAd(item)}
                        className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] font-medium text-amber-700 transition hover:bg-amber-50"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Promote to Ad
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] text-[#575046] transition hover:bg-[#F4F2EC] hover:text-[#1F1C18]"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Link copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Share Link
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm(`Delete ${item.code} "${item.title}"?`)) {
                          await onDeleteItem(item)
                          onClose()
                        }
                      }}
                      className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-[12.5px] text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                </aside>
              </div>
            )}

            {/* TAB 2: STATS */}
            {tab === 'performance' && (
              <div className="max-w-3xl space-y-10">
                {/* Summary Strip */}
                <div className="grid grid-cols-3 gap-6 border-b border-[#E8E3DA] pb-6">
                  <div>
                    <p className="text-[12px] text-[#9B9388]">Engagement</p>
                    <p className="mt-1 font-display text-[32px] font-medium leading-none tracking-[-0.02em] text-[#1F1C18] tabular-nums">
                      {engRate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9B9388]">Save Rate</p>
                    <p className="mt-1 font-display text-[32px] font-medium leading-none tracking-[-0.02em] text-[#1F1C18] tabular-nums">
                      {saveRate}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[12px] text-[#9B9388]">Cost per Lead</p>
                    <p className="mt-1 font-display text-[32px] font-medium leading-none tracking-[-0.02em] text-[#C35032] tabular-nums">
                      {cpl !== null ? formatINR(cpl) : '—'}
                    </p>
                  </div>
                </div>

                {/* Metric Inputs */}
                <section>
                  <h3 className="mb-4 text-[12px] font-medium tracking-wide text-[#9B9388] uppercase">
                    Numbers
                  </h3>
                  <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-3 lg:grid-cols-4">
                    {[
                      { key: 'views', label: 'Views' },
                      { key: 'likes', label: 'Likes' },
                      { key: 'comments_count', label: 'Comments' },
                      { key: 'shares', label: 'Shares' },
                      { key: 'saves', label: 'Saves' },
                      { key: 'clicks', label: 'Clicks' },
                      { key: 'leads', label: 'Leads' },
                      { key: 'demos_booked', label: 'Demos Booked' },
                      { key: 'customers_won', label: 'Customers Won' },
                      { key: 'ad_spend_inr', label: 'Ad Spend (₹)' },
                      { key: 'retention_pct', label: 'Retention %' },
                      { key: 'avg_watch_sec', label: 'Avg Watch (s)' },
                    ].map((m) => (
                      <label
                        key={m.key}
                        className="block border-b border-[#E8E3DA] pb-2 transition focus-within:border-[#D96343]"
                      >
                        <span className="block text-[11.5px] text-[#9B9388]">{m.label}</span>
                        <input
                          type="number"
                          min={0}
                          step={m.key === 'retention_pct' || m.key === 'avg_watch_sec' ? '0.1' : '1'}
                          value={((form as Record<string, unknown>)[m.key] as number) ?? 0}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, [m.key]: Number(e.target.value) }))
                          }
                          className="mt-1 w-full bg-transparent text-[16px] font-medium text-[#1F1C18] tabular-nums outline-none"
                        />
                      </label>
                    ))}
                  </div>
                </section>

                {/* Growth Snapshots */}
                <section className="border-t border-[#E8E3DA] pt-8">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="font-display text-[19px] font-medium text-[#1F1C18]">Growth Snapshots</h3>
                      <p className="text-[12px] text-[#9B9388]">
                        Record check-ins (Day 1, Day 3, Day 7) to track momentum.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        value={snapLabel}
                        onChange={(e) => setSnapLabel(e.target.value)}
                        placeholder="Day 7 check"
                        className="w-32 rounded-lg bg-[#FAF9F6] px-2.5 py-1.5 text-[12.5px] text-[#2E2A25] outline-none focus:ring-2 focus:ring-[#D96343]/25"
                      />
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleLogSnapshot()}
                        className="rounded-lg bg-[#1F1C18] px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#332E28] disabled:opacity-60"
                      >
                        + Snapshot
                      </button>
                    </div>
                  </div>
                  {chartData.length > 0 ? (
                    <div className="mt-6 h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" vertical={false} />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#8A8175' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: '#8A8175' }} axisLine={false} tickLine={false} width={44} />
                          <Tooltip
                            formatter={(v: unknown) => formatNumber(Number(v))}
                            contentStyle={{ borderRadius: 10, borderColor: '#EDE8E0', fontSize: 12 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="views"
                            stroke="#D96343"
                            strokeWidth={2}
                            dot={{ r: 3, fill: '#D96343' }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-6 py-6 text-center text-[13px] text-[#9B9388]">
                      No snapshots logged yet.
                    </p>
                  )}
                </section>

                {/* Post-Mortem */}
                <section className="space-y-5 border-t border-[#E8E3DA] pt-8">
                  <h3 className="font-display text-[19px] font-medium text-[#1F1C18]">Post-Mortem</h3>
                  <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                    <div>
                      <label className="mb-1.5 block text-[12px] font-medium text-emerald-700">
                        What worked
                      </label>
                      <div className={WRITE_FIELD_CLS}>
                        <AutoTextarea
                          value={form.went_well || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, went_well: val }))}
                          placeholder="Hook, pacing, comments, shares…"
                          minRows={3}
                          className="text-[14px] leading-relaxed text-[#2E2A25] placeholder:text-[#C9C1B5]"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="mb-1.5 block text-[12px] font-medium text-rose-700">
                        What didn&apos;t
                      </label>
                      <div className={WRITE_FIELD_CLS}>
                        <AutoTextarea
                          value={form.went_wrong || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, went_wrong: val }))}
                          placeholder="Drop-off point, weak CTA, pacing…"
                          minRows={3}
                          className="text-[14px] leading-relaxed text-[#2E2A25] placeholder:text-[#C9C1B5]"
                        />
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12px] font-medium text-[#6E675D]">
                      Next action
                    </label>
                    <input
                      value={form.next_action || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, next_action: e.target.value }))}
                      placeholder="e.g. Remix the opening 2s as AD02-V1"
                      className="w-full rounded-xl bg-[#FAF9F6] px-4 py-2.5 text-[14px] text-[#2E2A25] outline-none placeholder:text-[#C9C1B5] focus:bg-[#FAF9F6] focus:ring-2 focus:ring-[#D96343]/25"
                    />
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: NOTES & HISTORY */}
            {tab === 'notes_history' && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                {/* Left: Feedback & Notes */}
                <section className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-[19px] font-medium text-[#1F1C18]">Feedback</h3>
                    <div className="flex items-center gap-3 text-[12px]">
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleQuickApproval(true)}
                        className="font-medium text-emerald-700 hover:underline disabled:opacity-60"
                      >
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleQuickApproval(false)}
                        className="font-medium text-amber-700 hover:underline disabled:opacity-60"
                      >
                        Needs changes
                      </button>
                    </div>
                  </div>

                  <form onSubmit={(e) => void handleAddNote(e)} className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(['note', 'idea', 'feedback', 'change_request'] as NoteType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewNoteType(t)}
                          className={`rounded-full px-2.5 py-0.5 text-[11.5px] font-medium capitalize transition ${
                            newNoteType === t
                              ? 'bg-[#1F1C18] text-white'
                              : 'bg-[#F4F2EC] text-[#6E675D] hover:text-[#2E2A25]'
                          }`}
                        >
                          {t.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                    <textarea
                      rows={3}
                      value={newNoteBody}
                      onChange={(e) => setNewNoteBody(e.target.value)}
                      placeholder="Write a note, hook idea, or feedback…"
                      className="w-full rounded-xl bg-[#FAF9F6] px-3.5 py-2.5 text-[13.5px] text-[#2E2A25] outline-none placeholder:text-[#9B9388] focus:bg-[#FAF9F6] focus:ring-2 focus:ring-[#D96343]/25"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busySub || !newNoteBody.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F1C18] px-3.5 py-1.5 text-[12px] font-medium text-white transition hover:bg-[#332E28] disabled:opacity-50"
                      >
                        <Send className="h-3 w-3" />
                        Post note
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-[#EFEAE1]">
                    {notes.map((n) => {
                      const author = profiles.find((p) => p.id === n.author_id)
                      return (
                        <article key={n.id} className="py-4 first:pt-2">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <Avatar profile={author} size="sm" />
                              <div>
                                <p className="text-[12.5px] font-medium text-[#1F1C18]">
                                  {author?.full_name || 'Team Member'}{' '}
                                  <span className="font-normal text-[#9B9388]">
                                    {formatRole(author?.role)}
                                  </span>
                                </p>
                                <p className="text-[11px] text-[#9B9388]">
                                  {formatRelativeTime(n.created_at)}
                                </p>
                              </div>
                            </div>
                            <NoteTypeBadge type={n.note_type} />
                          </div>
                          <p className="mt-2.5 pl-9 whitespace-pre-wrap text-[13.5px] leading-relaxed text-[#464038]">
                            {n.body}
                          </p>
                        </article>
                      )
                    })}
                    {notes.length === 0 && (
                      <p className="py-8 text-center text-[13px] text-[#9B9388]">
                        No notes yet.
                      </p>
                    )}
                  </div>
                </section>

                {/* Right: Revision History */}
                <section className="space-y-6 lg:border-l lg:border-[#EFEAE1] lg:pl-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-[19px] font-medium text-[#1F1C18]">History</h3>
                    <div className="inline-flex rounded-lg bg-[#F4F2EC] p-0.5">
                      {([
                        { id: 'all', label: 'All' },
                        { id: 'script', label: 'Script' },
                        { id: 'hook', label: 'Hook' },
                        { id: 'caption', label: 'Caption' },
                      ] as { id: HistoryFilter; label: string }[]).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setHistoryFilter(f.id)}
                          className={`rounded-md px-2 py-0.5 text-[11.5px] font-medium transition ${
                            historyFilter === f.id
                              ? 'bg-white text-[#1F1C18] shadow-xs'
                              : 'text-[#6E675D] hover:text-[#2E2A25]'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-[#EFEAE1]">
                    {filteredRevisions.map((rev) => {
                      const editor = profiles.find((p) => p.id === rev.edited_by)
                      return (
                        <div key={rev.id} className="py-4 first:pt-2">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="rounded bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[11px] font-medium text-[#575046]">
                                v{rev.version_num}
                              </span>
                              <div>
                                <p className="text-[12.5px] font-medium text-[#1F1C18]">
                                  {rev.change_summary || 'Script updated'}
                                </p>
                                <p className="text-[11px] text-[#9B9388]">
                                  {editor?.full_name || 'Team'} · {formatDate(rev.created_at)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRestoreRevision(rev)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-[11.5px] font-medium text-[#6E675D] transition hover:bg-[#F4F2EC] hover:text-[#1F1C18]"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Restore
                            </button>
                          </div>
                          {rev.hook && (
                            <p className="mt-2.5 border-l-2 border-[#D96343]/60 pl-3 text-[12.5px] leading-relaxed text-[#575046]">
                              {rev.hook}
                            </p>
                          )}
                          {rev.script_body && (
                            <pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg bg-[#FAF9F6] px-3 py-2 font-sans text-[12.5px] leading-relaxed text-[#575046]">
                              {rev.script_body}
                            </pre>
                          )}
                        </div>
                      )
                    })}
                    {filteredRevisions.length === 0 && (
                      <p className="py-8 text-center text-[13px] text-[#9B9388]">
                        {revisions.length === 0
                          ? 'No revisions yet.'
                          : 'No revisions match this filter.'}
                      </p>
                    )}
                  </div>
                </section>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
