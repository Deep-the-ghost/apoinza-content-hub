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
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Eye,
  History,
  MessageSquare,
  PenLine,
  RotateCcw,
  Rocket,
  Save,
  Send,
  Sparkles,
  Target,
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

/** Renders screenplay text with timestamp chips, bold speaker lines, and subtle SFX/camera cues */
function renderInlineCues(text: string): ReactNode[] {
  // Split out parenthetical cues like (SFX: ding), (whispering), (cuts to app)
  const parts = text.split(/(\([^)]{2,90}\))/g)
  return parts.map((part, idx) => {
    if (/^\([^)]+\)$/.test(part)) {
      return (
        <span key={idx} className="text-[13.5px] italic text-stone-500">
          {part}
        </span>
      )
    }
    return <span key={idx}>{part}</span>
  })
}

function ScreenplayRenderer({ text }: { text: string }) {
  const lines = text.split('\n')

  return (
    <div className="space-y-3 text-[15.5px] leading-[1.8] text-slate-800">
      {lines.map((rawLine, idx) => {
        const line = rawLine.trim()
        if (!line) {
          return <div key={idx} className="h-2.5" />
        }

        // Timestamp / Beat header: e.g. [0-1s HOOK], [1-16s PROBLEM], [0:00–0:03 HOOK]
        const beatMatch = line.match(/^\[([^\]]{2,80})\]\s*(.*)$/)
        if (beatMatch) {
          const tag = beatMatch[1].trim()
          const rest = beatMatch[2].trim()
          const isCueTag = /^(sfx|camera|cam|cut|visual|b-roll|on-screen|text|audio|music|vo|overlay)\b/i.test(tag)
          const isHookTag = /hook/i.test(tag)

          if (isCueTag) {
            return (
              <div key={idx} className="flex flex-wrap items-baseline gap-2 pt-0.5 text-[13.5px] italic text-slate-500">
                <span className="rounded-md bg-slate-200/80 px-2 py-0.5 font-mono text-[11px] font-semibold not-italic text-slate-700">
                  {tag}
                </span>
                {rest && <span>{rest}</span>}
              </div>
            )
          }

          return (
            <div key={idx} className={idx === 0 ? 'space-y-2' : 'space-y-2 pt-5'}>
              <div className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold tracking-wide uppercase shadow-xs ${
                    isHookTag
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#111315] text-slate-100'
                  }`}
                >
                  {tag}
                </span>
              </div>
              {rest && <p className="text-[15.5px] leading-[1.8] text-slate-800">{renderInlineCues(rest)}</p>}
            </div>
          )
        }

        // Standalone stage / SFX / camera cue line
        if (/^\((sfx|camera|cut|visual|b-roll|on-screen|text|music|audio)/i.test(line) || /^(sfx|camera|visual|on-screen text|cut to|b-roll)\s*:/i.test(line)) {
          return (
            <p key={idx} className="border-l-2 border-slate-300 pl-3.5 text-[13.5px] italic leading-relaxed text-slate-500">
              {line}
            </p>
          )
        }

        // Markdown-style divider
        if (/^[-—_]{3,}$/.test(line)) {
          return <hr key={idx} className="my-5 border-slate-200" />
        }

        // Speaker dialogue line: e.g. "DOCTOR: ...", "Receptionist (Saree): ..."
        const speakerMatch = line.match(/^([A-Z][A-Za-z0-9\s/()&.'-]{1,34}):\s+(.+)$/)
        if (speakerMatch) {
          const speaker = speakerMatch[1].trim()
          const dialogue = speakerMatch[2].trim()
          const isMetaLabel = /^(note|tip|cta|scene|setting|location|duration|format|caption|hook)\b/i.test(speaker)
          if (isMetaLabel) {
            return (
              <p key={idx} className="text-[14px] leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-800">{speaker}:</span>{' '}
                {renderInlineCues(dialogue)}
              </p>
            )
          }
          return (
            <div key={idx} className="pl-0.5">
              <p className="text-[15.5px] leading-[1.8] text-slate-800">
                <span className="mr-2 font-bold text-[#0F172A]">{speaker}:</span>
                {renderInlineCues(dialogue)}
              </p>
            </div>
          )
        }

        return (
          <p key={idx} className="text-[15.5px] leading-[1.8] text-slate-800">
            {renderInlineCues(line)}
          </p>
        )
      })}
    </div>
  )
}

function RailField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[11.5px] font-medium text-stone-500">{label}</label>
      {children}
    </div>
  )
}

const RAIL_INPUT_CLS =
  'w-full rounded-lg border border-stone-200/90 bg-stone-50/50 px-2.5 py-1.5 text-[12.5px] text-stone-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/10'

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
  const statusMeta = STATUS_META[currentStatus] || STATUS_META.idea

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/35 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) attemptClose()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={form.title || item.title}
        className="flex h-full w-full max-w-5xl flex-col border-l border-stone-200 bg-white shadow-2xl"
      >
        {/* Clean Sticky Header — 1 airy row */}
        <header className="flex h-14 shrink-0 items-center justify-between gap-3 border-b border-stone-200/80 bg-white px-5 sm:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <CodeBadge code={item.code} stream={item.stream} />
            <span className="hidden text-[12px] font-medium text-stone-400 sm:inline">
              {item.stream === 'organic' ? 'Organic' : 'Paid Ad'}
            </span>
            <span className="hidden h-3.5 w-px bg-stone-200 sm:inline" />
            <select
              aria-label="Content status"
              value={currentStatus}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, status: e.target.value as ContentStatus }))
              }
              className={`rounded-full border px-2.5 py-1 text-[12px] font-medium outline-none transition focus:ring-2 focus:ring-teal-600/20 ${statusMeta.bg} ${statusMeta.text} ${statusMeta.border}`}
            >
              {STATUS_ORDER.map((st) => (
                <option key={st} value={st} className="bg-white text-stone-800">
                  {STATUS_META[st].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden text-[12px] font-medium text-stone-400 md:inline">
              {savedToast ? (
                <span className="text-emerald-700">Saved</span>
              ) : isDirty ? (
                <span className="text-amber-700">Unsaved changes</span>
              ) : (
                'Saved'
              )}
            </span>

            {(currentStatus === 'idea' || currentStatus === 'scripting') && (
              <button
                type="button"
                disabled={busySub}
                onClick={() => void handleSendForReview()}
                className="hidden items-center gap-1.5 rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-[12px] font-medium text-stone-700 transition hover:bg-stone-50 disabled:opacity-60 sm:inline-flex"
              >
                <Send className="h-3.5 w-3.5 text-teal-700" />
                Send for Review
              </button>
            )}

            {currentStatus === 'review' && (
              <button
                type="button"
                disabled={busySub}
                onClick={() => void handleQuickApproval(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[12px] font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                Approve
              </button>
            )}

            <button
              type="button"
              onClick={() => void handleSave()}
              disabled={saving}
              title="Save changes (Ctrl/Cmd + S)"
              className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-teal-800 disabled:opacity-60"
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
              className="rounded-lg p-1.5 text-stone-400 transition hover:bg-stone-100 hover:text-stone-700"
              aria-label="Close editor"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </header>

        {/* Scrollable Studio Canvas */}
        <div className="flex-1 overflow-y-auto bg-white">
          {/* Document Header */}
          <div className="mx-auto max-w-5xl px-5 pt-7 pb-0 sm:px-8">
            <input
              value={form.title || ''}
              onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
              placeholder="Untitled episode"
              className="w-full border-0 bg-transparent text-[22px] font-bold leading-tight tracking-[-0.02em] text-stone-900 placeholder:text-stone-300 focus:outline-none focus:ring-0 sm:text-[24px]"
            />
            <p className="mt-1.5 text-[12.5px] text-stone-500">
              {parentSeries ? `${parentSeries.title}` : item.stream === 'organic' ? 'Organic Series' : 'Paid Ad Campaign'}
              {' · '}
              Created by {creator?.full_name || 'Team'}
              {' · '}
              Updated {formatRelativeTime(item.updated_at)} by {updater?.full_name || 'Team'}
            </p>

            {/* Clean 3-Tab Underline Bar */}
            <nav className="mt-6 flex items-center gap-6 border-b border-stone-200/80" aria-label="Editor sections">
              {[
                { id: 'script' as Tab, label: 'Script' },
                { id: 'performance' as Tab, label: 'Performance' },
                {
                  id: 'notes_history' as Tab,
                  label: `Notes & History`,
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
                      active ? 'text-stone-900' : 'text-stone-500 hover:text-stone-800'
                    }`}
                  >
                    <span>{t.label}</span>
                    {typeof t.count === 'number' && t.count > 0 && (
                      <span className={`text-[11.5px] tabular-nums ${active ? 'text-teal-700' : 'text-stone-400'}`}>
                        {t.count}
                      </span>
                    )}
                    {active && (
                      <span className="absolute inset-x-0 bottom-[-1px] h-[2px] rounded-full bg-teal-700" />
                    )}
                  </button>
                )
              })}
            </nav>
          </div>

          {/* Tab Body */}
          <div className="mx-auto max-w-5xl px-5 py-7 sm:px-8">
            {/* TAB 1: SCRIPT STUDIO */}
            {tab === 'script' && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_272px]">
                {/* Left 70% — Distraction-Free Script Canvas */}
                <div className="min-w-0">
                  {/* Read / Write Toggle Pill */}
                  <div className="mb-6 flex items-center justify-between gap-3">
                    <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                      <button
                        type="button"
                        onClick={() => setScriptMode('read')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium transition ${
                          scriptMode === 'read'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Read View
                      </button>
                      <button
                        type="button"
                        onClick={() => setScriptMode('write')}
                        className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-[12px] font-medium transition ${
                          scriptMode === 'write'
                            ? 'bg-white text-stone-900 shadow-xs'
                            : 'text-stone-500 hover:text-stone-800'
                        }`}
                      >
                        <PenLine className="h-3.5 w-3.5" />
                        Write View
                      </button>
                    </div>
                    {form.duration_sec && (
                      <span className="text-[12px] font-medium text-stone-400 tabular-nums">
                        {form.duration_sec}s runtime
                      </span>
                    )}
                  </div>

                  {/* 2-Column Problem -> Solution Brief Card (always visible at top!) */}
                  <section className="mb-6 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                    <div className="rounded-2xl bg-gradient-to-br from-rose-50/90 to-amber-50/40 p-4.5 ring-1 ring-rose-200/60">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.08em] text-rose-700 uppercase">
                          <Target className="h-3.5 w-3.5 text-rose-600" />
                          Problem It Solves
                        </span>
                        {scriptMode === 'read' && (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[11px] font-semibold text-rose-700/80 hover:text-rose-900 hover:underline"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                      {scriptMode === 'read' ? (
                        form.problem_solved?.trim() ? (
                          <p className="text-[14px] font-semibold leading-snug text-[#0F172A]">
                            {form.problem_solved}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[13px] italic text-rose-700/70 hover:text-rose-900"
                          >
                            Add the clinic pain point this reel solves…
                          </button>
                        )
                      ) : (
                        <AutoTextarea
                          value={form.problem_solved || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, problem_solved: val }))}
                          placeholder="e.g. Missed 11 PM WhatsApp enquiries turning into lost patients"
                          minRows={2}
                          className="text-[14px] font-medium leading-snug text-[#0F172A] placeholder:text-rose-400"
                        />
                      )}
                    </div>

                    <div className="rounded-2xl bg-gradient-to-br from-teal-50/90 to-emerald-50/35 p-4.5 ring-1 ring-teal-200/70">
                      <div className="mb-2 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.08em] text-teal-800 uppercase">
                          <Sparkles className="h-3.5 w-3.5 text-teal-600" />
                          Apoinza Feature / Service
                        </span>
                        {scriptMode === 'read' && (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[11px] font-semibold text-teal-700/80 hover:text-teal-950 hover:underline"
                          >
                            Edit
                          </button>
                        )}
                      </div>
                      {scriptMode === 'read' ? (
                        form.apoinza_feature?.trim() ? (
                          <p className="text-[14px] font-semibold leading-snug text-[#0F172A]">
                            {form.apoinza_feature}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[13px] italic text-teal-700/70 hover:text-teal-900"
                          >
                            Add which Apoinza feature or service we are highlighting…
                          </button>
                        )
                      ) : (
                        <AutoTextarea
                          value={form.apoinza_feature || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, apoinza_feature: val }))}
                          placeholder="e.g. 24/7 WhatsApp Booking & AI Auto-Reply"
                          minRows={2}
                          className="text-[14px] font-medium leading-snug text-[#0F172A] placeholder:text-teal-500/60"
                        />
                      )}
                    </div>
                  </section>

                  {/* Hook Callout Box */}
                  <section className="mb-7 rounded-2xl border-l-4 border-[#0F766E] bg-[#111315] px-5 py-4.5 text-white shadow-sm">
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-[11px] font-bold tracking-[0.08em] text-[#5EEAD4] uppercase">
                        0–1s Thumb-Stop Hook
                      </span>
                      {scriptMode === 'read' && (
                        <button
                          type="button"
                          onClick={() => setScriptMode('write')}
                          className="text-[11.5px] font-semibold text-slate-300 hover:text-white hover:underline"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                    {scriptMode === 'read' ? (
                      form.hook?.trim() ? (
                        <p className="text-[16px] font-medium leading-relaxed text-white">
                          {form.hook}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setScriptMode('write')}
                          className="text-[14px] italic text-slate-400 hover:text-white"
                        >
                          Add the opening hook line…
                        </button>
                      )
                    ) : (
                      <AutoTextarea
                        value={form.hook || ''}
                        onChange={(val) => setForm((prev) => ({ ...prev, hook: val }))}
                        placeholder="Write the scroll-stopping line for the first second…"
                        minRows={2}
                        className="text-[16px] font-medium leading-relaxed text-white placeholder:text-slate-500"
                      />
                    )}
                  </section>

                  {/* Full Screenplay Body */}
                  <section className="pb-6">
                    <div className="mb-3 flex items-center justify-between">
                      <h3 className="text-[12px] font-bold tracking-[0.07em] text-slate-500 uppercase">
                        Screenplay
                      </h3>
                      {scriptMode === 'write' && (
                        <span className="text-[11.5px] text-slate-400">
                          Use [0-1s HOOK], SPEAKER: line, (SFX: cue)
                        </span>
                      )}
                    </div>

                    {scriptMode === 'read' ? (
                      hasScript ? (
                        <div
                          onDoubleClick={() => setScriptMode('write')}
                          className="min-h-[160px] rounded-2xl bg-[#FAF9F6] p-6 ring-1 ring-slate-900/[0.06] sm:p-7"
                        >
                          <ScreenplayRenderer text={form.script_body || ''} />
                        </div>
                      ) : (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-[#FAF9F6] px-6 py-12 text-center">
                          <p className="text-[14.5px] font-semibold text-slate-700">No script written yet</p>
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2 text-[12.5px] font-semibold text-white hover:bg-[#0D9488]"
                          >
                            <PenLine className="h-3.5 w-3.5" />
                            Start writing
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="rounded-2xl border border-slate-200 bg-white px-5 py-4 transition focus-within:border-[#0F766E] focus-within:ring-2 focus-within:ring-teal-600/15">
                        <AutoTextarea
                          value={form.script_body || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, script_body: val }))}
                          placeholder={`[0-1s HOOK]\nDOCTOR: ...\n\n[1-16s CONFLICT]\nRECEPTIONIST (SAREE): ...\n(SFX: phone ringing non-stop)\n\n[16-26s APOINZA SOLUTION]\n...\n\n[26-30s CTA]\n...`}
                          minRows={12}
                          className="text-[15.5px] leading-[1.8] text-slate-800 placeholder:text-slate-300"
                        />
                      </div>
                    )}
                  </section>

                  {/* Visual Cues */}
                  <section className="border-t border-stone-200/70 py-6">
                    <h3 className="mb-2.5 text-[13px] font-semibold text-stone-700">
                      Visual &amp; Editing Cues
                    </h3>
                    {scriptMode === 'read' ? (
                      form.visual_cues?.trim() ? (
                        <p className="whitespace-pre-wrap text-[14px] leading-[1.7] text-stone-600">
                          {form.visual_cues}
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setScriptMode('write')}
                          className="text-[13px] italic text-stone-400 hover:text-teal-700"
                        >
                          Add camera angles, Flow character cues, or B-roll notes…
                        </button>
                      )
                    ) : (
                      <div className="rounded-xl border border-stone-200 bg-stone-50/40 px-4 py-3 focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-600/10">
                        <AutoTextarea
                          value={form.visual_cues || ''}
                          onChange={(val) => setForm((prev) => ({ ...prev, visual_cues: val }))}
                          placeholder="Camera framing, Flow character shots, on-screen text, pacing…"
                          minRows={3}
                          className="text-[14px] leading-[1.7] text-stone-700 placeholder:text-stone-300"
                        />
                      </div>
                    )}
                  </section>

                  {/* Ready-to-Post Caption & CTA */}
                  <section className="border-t border-stone-200/70 py-6">
                    <h3 className="mb-2.5 text-[13px] font-semibold text-stone-700">
                      Ready-to-Post Caption &amp; CTA
                    </h3>
                    {scriptMode === 'read' ? (
                      <div className="space-y-3">
                        {form.caption?.trim() ? (
                          <p className="whitespace-pre-wrap text-[14px] leading-[1.7] text-stone-700">
                            {form.caption}
                          </p>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setScriptMode('write')}
                            className="text-[13px] italic text-stone-400 hover:text-teal-700"
                          >
                            Add caption, hashtags, and closing CTA…
                          </button>
                        )}
                        {form.cta_text?.trim() && (
                          <p className="rounded-lg bg-stone-50 px-3.5 py-2 text-[13px] text-stone-700">
                            <span className="font-semibold text-stone-900">CTA:</span> {form.cta_text}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="rounded-xl border border-stone-200 bg-stone-50/40 px-4 py-3 focus-within:border-teal-600 focus-within:bg-white focus-within:ring-2 focus-within:ring-teal-600/10">
                          <AutoTextarea
                            value={form.caption || ''}
                            onChange={(val) => setForm((prev) => ({ ...prev, caption: val }))}
                            placeholder="Write the Instagram/YouTube caption and hashtags…"
                            minRows={3}
                            className="text-[14px] leading-[1.7] text-stone-700 placeholder:text-stone-300"
                          />
                        </div>
                        <input
                          value={form.cta_text || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, cta_text: e.target.value }))}
                          placeholder="Spoken or pinned CTA line (optional)"
                          className="w-full rounded-xl border border-stone-200 bg-stone-50/40 px-3.5 py-2 text-[13.5px] text-stone-800 outline-none focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/10"
                        />
                      </div>
                    )}
                  </section>
                </div>

                {/* Right 30% — Calm Properties Rail */}
                <aside className="space-y-5 lg:border-l lg:border-stone-200/80 lg:pl-7">
                  <p className="text-[12px] font-semibold text-stone-500">Properties</p>

                  <div className="space-y-4">
                    <RailField label="Target Specialty">
                      <select
                        value={form.target_specialty || 'All Clinics'}
                        onChange={(e) => setForm((prev) => ({ ...prev, target_specialty: e.target.value }))}
                        className={RAIL_INPUT_CLS}
                      >
                        {SPECIALTIES.map((sp) => (
                          <option key={sp} value={sp}>{sp}</option>
                        ))}
                      </select>
                    </RailField>

                    <div className="grid grid-cols-2 gap-3">
                      <RailField label="Platform">
                        <select
                          value={form.platform || 'Instagram Reels'}
                          onChange={(e) => setForm((prev) => ({ ...prev, platform: e.target.value }))}
                          className={RAIL_INPUT_CLS}
                        >
                          {PLATFORMS.map((p) => (
                            <option key={p} value={p}>{p}</option>
                          ))}
                        </select>
                      </RailField>
                      <RailField label="Format">
                        <select
                          value={form.format || 'AI Video'}
                          onChange={(e) => setForm((prev) => ({ ...prev, format: e.target.value }))}
                          className={RAIL_INPUT_CLS}
                        >
                          {FORMATS.map((f) => (
                            <option key={f} value={f}>{f}</option>
                          ))}
                        </select>
                      </RailField>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <RailField label="Duration (sec)">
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
                          placeholder="30"
                          className={`${RAIL_INPUT_CLS} tabular-nums`}
                        />
                      </RailField>
                      <RailField label="Priority">
                        <select
                          value={form.priority || 'medium'}
                          onChange={(e) => setForm((prev) => ({ ...prev, priority: e.target.value as Priority }))}
                          className={RAIL_INPUT_CLS}
                        >
                          <option value="high">High</option>
                          <option value="medium">Medium</option>
                          <option value="low">Low</option>
                        </select>
                      </RailField>
                    </div>

                    <RailField label="Pillar">
                      <select
                        value={form.pillar || PILLARS[0]}
                        onChange={(e) => setForm((prev) => ({ ...prev, pillar: e.target.value }))}
                        className={RAIL_INPUT_CLS}
                      >
                        {PILLARS.map((p) => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </RailField>

                    <RailField label="CTA Type">
                      <select
                        value={form.cta_type || CTA_TYPES[0]}
                        onChange={(e) => setForm((prev) => ({ ...prev, cta_type: e.target.value }))}
                        className={RAIL_INPUT_CLS}
                      >
                        {CTA_TYPES.map((c) => (
                          <option key={c} value={c}>{c}</option>
                        ))}
                      </select>
                    </RailField>

                    <RailField label="Characters Used">
                      <div className="flex flex-wrap gap-1.5">
                        {CHARACTERS.map((char) => {
                          const active = (form.characters_used || []).includes(char)
                          return (
                            <button
                              key={char}
                              type="button"
                              onClick={() => toggleCharacter(char)}
                              className={`rounded-md border px-2 py-1 text-[11.5px] font-medium transition ${
                                active
                                  ? 'border-teal-600/60 bg-teal-50 text-teal-800'
                                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
                              }`}
                            >
                              {char}
                            </button>
                          )
                        })}
                      </div>
                    </RailField>
                  </div>

                  <div className="space-y-4 border-t border-stone-200/80 pt-5">
                    <RailField label="Scheduled Date">
                      <input
                        type="date"
                        value={form.scheduled_date || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, scheduled_date: e.target.value }))}
                        className={RAIL_INPUT_CLS}
                      />
                    </RailField>
                    <RailField label="Published Date">
                      <input
                        type="date"
                        value={form.published_date || ''}
                        onChange={(e) => setForm((prev) => ({ ...prev, published_date: e.target.value }))}
                        className={RAIL_INPUT_CLS}
                      />
                    </RailField>
                    <RailField label="Video URL">
                      <div className="flex gap-1.5">
                        <input
                          value={form.video_url || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, video_url: e.target.value }))}
                          placeholder="https://instagram.com/reel/…"
                          className={RAIL_INPUT_CLS}
                        />
                        {form.video_url && (
                          <a
                            href={safeExternalUrl(form.video_url)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open video URL"
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white px-2 text-stone-500 hover:text-teal-700"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </RailField>
                    <RailField label="Asset / Flow URL">
                      <div className="flex gap-1.5">
                        <input
                          value={form.asset_url || ''}
                          onChange={(e) => setForm((prev) => ({ ...prev, asset_url: e.target.value }))}
                          placeholder="https://flow.google.com/…"
                          className={RAIL_INPUT_CLS}
                        />
                        {form.asset_url && (
                          <a
                            href={safeExternalUrl(form.asset_url)}
                            target="_blank"
                            rel="noreferrer"
                            aria-label="Open asset URL"
                            className="inline-flex shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white px-2 text-stone-500 hover:text-teal-700"
                          >
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </RailField>
                  </div>

                  {/* Compact Bottom Actions */}
                  <div className="space-y-1.5 border-t border-stone-200/80 pt-5">
                    {item.stream === 'organic' && (
                      <button
                        type="button"
                        onClick={() => void onPromoteToAd(item)}
                        className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium text-amber-800 transition hover:bg-amber-50"
                      >
                        <Rocket className="h-3.5 w-3.5" />
                        Promote to Paid Ad
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={handleCopyShareLink}
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium text-stone-600 transition hover:bg-stone-100 hover:text-stone-900"
                    >
                      {copiedLink ? (
                        <>
                          <Check className="h-3.5 w-3.5 text-emerald-600" />
                          Link copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          Copy share link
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
                      className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[12.5px] font-medium text-rose-600 transition hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete {item.stream === 'organic' ? 'episode' : 'ad'}
                    </button>
                  </div>
                </aside>
              </div>
            )}

            {/* TAB 2: PERFORMANCE */}
            {tab === 'performance' && (
              <div className="space-y-8">
                {/* Summary Strip */}
                <div className="grid grid-cols-3 gap-4">
                  <div className="rounded-xl border border-stone-200/80 bg-[#F8F8F6] px-5 py-4">
                    <p className="text-[12px] font-medium text-stone-500">Engagement Rate</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                      {engRate}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200/80 bg-[#F8F8F6] px-5 py-4">
                    <p className="text-[12px] font-medium text-stone-500">Save Rate</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-stone-900 tabular-nums">
                      {saveRate}%
                    </p>
                  </div>
                  <div className="rounded-xl border border-stone-200/80 bg-[#F8F8F6] px-5 py-4">
                    <p className="text-[12px] font-medium text-stone-500">Cost per Lead</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight text-teal-800 tabular-nums">
                      {cpl !== null ? formatINR(cpl) : '—'}
                    </p>
                  </div>
                </div>

                {/* Metric Input Cards */}
                <section>
                  <h3 className="mb-3 text-[13px] font-semibold text-stone-700">Metrics</h3>
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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
                      <div
                        key={m.key}
                        className="rounded-xl border border-stone-200/80 bg-white px-3.5 py-3 transition focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10"
                      >
                        <label className="block text-[11.5px] font-medium text-stone-500">
                          {m.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={m.key === 'retention_pct' || m.key === 'avg_watch_sec' ? '0.1' : '1'}
                          value={((form as Record<string, unknown>)[m.key] as number) ?? 0}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, [m.key]: Number(e.target.value) }))
                          }
                          className="mt-1 w-full bg-transparent text-[16px] font-semibold text-stone-900 tabular-nums outline-none"
                        />
                      </div>
                    ))}
                  </div>
                </section>

                {/* Growth Curve Snapshots */}
                <section className="rounded-xl border border-stone-200/80 bg-[#F8F8F6]/70 p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h3 className="text-[13.5px] font-semibold text-stone-900">Snapshot Growth</h3>
                      <p className="text-[12px] text-stone-500">
                        Log check-ins (Day 1, Day 3, Day 7) to track momentum over time.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        value={snapLabel}
                        onChange={(e) => setSnapLabel(e.target.value)}
                        placeholder="Day 7 check"
                        className="w-32 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-[12.5px] outline-none focus:border-teal-600"
                      />
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleLogSnapshot()}
                        className="rounded-lg bg-stone-900 px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-stone-800 disabled:opacity-60"
                      >
                        + Log Snapshot
                      </button>
                    </div>
                  </div>
                  {chartData.length > 0 ? (
                    <div className="mt-5 h-52 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={chartData}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                          <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} />
                          <YAxis tick={{ fontSize: 11, fill: '#78716C' }} axisLine={false} tickLine={false} width={44} />
                          <Tooltip
                            formatter={(v: unknown) => formatNumber(Number(v))}
                            contentStyle={{ borderRadius: 10, borderColor: '#E7E5E4', fontSize: 12 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="views"
                            stroke="#0F766E"
                            strokeWidth={2.25}
                            dot={{ r: 3.5, fill: '#0F766E' }}
                            activeDot={{ r: 5 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  ) : (
                    <p className="mt-5 py-6 text-center text-[12.5px] text-stone-400">
                      No snapshots logged yet. Save your first check-in to start the chart.
                    </p>
                  )}
                </section>

                {/* Post-Mortem */}
                <section className="space-y-4 border-t border-stone-200/80 pt-7">
                  <h3 className="text-[14px] font-semibold text-stone-900">Post-Mortem</h3>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-emerald-200/70 bg-emerald-50/35 p-4">
                      <label className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-emerald-800">
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        What Worked
                      </label>
                      <AutoTextarea
                        value={form.went_well || ''}
                        onChange={(val) => setForm((prev) => ({ ...prev, went_well: val }))}
                        placeholder="Winning hook, pacing, doctor comments, shares…"
                        minRows={4}
                        className="text-[13.5px] leading-relaxed text-stone-800 placeholder:text-stone-400"
                      />
                    </div>
                    <div className="rounded-xl border border-rose-200/70 bg-rose-50/35 p-4">
                      <label className="mb-2 flex items-center gap-1.5 text-[12.5px] font-semibold text-rose-800">
                        <AlertTriangle className="h-3.5 w-3.5" />
                        What Didn&apos;t
                      </label>
                      <AutoTextarea
                        value={form.went_wrong || ''}
                        onChange={(val) => setForm((prev) => ({ ...prev, went_wrong: val }))}
                        placeholder="Drop-off timing, weak CTA, pacing, audio…"
                        minRows={4}
                        className="text-[13.5px] leading-relaxed text-stone-800 placeholder:text-stone-400"
                      />
                    </div>
                  </div>
                  <div className="rounded-xl border border-stone-200/80 bg-white px-4 py-3 focus-within:border-teal-600 focus-within:ring-2 focus-within:ring-teal-600/10">
                    <label className="mb-1 block text-[12px] font-semibold text-stone-700">
                      Next Action
                    </label>
                    <input
                      value={form.next_action || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, next_action: e.target.value }))}
                      placeholder="e.g. Remix the opening 2s as AD02-V1 or shoot a dental sequel"
                      className="w-full bg-transparent text-[13.5px] text-stone-800 outline-none placeholder:text-stone-400"
                    />
                  </div>
                </section>
              </div>
            )}

            {/* TAB 3: NOTES & HISTORY */}
            {tab === 'notes_history' && (
              <div className="grid grid-cols-1 gap-10 lg:grid-cols-2">
                {/* Left Column: Founder Feedback / Notes Thread */}
                <section className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-stone-900">
                      <MessageSquare className="h-4 w-4 text-stone-400" />
                      Feedback &amp; Approval
                    </h3>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleQuickApproval(true)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11.5px] font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
                      >
                        <ThumbsUp className="h-3 w-3" />
                        Approve
                      </button>
                      <button
                        type="button"
                        disabled={busySub}
                        onClick={() => void handleQuickApproval(false)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11.5px] font-medium text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Needs Changes
                      </button>
                    </div>
                  </div>

                  <form
                    onSubmit={(e) => void handleAddNote(e)}
                    className="space-y-3 rounded-xl border border-stone-200/80 bg-[#F8F8F6]/60 p-4"
                  >
                    <div className="flex flex-wrap gap-1.5">
                      {(['note', 'idea', 'feedback', 'change_request'] as NoteType[]).map((t) => (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setNewNoteType(t)}
                          className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium capitalize transition ${
                            newNoteType === t
                              ? 'border-teal-600 bg-teal-50 text-teal-800'
                              : 'border-stone-200 bg-white text-stone-500 hover:text-stone-800'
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
                      placeholder="Write a hook suggestion, feedback, or note…"
                      className="w-full rounded-lg border border-stone-200 bg-white px-3 py-2 text-[13.5px] text-stone-800 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/10"
                    />
                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={busySub || !newNoteBody.trim()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-1.5 text-[12px] font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                      >
                        <Send className="h-3.5 w-3.5" />
                        Post Note
                      </button>
                    </div>
                  </form>

                  <div className="divide-y divide-stone-200/70">
                    {notes.map((n) => {
                      const author = profiles.find((p) => p.id === n.author_id)
                      return (
                        <article key={n.id} className="py-4 first:pt-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <Avatar profile={author} size="sm" />
                              <div>
                                <p className="text-[12.5px] font-semibold text-stone-900">
                                  {author?.full_name || 'Team Member'}{' '}
                                  <span className="font-normal text-stone-400">
                                    {formatRole(author?.role)}
                                  </span>
                                </p>
                                <p className="text-[11px] text-stone-400">
                                  {formatRelativeTime(n.created_at)}
                                </p>
                              </div>
                            </div>
                            <NoteTypeBadge type={n.note_type} />
                          </div>
                          <p className="mt-2.5 pl-9 whitespace-pre-wrap text-[13.5px] leading-relaxed text-stone-700">
                            {n.body}
                          </p>
                        </article>
                      )
                    })}
                    {notes.length === 0 && (
                      <p className="py-10 text-center text-[13px] text-stone-400">
                        No notes yet. Post feedback or share the link for founder review.
                      </p>
                    )}
                  </div>
                </section>

                {/* Right Column: Filterable Revision History */}
                <section className="space-y-5 lg:border-l lg:border-stone-200/80 lg:pl-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="flex items-center gap-1.5 text-[14px] font-semibold text-stone-900">
                      <History className="h-4 w-4 text-stone-400" />
                      Revision History
                    </h3>
                    <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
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
                              ? 'bg-white text-stone-900 shadow-xs'
                              : 'text-stone-500 hover:text-stone-800'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="divide-y divide-stone-200/70">
                    {filteredRevisions.map((rev) => {
                      const editor = profiles.find((p) => p.id === rev.edited_by)
                      return (
                        <div key={rev.id} className="py-4 first:pt-1">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2.5">
                              <span className="rounded-md bg-stone-100 px-2 py-0.5 font-mono text-[11.5px] font-semibold text-stone-700">
                                v{rev.version_num}
                              </span>
                              <div>
                                <p className="text-[12.5px] font-semibold text-stone-900">
                                  {rev.change_summary || 'Script updated'}
                                </p>
                                <p className="text-[11px] text-stone-400">
                                  {editor?.full_name || 'Team'} · {formatDate(rev.created_at)}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRestoreRevision(rev)}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-[11.5px] font-medium text-stone-700 transition hover:bg-stone-50"
                            >
                              <RotateCcw className="h-3 w-3" />
                              Restore
                            </button>
                          </div>
                          {rev.hook && (
                            <p className="mt-2.5 rounded-lg bg-teal-50/50 px-3 py-2 text-[12.5px] leading-relaxed text-stone-700">
                              <span className="font-semibold text-teal-800">Hook:</span> {rev.hook}
                            </p>
                          )}
                          {rev.script_body && (
                            <pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg bg-stone-50 px-3 py-2 font-sans text-[12.5px] leading-relaxed text-stone-600">
                              {rev.script_body}
                            </pre>
                          )}
                        </div>
                      )
                    })}
                    {filteredRevisions.length === 0 && (
                      <p className="py-10 text-center text-[13px] text-stone-400">
                        {revisions.length === 0
                          ? 'No revisions yet. Save an edit to create the first snapshot.'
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
