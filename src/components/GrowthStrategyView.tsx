import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowUpRight,
  Compass,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Target,
  Trash2,
  X,
} from 'lucide-react'
import type {
  GrowthStrategy,
  NorthStarSettings,
  Priority,
  StrategyCategory,
  StrategyStatus,
} from '../types/database'
import {
  PRIORITY_META,
  STRATEGY_CATEGORY_META,
  STRATEGY_CATEGORY_ORDER,
  STRATEGY_STATUS_META,
  STRATEGY_STATUS_ORDER,
  formatRelativeTime,
  padSeq,
  safeExternalUrl,
} from '../lib/format'
import { Modal } from './Modal'

type SortMode = 'order' | 'priority' | 'code' | 'updated'

function renderInlineMarkdown(text: string): ReactNode[] {
  const tokens: ReactNode[] = []
  const pattern = /(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s]+)/g
  let lastIndex = 0
  let match: RegExpExecArray | null
  let key = 0

  while ((match = pattern.exec(text)) !== null) {
    if (match.index > lastIndex) {
      tokens.push(text.slice(lastIndex, match.index))
    }
    const raw = match[0]
    if (raw.startsWith('**') && raw.endsWith('**')) {
      tokens.push(
        <strong key={key++} className="font-semibold text-slate-900">
          {raw.slice(2, -2)}
        </strong>,
      )
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] text-slate-800"
        >
          {raw.slice(1, -1)}
        </code>,
      )
    } else if (raw.startsWith('[')) {
      const m = raw.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/)
      if (m) {
        tokens.push(
          <a
            key={key++}
            href={safeExternalUrl(m[2])}
            target="_blank"
            rel="noreferrer"
            className="font-medium text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-900"
          >
            {m[1]}
          </a>,
        )
      } else {
        tokens.push(raw)
      }
    } else if (/^https?:\/\//i.test(raw)) {
      tokens.push(
        <a
          key={key++}
          href={safeExternalUrl(raw)}
          target="_blank"
          rel="noreferrer"
          className="break-all font-medium text-teal-700 underline decoration-teal-300 underline-offset-2 hover:text-teal-900"
        >
          {raw}
        </a>,
      )
    }
    lastIndex = match.index + raw.length
  }

  if (lastIndex < text.length) {
    tokens.push(text.slice(lastIndex))
  }
  return tokens
}

function FormattedBrief({ text }: { text: string }) {
  if (!text.trim()) {
    return <p className="text-xs text-slate-400">No detailed brief written yet.</p>
  }

  const lines = text.replace(/\r\n/g, '\n').split('\n')
  const blocks: ReactNode[] = []
  let listItems: { ordered: boolean; content: string }[] = []
  let blockKey = 0

  function flushList() {
    if (listItems.length === 0) return
    const ordered = listItems[0].ordered
    if (ordered) {
      blocks.push(
        <ol
          key={blockKey++}
          className="my-2 list-decimal space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700"
        >
          {listItems.map((it, idx) => (
            <li key={idx}>{renderInlineMarkdown(it.content)}</li>
          ))}
        </ol>,
      )
    } else {
      blocks.push(
        <ul
          key={blockKey++}
          className="my-2 list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-slate-700"
        >
          {listItems.map((it, idx) => (
            <li key={idx}>{renderInlineMarkdown(it.content)}</li>
          ))}
        </ul>,
      )
    }
    listItems = []
  }

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      flushList()
      continue
    }
    if (/^[-*_]{3,}$/.test(line)) {
      flushList()
      blocks.push(<hr key={blockKey++} className="my-4 border-slate-200" />)
      continue
    }
    const h3Match = line.match(/^###\s+(.+)/)
    if (h3Match) {
      flushList()
      blocks.push(
        <h4 key={blockKey++} className="mt-4 mb-1.5 text-sm font-semibold text-slate-900">
          {renderInlineMarkdown(h3Match[1])}
        </h4>,
      )
      continue
    }
    const hMatch = line.match(/^#{1,2}\s+(.+)/)
    if (hMatch) {
      flushList()
      blocks.push(
        <h3 key={blockKey++} className="mt-5 mb-2 text-base font-bold text-slate-900">
          {renderInlineMarkdown(hMatch[1])}
        </h3>,
      )
      continue
    }
    const ulMatch = line.match(/^[-*•]\s+(.+)/)
    if (ulMatch) {
      if (listItems.length > 0 && listItems[0].ordered) flushList()
      listItems.push({ ordered: false, content: ulMatch[1] })
      continue
    }
    const olMatch = line.match(/^\d+[.)]\s+(.+)/)
    if (olMatch) {
      if (listItems.length > 0 && !listItems[0].ordered) flushList()
      listItems.push({ ordered: true, content: olMatch[1] })
      continue
    }
    flushList()
    blocks.push(
      <p key={blockKey++} className="my-2 text-sm leading-relaxed text-slate-700">
        {renderInlineMarkdown(line)}
      </p>,
    )
  }
  flushList()

  return <div className="max-w-[70ch]">{blocks}</div>
}

