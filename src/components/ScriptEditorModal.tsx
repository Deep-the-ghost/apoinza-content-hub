import { type FormEvent, useCallback, useEffect, useMemo, useState } from 'react'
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
  BarChart3,
  Check,
  CheckCircle2,
  ChevronDown,
  Copy,
  ExternalLink,
  FileText,
  History,
  MessageSquare,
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
  getCPL,
  getEngagementRate,
  getSaveRate,
  safeExternalUrl,
} from '../lib/format'
import { Avatar, CodeBadge, NoteTypeBadge, StatusBadge } from './Badge'

type Tab = 'script' | 'notes' | 'analytics' | 'history'

const EDITABLE_KEYS: (keyof ContentItem)[] = [
  'title',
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
  const [form, setForm] = useState<Partial<ContentItem>>({})
  const [saving, setSaving] = useState(false)
  const [savedToast, setSavedToast] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [showDetails, setShowDetails] = useState(false)
  const [showPaidMetrics, setShowPaidMetrics] = useState(false)

  // Notes, revisions, metric snapshots
  const [notes, setNotes] = useState<ContentNote[]>([])
  const [revisions, setRevisions] = useState<ContentRevision[]>([])
  const [snapshots, setSnapshots] = useState<MetricSnapshot[]>([])
  const [newNoteBody, setNewNoteBody] = useState('')
  const [newNoteType, setNewNoteType] = useState<NoteType>('note')
  const [snapLabel, setSnapLabel] = useState('Day 7 check')
  const [busySub, setBusySub] = useState(false)

  const isDirty = useMemo(() => checkFormDirty(form, item), [form, item])

  useEffect(() => {
    if (!item) return
    setForm({ ...item })
    setTab('script')
    setShowDetails(false)
    setShowPaidMetrics(item.stream === 'inorganic')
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

  async function handleSave() {
    if (!item) return
    setSaving(true)
    try {
      await onSaveItem(item.id, {
        title: form.title,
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
      // Save latest numbers to content_items first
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) attemptClose()
      }}
    >
      <div className="flex h-full w-full max-w-4xl flex-col bg-white shadow-2xl">
        {/* Top Sticky Header */}
        <div className="border-b border-slate-200 px-5 py-4 sm:px-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <CodeBadge code={item.code} stream={item.stream} />
                <StatusBadge status={(form.status as ContentStatus) || item.status} />
                {parentSeries && (
                  <span className="text-xs font-medium text-slate-500">
                    {parentSeries.title}
                  </span>
                )}
              </div>
              <input
                value={form.title || ''}
                onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))}
                className="w-full bg-transparent text-lg font-bold tracking-tight text-slate-900 outline-none focus:rounded-md focus:bg-slate-50 focus:px-1 sm:text-xl"
              />
              <p className="text-[11px] text-slate-400">
                Created by {creator?.full_name || 'Team'} · Last edited by{' '}
                {updater?.full_name || 'Team'} {formatRelativeTime(item.updated_at)}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleCopyShareLink}
                title="Copy direct share link for WhatsApp group"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Share link
                  </>
                )}
              </button>

              {isDirty && (
                <span className="hidden rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-800 sm:inline-flex">
                  Unsaved
                </span>
              )}

              <button
                onClick={handleSave}
                disabled={saving}
                title="Save changes (Ctrl/Cmd + S)"
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60 sm:px-4"
              >
                {savedToast ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Saved
                  </>
                ) : (
                  <>
                    <Save className="h-3.5 w-3.5" />
                    {saving ? 'Saving...' : 'Save'}
                  </>
                )}
              </button>

              <button
                onClick={attemptClose}
                className="rounded-xl p-2 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                aria-label="Close editor"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sub-navigation Tabs */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-1 overflow-x-auto">
              {[
                { id: 'script' as Tab, label: 'Script Studio', icon: FileText },
                {
                  id: 'notes' as Tab,
                  label: `Founder Notes (${notes.length})`,
                  icon: MessageSquare,
                },
                { id: 'analytics' as Tab, label: 'Analytics & Post-Mortem', icon: BarChart3 },
                {
                  id: 'history' as Tab,
                  label: `History (${revisions.length})`,
                  icon: History,
                },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setTab(t.id)}
                  className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    tab === t.id
                      ? 'bg-teal-50 text-teal-800'
                      : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800'
                  }`}
                >
                  <t.icon className="h-3.5 w-3.5" />
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {((form.status || item.status) === 'idea' ||
                (form.status || item.status) === 'scripting') && (
                <button
                  disabled={busySub}
                  onClick={handleSendForReview}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1.5 text-[11px] font-semibold text-teal-800 transition hover:bg-teal-100 disabled:opacity-60"
                >
                  <Send className="h-3 w-3" />
                  Send for Review
                </button>
              )}
              {(form.status || item.status) === 'review' && (
                <>
                  <button
                    disabled={busySub}
                    onClick={() => handleQuickApproval(true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <ThumbsUp className="h-3 w-3" />
                    Approve
                  </button>
                  <button
                    disabled={busySub}
                    onClick={() => handleQuickApproval(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100 disabled:opacity-60"
                  >
                    <AlertTriangle className="h-3 w-3" />
                    Needs Changes
                  </button>
                </>
              )}
              {item.stream === 'organic' && (
                <button
                  onClick={() => onPromoteToAd(item)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-800 transition hover:bg-amber-100"
                >
                  <Rocket className="h-3 w-3" />
                  Promote to Paid Ad
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-6">
          {/* TAB 1: SCRIPT STUDIO */}
          {tab === 'script' && (
            <div className="space-y-5">
              {/* Status row */}
              <div className="flex flex-wrap items-center gap-3">
                <div className="w-full sm:w-52">
                  <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                    Status
                  </label>
                  <select
                    value={form.status || 'idea'}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, status: e.target.value as ContentStatus }))
                    }
                    className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-800 outline-none focus:border-teal-600"
                  >
                    {STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
                <p className="self-end pb-2 text-[11px] text-slate-400">
                  {form.platform || 'Instagram Reels'} · {form.format || 'AI Video'}
                  {form.duration_sec ? ` · ${form.duration_sec}s` : ''}
                  {form.target_specialty ? ` · ${form.target_specialty}` : ''}
                </p>
              </div>

              {/* Hook */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Opening Hook (First 3 Seconds)
                </label>
                <textarea
                  rows={2}
                  value={form.hook || ''}
                  onChange={(e) => setForm((prev) => ({ ...prev, hook: e.target.value }))}
                  placeholder="Write the scroll-stopping opening line..."
                  className="w-full rounded-xl border border-slate-200 bg-amber-50/30 px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              {/* Script Body */}
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                  Full Script
                </label>
                <textarea
                  rows={9}
                  value={form.script_body || ''}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, script_body: e.target.value }))
                  }
                  placeholder="[0-3s HOOK] ...&#10;[3-15s PROBLEM / COMEDY] ...&#10;[15-24s APOINZA SOLUTION] ...&#10;[24-30s CTA] ..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-3 text-sm leading-relaxed text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              {/* Visual Cues & Caption */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Visual / Editing Cues
                  </label>
                  <textarea
                    rows={4}
                    value={form.visual_cues || ''}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, visual_cues: e.target.value }))
                    }
                    placeholder="Camera angles, Flow character shots, captions, B-roll..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Caption & Hashtags
                  </label>
                  <textarea
                    rows={4}
                    value={form.caption || ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, caption: e.target.value }))}
                    placeholder="Post caption, hashtags, and call-to-action..."
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              {/* Collapsible Production Details */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60">
                <button
                  type="button"
                  onClick={() => setShowDetails((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-3 text-left text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  <span>Production details (platform, pillar, specialty, cast, links)</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${showDetails ? 'rotate-180' : ''}`}
                  />
                </button>
                {showDetails && (
                  <div className="space-y-4 border-t border-slate-200 bg-white p-4 rounded-b-2xl">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Platform
                        </label>
                        <select
                          value={form.platform || 'Instagram Reels'}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, platform: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        >
                          {PLATFORMS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Format
                        </label>
                        <select
                          value={form.format || 'AI Video'}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, format: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        >
                          {FORMATS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Duration (sec)
                        </label>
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
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Content Pillar
                        </label>
                        <select
                          value={form.pillar || PILLARS[0]}
                          onChange={(e) => setForm((prev) => ({ ...prev, pillar: e.target.value }))}
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        >
                          {PILLARS.map((p) => (
                            <option key={p} value={p}>
                              {p}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Target Specialty
                        </label>
                        <select
                          value={form.target_specialty || 'All Clinics'}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, target_specialty: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        >
                          {SPECIALTIES.map((sp) => (
                            <option key={sp} value={sp}>
                              {sp}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          CTA Type
                        </label>
                        <select
                          value={form.cta_type || CTA_TYPES[0]}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, cta_type: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 outline-none focus:border-teal-600"
                        >
                          {CTA_TYPES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="mb-1.5 block text-[11px] font-semibold text-slate-500">
                        Apoinza AI Flow Characters Used
                      </label>
                      <div className="flex flex-wrap gap-2">
                        {CHARACTERS.map((char) => {
                          const active = (form.characters_used || []).includes(char)
                          return (
                            <button
                              key={char}
                              type="button"
                              onClick={() => toggleCharacter(char)}
                              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                                active
                                  ? 'border-teal-600 bg-teal-50 text-teal-800'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {char}
                            </button>
                          )
                        })}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Production Asset / Google Flow Link
                        </label>
                        <input
                          value={form.asset_url || ''}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, asset_url: e.target.value }))
                          }
                          placeholder="https://flow.google.com/project/..."
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-[11px] font-semibold text-slate-500">
                          Target Publish Date
                        </label>
                        <input
                          type="date"
                          value={form.scheduled_date || ''}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, scheduled_date: e.target.value }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Delete */}
              <div className="flex justify-end border-t border-slate-100 pt-4">
                <button
                  onClick={async () => {
                    if (window.confirm(`Delete ${item.code} "${item.title}"?`)) {
                      await onDeleteItem(item)
                      onClose()
                    }
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete this {item.stream === 'organic' ? 'episode' : 'ad'}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: FOUNDER NOTES & IDEAS */}
          {tab === 'notes' && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div>
                  <p className="text-xs font-semibold text-slate-900">
                    Founder Review Actions
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Leave notes safely without overwriting the script. Every note is signed and
                    timestamped.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={busySub}
                    onClick={() => handleQuickApproval(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
                  >
                    <ThumbsUp className="h-3.5 w-3.5" />
                    Approve Script
                  </button>
                  <button
                    disabled={busySub}
                    onClick={() => handleQuickApproval(false)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
                  >
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Needs Changes
                  </button>
                </div>
              </div>

              <form onSubmit={handleAddNote} className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap gap-1.5">
                  {(['note', 'idea', 'feedback', 'change_request'] as NoteType[]).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setNewNoteType(t)}
                      className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold capitalize transition ${
                        newNoteType === t
                          ? 'border-teal-600 bg-teal-50 text-teal-800'
                          : 'border-slate-200 bg-white text-slate-500 hover:bg-slate-50'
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
                  placeholder="Write an idea, hook suggestion, or feedback for this script..."
                  className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={busySub || !newNoteBody.trim()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Post Note
                  </button>
                </div>
              </form>

              <div className="space-y-3">
                {notes.map((n) => {
                  const author = profiles.find((p) => p.id === n.author_id)
                  return (
                    <div
                      key={n.id}
                      className="rounded-2xl border border-slate-200 bg-white p-4"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <Avatar profile={author} size="sm" />
                          <div>
                            <p className="text-xs font-semibold text-slate-900">
                              {author?.full_name || 'Team Member'}{' '}
                              <span className="font-normal text-slate-400">
                                ({author?.role || 'team'})
                              </span>
                            </p>
                            <p className="text-[11px] text-slate-400">
                              {formatDate(n.created_at)} · {formatRelativeTime(n.created_at)}
                            </p>
                          </div>
                        </div>
                        <NoteTypeBadge type={n.note_type} />
                      </div>
                      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                        {n.body}
                      </p>
                    </div>
                  )
                })}
                {notes.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">
                    No notes yet. Share this link with the founder so they can drop ideas here.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* TAB 3: ANALYTICS & POST-MORTEM */}
          {tab === 'analytics' && (
            <div className="space-y-6">
              {/* Published URL & Date */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Published Video Link (Instagram / YouTube / Meta Ad)
                  </label>
                  <div className="flex gap-2">
                    <input
                      value={form.video_url || ''}
                      onChange={(e) => setForm((prev) => ({ ...prev, video_url: e.target.value }))}
                      placeholder="https://www.instagram.com/reel/..."
                      className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                    />
                    {form.video_url && (
                      <a
                        href={safeExternalUrl(form.video_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Open
                      </a>
                    )}
                  </div>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Published Date
                  </label>
                  <input
                    type="date"
                    value={form.published_date || ''}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, published_date: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-teal-600"
                  />
                </div>
              </div>

              {/* Calculated summary strip */}
              <div className="grid grid-cols-3 gap-3 rounded-2xl border border-teal-100 bg-teal-50/50 p-4">
                <div>
                  <p className="text-[11px] font-medium text-teal-800">Engagement Rate</p>
                  <p className="text-xl font-bold text-teal-950 tabular-nums">{engRate}%</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-teal-800">Save Rate</p>
                  <p className="text-xl font-bold text-teal-950 tabular-nums">{saveRate}%</p>
                </div>
                <div>
                  <p className="text-[11px] font-medium text-teal-800">Cost / Lead (CPL)</p>
                  <p className="text-xl font-bold text-teal-950 tabular-nums">
                    {cpl !== null ? formatINR(cpl) : '—'}
                  </p>
                </div>
              </div>

              {/* Metric Inputs */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[
                  { key: 'views', label: 'Views' },
                  { key: 'likes', label: 'Likes' },
                  { key: 'comments_count', label: 'Comments' },
                  { key: 'shares', label: 'Shares' },
                  { key: 'saves', label: 'Saves' },
                  { key: 'leads', label: 'Leads / Inquiries' },
                  { key: 'retention_pct', label: 'Retention %' },
                  { key: 'avg_watch_sec', label: 'Avg Watch (s)' },
                ].map((m) => (
                  <div key={m.key}>
                    <label className="mb-1 block text-[11px] font-medium text-slate-500">
                      {m.label}
                    </label>
                    <input
                      type="number"
                      min={0}
                      step={m.key === 'retention_pct' || m.key === 'avg_watch_sec' ? '0.1' : '1'}
                      value={(form as Record<string, unknown>)[m.key] as number ?? 0}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, [m.key]: Number(e.target.value) }))
                      }
                      className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums outline-none focus:border-teal-600"
                    />
                  </div>
                ))}
              </div>

              {/* Paid & Funnel Metrics (collapsible for organic reels) */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50/60">
                <button
                  type="button"
                  onClick={() => setShowPaidMetrics((v) => !v)}
                  className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-slate-700 hover:text-slate-900"
                >
                  <span>Paid &amp; funnel metrics (clicks, demos, won, ad spend)</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${showPaidMetrics ? 'rotate-180' : ''}`}
                  />
                </button>
                {showPaidMetrics && (
                  <div className="grid grid-cols-2 gap-3 rounded-b-2xl border-t border-slate-200 bg-white p-4 sm:grid-cols-4">
                    {[
                      { key: 'clicks', label: 'Link Clicks' },
                      { key: 'demos_booked', label: 'Demos Booked' },
                      { key: 'customers_won', label: 'Customers Won' },
                      { key: 'ad_spend_inr', label: 'Ad Spend (₹)' },
                    ].map((m) => (
                      <div key={m.key}>
                        <label className="mb-1 block text-[11px] font-medium text-slate-500">
                          {m.label}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step="1"
                          value={(form as Record<string, unknown>)[m.key] as number ?? 0}
                          onChange={(e) =>
                            setForm((prev) => ({ ...prev, [m.key]: Number(e.target.value) }))
                          }
                          className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-900 tabular-nums outline-none focus:border-teal-600"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Log Snapshot */}
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Growth Curve Check-ins
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Log snapshots (Day 1, Day 3, Day 7) so you never lose past view numbers.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      value={snapLabel}
                      onChange={(e) => setSnapLabel(e.target.value)}
                      placeholder="e.g. Day 7"
                      className="w-28 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-600"
                    />
                    <button
                      disabled={busySub}
                      onClick={handleLogSnapshot}
                      className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                    >
                      Save Snapshot
                    </button>
                  </div>
                </div>
                {chartData.length > 0 && (
                  <div className="mt-4 h-44 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                        <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#64748B' }} width={40} />
                        <Tooltip formatter={(v: unknown) => formatNumber(Number(v))} />
                        <Line
                          type="monotone"
                          dataKey="views"
                          stroke="#0F766E"
                          strokeWidth={2.5}
                          dot={{ r: 3.5 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              {/* Post-Mortem */}
              <div className="space-y-4 border-t border-slate-100 pt-5">
                <h4 className="text-sm font-bold text-slate-900">
                  Post-Mortem Review (What We Learned)
                </h4>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-emerald-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      What Did Really Well
                    </label>
                    <textarea
                      rows={4}
                      value={form.went_well || ''}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, went_well: e.target.value }))
                      }
                      placeholder="Winning hook, pacing, character comedy, comments from doctors..."
                      className="w-full rounded-xl border border-emerald-200 bg-emerald-50/30 px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-emerald-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-rose-800">
                      <AlertTriangle className="h-3.5 w-3.5" />
                      What Went Wrong
                    </label>
                    <textarea
                      rows={4}
                      value={form.went_wrong || ''}
                      onChange={(e) =>
                        setForm((prev) => ({ ...prev, went_wrong: e.target.value }))
                      }
                      placeholder="Drop-off at 4s, confusing CTA, slow intro, low audio..."
                      className="w-full rounded-xl border border-rose-200 bg-rose-50/30 px-3.5 py-2.5 text-xs leading-relaxed outline-none focus:border-rose-500 focus:bg-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-800">
                    Next Action / Remix Idea
                  </label>
                  <input
                    value={form.next_action || ''}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, next_action: e.target.value }))
                    }
                    placeholder="e.g. Test faster 2s hook as AD02-V1, or make Part 2 for dental clinics"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs outline-none focus:border-teal-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: VERSION HISTORY */}
          {tab === 'history' && (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Every time you save script edits, a snapshot is saved automatically so nothing is
                ever lost.
              </p>
              {revisions.map((rev) => {
                const editor = profiles.find((p) => p.id === rev.edited_by)
                return (
                  <div
                    key={rev.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                          v{rev.version_num}
                        </span>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            {rev.change_summary || 'Script updated'}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {editor?.full_name || 'Team'} · {formatDate(rev.created_at)} (
                            {formatRelativeTime(rev.created_at)})
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleRestoreRevision(rev)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Restore
                      </button>
                    </div>
                    {rev.hook && (
                      <p className="mt-2.5 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Hook:</span> {rev.hook}
                      </p>
                    )}
                    {rev.script_body && (
                      <pre className="mt-2 max-h-28 overflow-y-auto whitespace-pre-wrap rounded-lg bg-slate-50 px-3 py-2 font-sans text-xs text-slate-600">
                        {rev.script_body}
                      </pre>
                    )}
                  </div>
                )
              })}
              {revisions.length === 0 && (
                <p className="py-10 text-center text-xs text-slate-400">
                  No revision snapshots yet. Save an edit to create the first snapshot.
                </p>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