function suggestNextCode(strategies: GrowthStrategy[], category: StrategyCategory): string {
  const prefix = STRATEGY_CATEGORY_META[category].prefix
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  let maxNum = 0
  for (const s of strategies) {
    const match = s.code.match(regex)
    if (match) {
      maxNum = Math.max(maxNum, Number(match[1]))
    }
  }
  return `${prefix}-${padSeq(maxNum + 1)}`
}

interface StrategyFormState {
  code: string
  category: StrategyCategory
  title: string
  summary: string
  details: string
  channel: string
  budget_tier: string
  expected_impact: string
  kpi_target: string
  status: StrategyStatus
  priority: Priority
  sort_order: string
  source_url: string
}

function toStrategyForm(
  strategy: GrowthStrategy | null,
  strategies: GrowthStrategy[],
  defaultCategory: StrategyCategory,
): StrategyFormState {
  if (!strategy) {
    return {
      code: suggestNextCode(strategies, defaultCategory),
      category: defaultCategory,
      title: '',
      summary: '',
      details: '',
      channel: '',
      budget_tier: '₹0 (Organic)',
      expected_impact: '',
      kpi_target: '',
      status: 'planned',
      priority: 'medium',
      sort_order: String((strategies.length + 1) * 10),
      source_url: '',
    }
  }
  return {
    code: strategy.code,
    category: strategy.category,
    title: strategy.title,
    summary: strategy.summary || '',
    details: strategy.details || '',
    channel: strategy.channel || '',
    budget_tier: strategy.budget_tier || '₹0 (Organic)',
    expected_impact: strategy.expected_impact || '',
    kpi_target: strategy.kpi_target || '',
    status: strategy.status,
    priority: strategy.priority,
    sort_order: String(strategy.sort_order ?? 0),
    source_url: strategy.source_url || '',
  }
}

export function GrowthStrategyView({
  strategies,
  northStar,
  createOpen,
  onOpenCreate,
  onCloseCreate,
  onCreate,
  onUpdate,
  onDelete,
}: {
  strategies: GrowthStrategy[]
  northStar: NorthStarSettings
  createOpen: boolean
  onOpenCreate: () => void
  onCloseCreate: () => void
  onCreate: (
    payload: Omit<GrowthStrategy, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) => Promise<void>
  onUpdate: (id: string, patch: Partial<GrowthStrategy>, toastMsg?: string) => Promise<void>
  onDelete: (target: GrowthStrategy) => Promise<void>
}) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | StrategyCategory>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | StrategyStatus>('all')
  const [priorityFilter, setPriorityFilter] = useState<'all' | Priority>('all')
  const [sortMode, setSortMode] = useState<SortMode>('order')
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [selected, setSelected] = useState<GrowthStrategy | null>(null)
  const [modalMode, setModalMode] = useState<'read' | 'edit'>('read')

  const countsByCategory = useMemo(() => {
    const map: Record<StrategyCategory, number> = {
      organic: 0,
      inorganic: 0,
      grexa_analysis: 0,
      low_budget: 0,
      influencer: 0,
      funnel_cro: 0,
      retention: 0,
      experiment: 0,
    }
    for (const s of strategies) {
      if (s.category in map) map[s.category] += 1
    }
    return map
  }, [strategies])

  const activeCount = useMemo(
    () => strategies.filter((s) => ['active', 'in_progress', 'testing'].includes(s.status)).length,
    [strategies],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const list = strategies.filter((s) => {
      if (categoryFilter !== 'all' && s.category !== categoryFilter) return false
      if (statusFilter !== 'all' && s.status !== statusFilter) return false
      if (priorityFilter !== 'all' && s.priority !== priorityFilter) return false
      if (!q) return true
      return [
        s.code,
        s.title,
        s.summary,
        s.details,
        s.channel,
        s.budget_tier,
        s.expected_impact,
        s.kpi_target,
      ].some((f) => (f || '').toLowerCase().includes(q))
    })

    return list.sort((a, b) => {
      if (sortMode === 'priority') {
        const p = (PRIORITY_META[a.priority]?.rank ?? 9) - (PRIORITY_META[b.priority]?.rank ?? 9)
        return p !== 0 ? p : (a.sort_order ?? 0) - (b.sort_order ?? 0)
      }
      if (sortMode === 'code') return a.code.localeCompare(b.code)
      if (sortMode === 'updated') return b.updated_at.localeCompare(a.updated_at)
      const ord = (a.sort_order ?? 0) - (b.sort_order ?? 0)
      if (ord !== 0) return ord
      const p = (PRIORITY_META[a.priority]?.rank ?? 9) - (PRIORITY_META[b.priority]?.rank ?? 9)
      return p !== 0 ? p : a.code.localeCompare(b.code)
    })
  }, [strategies, categoryFilter, statusFilter, priorityFilter, sortMode, query])

  const progressPct = Math.min(
    100,
    Math.round((northStar.current_clinics / Math.max(1, northStar.target_clinics)) * 100),
  )

  async function handleStatusChange(strategy: GrowthStrategy, nextStatus: StrategyStatus) {
    setBusyId(strategy.id)
    try {
      await onUpdate(
        strategy.id,
        { status: nextStatus },
        `${strategy.code}: ${STRATEGY_STATUS_META[nextStatus].label}`,
      )
    } finally {
      setBusyId(null)
    }
  }

  const hasFilters =
    query.trim() !== '' ||
    categoryFilter !== 'all' ||
    statusFilter !== 'all' ||
    priorityFilter !== 'all'

  return (
    <div className="space-y-5">
      {/* North Star Banner + Category Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-700">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              North Star Playbook
            </div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 text-balance sm:text-xl">
              {northStar.current_clinics} → {northStar.target_clinics} paying clinics
            </h2>
            <p className="text-xs text-slate-500">
              Focused growth bets to bridge 10–15 → {northStar.target_clinics} clinics without
              wasting budget. {activeCount} active or testing right now.
            </p>
          </div>

          <div className="w-full max-w-xs space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-medium text-slate-500 tabular-nums">
              <span>{progressPct}% to milestone</span>
              <span>
                {strategies.length} {strategies.length === 1 ? 'card' : 'cards'}
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
              <div
                className="h-full rounded-full bg-teal-700 transition-[width] duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
          {STRATEGY_CATEGORY_ORDER.map((cat) => {
            const meta = STRATEGY_CATEGORY_META[cat]
            const active = categoryFilter === cat
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter((prev) => (prev === cat ? 'all' : cat))}
                className={`rounded-xl border px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 ${
                  active
                    ? `${meta.border} ${meta.bg}`
                    : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dot}`} />
                  <span className="truncate">{meta.shortLabel}</span>
                </div>
                <p className="mt-1 text-base font-bold text-slate-900 tabular-nums">
                  {countsByCategory[cat]}
                </p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Category Pills + Filters */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            aria-pressed={categoryFilter === 'all'}
            onClick={() => setCategoryFilter('all')}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 ${
              categoryFilter === 'all'
                ? 'border-teal-700 bg-teal-700 text-white'
                : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            All
            <span
              className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                categoryFilter === 'all' ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
              }`}
            >
              {strategies.length}
            </span>
          </button>
          {STRATEGY_CATEGORY_ORDER.map((cat) => {
            const meta = STRATEGY_CATEGORY_META[cat]
            const active = categoryFilter === cat
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => setCategoryFilter(cat)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 ${
                  active
                    ? 'border-teal-700 bg-teal-700 text-white'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <span>{meta.label}</span>
                <span
                  className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                    active ? 'bg-white/20 text-white' : 'bg-white text-slate-500'
                  }`}
                >
                  {countsByCategory[cat]}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              name="strategy_search"
              aria-label="Search strategies"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search code, title, channel, KPI, or brief…"
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | StrategyStatus)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            >
              <option value="all">All Statuses</option>
              {STRATEGY_STATUS_ORDER.map((st) => (
                <option key={st} value={st}>
                  {STRATEGY_STATUS_META[st].label}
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

            <select
              aria-label="Sort strategies"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as SortMode)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            >
              <option value="order">Sort: Playbook Order</option>
              <option value="priority">Sort: Priority</option>
              <option value="code">Sort: Code</option>
              <option value="updated">Sort: Recently Updated</option>
            </select>

            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setCategoryFilter('all')
                  setStatusFilter('all')
                  setPriorityFilter('all')
                }}
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Strategy Cards Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
          <Compass className="mx-auto h-7 w-7 text-slate-300" aria-hidden="true" />
          <p className="mt-2 text-sm font-semibold text-slate-800">
            {strategies.length === 0
              ? 'No growth strategies logged yet'
              : 'No matching strategy cards found'}
          </p>
          <p className="mx-auto mt-1 max-w-md text-xs text-slate-500">
            {strategies.length === 0
              ? 'Add organic bets, paid experiments, Grexa AI teardowns, low-budget playbooks, and retention moves in one structured board.'
              : 'Try clearing a category pill, status filter, or search term.'}
          </p>
          {strategies.length === 0 ? (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Add Strategy Card
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setQuery('')
                setCategoryFilter('all')
                setStatusFilter('all')
                setPriorityFilter('all')
              }}
              className="mt-4 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Clear Filters
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {filtered.map((s) => {
            const catMeta = STRATEGY_CATEGORY_META[s.category] || STRATEGY_CATEGORY_META.experiment
            const stMeta = STRATEGY_STATUS_META[s.status] || STRATEGY_STATUS_META.planned
            const pMeta = PRIORITY_META[s.priority] || PRIORITY_META.medium
            const isBusy = busyId === s.id
            return (
              <article
                key={s.id}
                className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-teal-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      translate="no"
                      className={`inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tracking-tight whitespace-nowrap ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}
                    >
                      {s.code}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${catMeta.bg} ${catMeta.text} ${catMeta.border}`}
                    >
                      {catMeta.shortLabel}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${pMeta.bg} ${pMeta.text} ${pMeta.border}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${pMeta.dot}`} />
                      {pMeta.label}
                    </span>
                  </div>

                  <select
                    aria-label={`Status for ${s.code}`}
                    value={s.status}
                    disabled={isBusy}
                    onChange={(e) =>
                      void handleStatusChange(s, e.target.value as StrategyStatus)
                    }
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-60 ${stMeta.bg} ${stMeta.text} ${stMeta.border}`}
                  >
                    {STRATEGY_STATUS_ORDER.map((st) => (
                      <option key={st} value={st} className="bg-white text-slate-800">
                        {STRATEGY_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelected(s)
                    setModalMode('read')
                  }}
                  className="mt-3 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 rounded-lg"
                >
                  <h3 className="text-base font-semibold leading-snug text-slate-900 hover:text-teal-800">
                    {s.title}
                  </h3>
                  {s.summary && (
                    <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {s.summary}
                    </p>
                  )}
                </button>

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-[11px]">
                  {s.budget_tier && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-medium text-slate-700">
                      {s.budget_tier}
                    </span>
                  )}
                  {s.channel && (
                    <span className="rounded-md bg-slate-50 px-2 py-0.5 text-slate-600 border border-slate-200/70">
                      {s.channel}
                    </span>
                  )}
                </div>

                {(s.expected_impact || s.kpi_target) && (
                  <div className="mt-3 grid grid-cols-1 gap-2 rounded-xl border border-slate-100 bg-slate-50/70 p-3 text-xs sm:grid-cols-2">
                    {s.expected_impact && (
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-slate-500">Expected Impact</p>
                        <p className="mt-0.5 text-slate-800 line-clamp-2">{s.expected_impact}</p>
                      </div>
                    )}
                    {s.kpi_target && (
                      <div className="min-w-0">
                        <p className="text-[10px] font-semibold text-slate-500">KPI Target</p>
                        <p className="mt-0.5 font-medium text-teal-800 line-clamp-2">{s.kpi_target}</p>
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-auto flex items-center justify-between gap-2 pt-4 text-xs">
                  <div className="flex items-center gap-3 text-[11px] text-slate-400">
                    <span>Updated {formatRelativeTime(s.updated_at)}</span>
                    {s.source_url && (
                      <a
                        href={safeExternalUrl(s.source_url)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-medium text-sky-700 hover:underline"
                      >
                        Source
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(s)
                        setModalMode('edit')
                      }}
                      aria-label={`Edit ${s.code}`}
                      className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelected(s)
                        setModalMode('read')
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                    >
                      Read Brief
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Strategy Reader / Editor Modal */}
      {(createOpen || selected !== null) && (
        <StrategyModal
          key={selected?.id || 'new-strategy'}
          open
          strategy={selected}
          initialMode={createOpen ? 'edit' : modalMode}
          defaultCategory={categoryFilter === 'all' ? 'organic' : categoryFilter}
          strategies={strategies}
          onClose={() => {
            setSelected(null)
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

function StrategyModal({
  open,
  strategy,
  initialMode,
  defaultCategory,
  strategies,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: {
  open: boolean
  strategy: GrowthStrategy | null
  initialMode: 'read' | 'edit'
  defaultCategory: StrategyCategory
  strategies: GrowthStrategy[]
  onClose: () => void
  onCreate: (
    payload: Omit<GrowthStrategy, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) => Promise<void>
  onUpdate: (id: string, patch: Partial<GrowthStrategy>, toastMsg?: string) => Promise<void>
  onDelete: (target: GrowthStrategy) => Promise<void>
}) {
  const isEditExisting = strategy !== null
  const [mode, setMode] = useState<'read' | 'edit'>(strategy ? initialMode : 'edit')
  const [baseline] = useState<StrategyFormState>(() =>
    toStrategyForm(strategy, strategies, defaultCategory),
  )
  const [form, setForm] = useState<StrategyFormState>(baseline)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const isDirty = useMemo(
    () => mode === 'edit' && JSON.stringify(form) !== JSON.stringify(baseline),
    [mode, form, baseline],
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
    if (isDirty && !window.confirm('Discard unsaved strategy changes?')) return
    onClose()
  }

  function update<K extends keyof StrategyFormState>(key: K, value: StrategyFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const cleanCode = form.code.trim().toUpperCase()
    if (!cleanCode) {
      setError('Enter a unique code (e.g. ORG-01 or GRX-01).')
      return
    }
    if (!form.title.trim()) {
      setError('Enter a strategy title.')
      return
    }
    const duplicate = strategies.find(
      (s) => s.code.toUpperCase() === cleanCode && s.id !== strategy?.id,
    )
    if (duplicate) {
      setError(`Code "${cleanCode}" is already used by "${duplicate.title}". Pick another code.`)
      return
    }

    const payload = {
      code: cleanCode,
      category: form.category,
      title: form.title.trim(),
      summary: form.summary.trim(),
      details: form.details.trim(),
      channel: form.channel.trim(),
      budget_tier: form.budget_tier.trim() || '₹0 (Organic)',
      expected_impact: form.expected_impact.trim(),
      kpi_target: form.kpi_target.trim(),
      status: form.status,
      priority: form.priority,
      sort_order: Number.isFinite(Number(form.sort_order)) ? Math.round(Number(form.sort_order)) : 0,
      source_url: form.source_url.trim() ? safeExternalUrl(form.source_url) : '',
      owner_id: strategy?.owner_id ?? null,
    }

    setSaving(true)
    setError(null)
    try {
      if (isEditExisting && strategy) {
        await onUpdate(strategy.id, payload, `Saved ${payload.code}`)
      } else {
        await onCreate(payload)
      }
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not save strategy. Try again.')
    } finally {
      setSaving(false)
    }
  }

  async function handleConfirmDelete() {
    if (!strategy) return
    setDeleting(true)
    try {
      await onDelete(strategy)
      onClose()
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not delete strategy.')
      setDeleting(false)
    }
  }

  const catMeta = STRATEGY_CATEGORY_META[strategy?.category || form.category]
  const stMeta = STRATEGY_STATUS_META[strategy?.status || form.status]
  const pMeta = PRIORITY_META[strategy?.priority || form.priority]

  return (
    <Modal
      open={open}
      onClose={handleSafeClose}
      title={
        isEditExisting && strategy
          ? mode === 'read'
            ? `${strategy.code} — ${strategy.title}`
            : `Edit ${strategy.code}`
          : 'Add Strategy Card'
      }
      subtitle={
        isEditExisting && strategy
          ? `${catMeta.label} • ${stMeta.label} • ${pMeta.label} Priority`
          : 'Document an organic play, paid test, competitor analysis, or low-budget growth bet.'
      }
      maxWidth="max-w-3xl"
    >
      {isEditExisting && strategy && (
        <div className="mb-4 flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setMode('read')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'read'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Brief
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                mode === 'edit'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              Edit
            </button>
          </div>

          {strategy.source_url && (
            <a
              href={safeExternalUrl(strategy.source_url)}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
            >
              Open Source
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          )}
        </div>
      )}

      {mode === 'read' && strategy ? (
        <div className="space-y-5">
          {strategy.summary && (
            <p className="rounded-xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm leading-relaxed text-slate-800">
              {strategy.summary}
            </p>
          )}

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-[10px] font-semibold text-slate-500">Budget Tier</p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {strategy.budget_tier || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-[10px] font-semibold text-slate-500">Channel</p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {strategy.channel || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-[10px] font-semibold text-slate-500">Expected Impact</p>
              <p className="mt-1 text-xs font-semibold text-slate-900">
                {strategy.expected_impact || '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-100 bg-slate-50/60 p-3">
              <p className="text-[10px] font-semibold text-slate-500">KPI Target</p>
              <p className="mt-1 text-xs font-semibold text-teal-800">
                {strategy.kpi_target || '—'}
              </p>
            </div>
          </div>

          <div className="border-t border-slate-100 pt-3">
            <FormattedBrief text={strategy.details} />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={handleSafeClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit Strategy
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="str-category" className="mb-1 block text-xs font-medium text-slate-700">
                Category
              </label>
              <select
                id="str-category"
                name="category"
                value={form.category}
                onChange={(e) => {
                  const nextCat = e.target.value as StrategyCategory
                  setForm((prev) => ({
                    ...prev,
                    category: nextCat,
                    code: isEditExisting ? prev.code : suggestNextCode(strategies, nextCat),
                  }))
                }}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                {STRATEGY_CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {STRATEGY_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="str-code" className="mb-1 block text-xs font-medium text-slate-700">
                Code *
              </label>
              <input
                id="str-code"
                name="code"
                required
                autoComplete="off"
                spellCheck={false}
                value={form.code}
                onChange={(e) => update('code', e.target.value.toUpperCase())}
                placeholder="ORG-01…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 font-mono text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="str-sort" className="mb-1 block text-xs font-medium text-slate-700">
                Sort Order
              </label>
              <input
                id="str-sort"
                name="sort_order"
                type="number"
                inputMode="numeric"
                value={form.sort_order}
                onChange={(e) => update('sort_order', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm tabular-nums outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="str-title" className="mb-1 block text-xs font-medium text-slate-700">
              Title *
            </label>
            <input
              id="str-title"
              name="title"
              required
              autoComplete="off"
              value={form.title}
              onChange={(e) => update('title', e.target.value)}
              placeholder="e.g. Clinic WhatsApp Referral Loop…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>

          <div>
            <label htmlFor="str-summary" className="mb-1 block text-xs font-medium text-slate-700">
              Short Summary
            </label>
            <textarea
              id="str-summary"
              name="summary"
              rows={2}
              value={form.summary}
              onChange={(e) => update('summary', e.target.value)}
              placeholder="One or two crisp lines explaining the bet…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="str-status" className="mb-1 block text-xs font-medium text-slate-700">
                Status
              </label>
              <select
                id="str-status"
                name="status"
                value={form.status}
                onChange={(e) => update('status', e.target.value as StrategyStatus)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                {STRATEGY_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {STRATEGY_STATUS_META[st].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="str-priority" className="mb-1 block text-xs font-medium text-slate-700">
                Priority
              </label>
              <select
                id="str-priority"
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
              <label htmlFor="str-channel" className="mb-1 block text-xs font-medium text-slate-700">
                Channel
              </label>
              <input
                id="str-channel"
                name="channel"
                autoComplete="off"
                value={form.channel}
                onChange={(e) => update('channel', e.target.value)}
                placeholder="Instagram Reels, Meta Ads, WhatsApp…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="str-budget" className="mb-1 block text-xs font-medium text-slate-700">
                Budget Tier
              </label>
              <input
                id="str-budget"
                name="budget_tier"
                autoComplete="off"
                value={form.budget_tier}
                onChange={(e) => update('budget_tier', e.target.value)}
                placeholder="₹0 (Organic), ₹5k–15k/mo…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="str-impact" className="mb-1 block text-xs font-medium text-slate-700">
                Expected Impact
              </label>
              <input
                id="str-impact"
                name="expected_impact"
                autoComplete="off"
                value={form.expected_impact}
                onChange={(e) => update('expected_impact', e.target.value)}
                placeholder="5–10 demo bookings/mo…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div>
              <label htmlFor="str-kpi" className="mb-1 block text-xs font-medium text-slate-700">
                KPI Target
              </label>
              <input
                id="str-kpi"
                name="kpi_target"
                autoComplete="off"
                value={form.kpi_target}
                onChange={(e) => update('kpi_target', e.target.value)}
                placeholder="CPL < ₹250, 3+ demos/week…"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>
          </div>

          <div>
            <label htmlFor="str-source" className="mb-1 block text-xs font-medium text-slate-700">
              Source URL
            </label>
            <input
              id="str-source"
              name="source_url"
              type="url"
              autoComplete="off"
              spellCheck={false}
              value={form.source_url}
              onChange={(e) => update('source_url', e.target.value)}
              placeholder="https://…"
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>

          <div>
            <div className="mb-1 flex items-center justify-between">
              <label htmlFor="str-details" className="text-xs font-medium text-slate-700">
                Full Brief / Playbook Details
              </label>
              <span className="text-[11px] text-slate-400">
                Supports headings (##), bullets (-), **bold**, and links
              </span>
            </div>
            <textarea
              id="str-details"
              name="details"
              rows={8}
              value={form.details}
              onChange={(e) => update('details', e.target.value)}
              placeholder={'## Why it works\n- Action step one\n- Action step two\n\n## Next test\nRun for 14 days…'}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm leading-relaxed outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
            />
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              {isEditExisting && strategy && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-50"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Delete Strategy
                </button>
              )}
              {isEditExisting && strategy && confirmDelete && (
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
                {saving ? 'Saving…' : isEditExisting ? 'Save Changes' : 'Add Strategy Card'}
              </button>
            </div>
          </div>
        </form>
      )}
    </Modal>
  )
}
