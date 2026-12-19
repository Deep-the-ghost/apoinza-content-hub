import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  ArrowUpDown,
  Check,
  ExternalLink,
  Pencil,
  Plus,
  Search,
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
  STRATEGY_CATEGORY_META,
  STRATEGY_CATEGORY_ORDER,
  STRATEGY_STATUS_META,
  STRATEGY_STATUS_ORDER,
  padSeq,
  safeExternalUrl,
} from '../lib/format'

type ViewTab = 'roadmap' | 'grexa' | 'table'
type TableSortKey = 'phase' | 'code' | 'budget' | 'kpi' | 'status'
type SortDir = 'asc' | 'desc'

interface PhaseDef {
  step: string
  id: string
  title: string
  timing: string
  budget: string
  goal: string
  codes: string[]
  fallbackCategories: StrategyCategory[]
}

const ROADMAP_PHASES: PhaseDef[] = [
  {
    step: '01',
    id: 'foundation',
    title: 'Fix Basics & Activate Warm Network',
    timing: 'Week 1–2',
    budget: '₹0 upfront',
    goal: 'Turn our existing clinics and warm contacts into our first repeatable referrals and proof.',
    codes: ['RET-01', 'LOW-04', 'LOW-07'],
    fallbackCategories: ['retention', 'funnel_cro'],
  },
  {
    step: '02',
    id: 'organic-local',
    title: 'Launch Funny Reels & Local Hustle',
    timing: 'Week 2–6',
    budget: '₹0–₹5K/mo',
    goal: 'Ship relatable clinic comedy consistently and walk into nearby Navi Mumbai clinics daily.',
    codes: ['ORG-01', 'ORG-02', 'ORG-03', 'LOW-01', 'LOW-02', 'LOW-06'],
    fallbackCategories: ['organic', 'low_budget', 'experiment'],
  },
  {
    step: '03',
    id: 'multiply',
    title: 'Multiply with Doctors & Communities',
    timing: 'Month 2–4',
    budget: '₹0 upfront / Rev-Share',
    goal: 'Borrow trust from clinic-owning doctors, associations, and local partner networks.',
    codes: ['INF-01', 'INF-02', 'LOW-03', 'LOW-05'],
    fallbackCategories: ['influencer'],
  },
  {
    step: '04',
    id: 'scale-paid',
    title: 'Scale Winners with Lean Paid Ads',
    timing: 'Month 2–6',
    budget: '₹9K–₹15K/mo',
    goal: 'Put small, disciplined ad spend only behind hooks and reels that already proved organic pull.',
    codes: ['INO-01', 'INO-02'],
    fallbackCategories: ['inorganic'],
  },
]

function resolvePhase(strategy: GrowthStrategy): PhaseDef {
  const upperCode = strategy.code.trim().toUpperCase()
  const byCode = ROADMAP_PHASES.find((p) => p.codes.includes(upperCode))
  if (byCode) return byCode
  const byCategory = ROADMAP_PHASES.find((p) => p.fallbackCategories.includes(strategy.category))
  return byCategory || ROADMAP_PHASES[1]
}

function phaseRank(strategy: GrowthStrategy): number {
  if (strategy.category === 'grexa_analysis') return 99
  const phase = resolvePhase(strategy)
  return Number(phase.step)
}

function getStatusTone(status: StrategyStatus): string {
  switch (status) {
    case 'won':
      return 'bg-teal-50 text-teal-800 border-teal-200'
    case 'active':
      return 'bg-teal-50/70 text-teal-800 border-teal-200/80'
    case 'in_progress':
    case 'testing':
      return 'bg-stone-100 text-stone-800 border-stone-300'
    case 'dropped':
      return 'bg-rose-50/70 text-rose-700 border-rose-200/80'
    case 'paused':
      return 'bg-stone-100 text-stone-500 border-stone-200'
    default:
      return 'bg-white text-stone-700 border-stone-200'
  }
}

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
        <strong key={key++} className="font-semibold text-stone-900">
          {raw.slice(2, -2)}
        </strong>,
      )
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded-md bg-stone-100 px-1.5 py-0.5 font-mono text-[12px] text-stone-800"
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
    return (
      <p className="text-sm text-stone-400">
        No detailed playbook written yet. Click Edit Play to add steps, scripts, or notes.
      </p>
    )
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
          className="space-y-2 pl-5 text-[14.5px] leading-relaxed text-stone-700 list-decimal marker:font-medium marker:text-teal-700"
        >
          {listItems.map((it, idx) => (
            <li key={idx} className="pl-1">
              {renderInlineMarkdown(it.content)}
            </li>
          ))}
        </ol>,
      )
    } else {
      blocks.push(
        <ul key={blockKey++} className="space-y-2 text-[14.5px] leading-relaxed text-stone-700">
          {listItems.map((it, idx) => (
            <li key={idx} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[0.62em] h-1.5 w-1.5 shrink-0 rounded-full bg-teal-600/70"
              />
              <span className="min-w-0">{renderInlineMarkdown(it.content)}</span>
            </li>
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
      blocks.push(<hr key={blockKey++} className="my-2 border-stone-200/80" />)
      continue
    }
    const h3Match = line.match(/^###\s+(.+)/)
    if (h3Match) {
      flushList()
      blocks.push(
        <h4 key={blockKey++} className="pt-2 text-[14.5px] font-semibold text-stone-900">
          {renderInlineMarkdown(h3Match[1])}
        </h4>,
      )
      continue
    }
    const hMatch = line.match(/^#{1,2}\s+(.+)/)
    if (hMatch) {
      flushList()
      blocks.push(
        <h3
          key={blockKey++}
          className="pt-3 text-[16px] font-semibold tracking-[-0.01em] text-stone-900"
        >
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
      <p key={blockKey++} className="text-[14.5px] leading-[1.7] text-stone-700">
        {renderInlineMarkdown(line)}
      </p>,
    )
  }
  flushList()

  return <div className="space-y-4">{blocks}</div>
}

function suggestNextCode(strategies: GrowthStrategy[], category: StrategyCategory): string {
  const prefix = STRATEGY_CATEGORY_META[category].prefix
  const regex = new RegExp(`^${prefix}-(\\d+)$`, 'i')
  let maxNum = 0
  for (const s of strategies) {
    const match = s.code.match(regex)
    if (match) maxNum = Math.max(maxNum, Number(match[1]))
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
  const [activeTab, setActiveTab] = useState<ViewTab>('roadmap')
  const [busyId, setBusyId] = useState<string | null>(null)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [drawerMode, setDrawerMode] = useState<'read' | 'edit'>('read')

  // Table tab state
  const [tableQuery, setTableQuery] = useState('')
  const [tableCategory, setTableCategory] = useState<'all' | StrategyCategory>('all')
  const [tableStatus, setTableStatus] = useState<'all' | StrategyStatus>('all')
  const [sortKey, setSortKey] = useState<TableSortKey>('phase')
  const [sortDir, setSortDir] = useState<SortDir>('asc')

  const selected = useMemo(
    () => (selectedId ? strategies.find((s) => s.id === selectedId) ?? null : null),
    [selectedId, strategies],
  )

  const grexaPlays = useMemo(
    () =>
      strategies
        .filter((s) => s.category === 'grexa_analysis')
        .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.code.localeCompare(b.code)),
    [strategies],
  )

  const roadmapPlays = useMemo(
    () => strategies.filter((s) => s.category !== 'grexa_analysis'),
    [strategies],
  )

  const groupedPhases = useMemo(() => {
    return ROADMAP_PHASES.map((phase) => {
      const items = roadmapPlays
        .filter((s) => resolvePhase(s).id === phase.id)
        .sort((a, b) => {
          const idxA = phase.codes.indexOf(a.code.trim().toUpperCase())
          const idxB = phase.codes.indexOf(b.code.trim().toUpperCase())
          if (idxA !== -1 && idxB !== -1) return idxA - idxB
          if (idxA !== -1) return -1
          if (idxB !== -1) return 1
          return (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.code.localeCompare(b.code)
        })
      const doneCount = items.filter((s) => s.status === 'won').length
      const activeCount = items.filter((s) =>
        ['active', 'in_progress', 'testing'].includes(s.status),
      ).length
      return { phase, items, doneCount, activeCount }
    })
  }, [roadmapPlays])

  const statusSummary = useMemo(() => {
    let planned = 0
    let active = 0
    let won = 0
    for (const s of roadmapPlays) {
      if (s.status === 'planned') planned += 1
      else if (['active', 'in_progress', 'testing'].includes(s.status)) active += 1
      else if (s.status === 'won') won += 1
    }
    return { planned, active, won }
  }, [roadmapPlays])

  const tableRows = useMemo(() => {
    const q = tableQuery.trim().toLowerCase()
    const filtered = strategies.filter((s) => {
      if (tableCategory !== 'all' && s.category !== tableCategory) return false
      if (tableStatus !== 'all' && s.status !== tableStatus) return false
      if (!q) return true
      return [
        s.code,
        s.title,
        s.summary,
        s.channel,
        s.budget_tier,
        s.kpi_target,
        s.expected_impact,
      ].some((f) => (f || '').toLowerCase().includes(q))
    })

    const dir = sortDir === 'asc' ? 1 : -1
    return [...filtered].sort((a, b) => {
      if (sortKey === 'phase') {
        const diff = phaseRank(a) - phaseRank(b)
        if (diff !== 0) return diff * dir
        return (a.sort_order ?? 0) - (b.sort_order ?? 0)
      }
      if (sortKey === 'code') return a.code.localeCompare(b.code) * dir
      if (sortKey === 'budget') return (a.budget_tier || '').localeCompare(b.budget_tier || '') * dir
      if (sortKey === 'kpi') return (a.kpi_target || '').localeCompare(b.kpi_target || '') * dir
      if (sortKey === 'status') {
        return (
          (STRATEGY_STATUS_ORDER.indexOf(a.status) - STRATEGY_STATUS_ORDER.indexOf(b.status)) * dir
        )
      }
      return 0
    })
  }, [strategies, tableQuery, tableCategory, tableStatus, sortKey, sortDir])

  function toggleSort(key: TableSortKey) {
    if (sortKey === key) {
      setSortDir((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortKey(key)
      setSortDir('asc')
    }
  }

  function openRead(strategy: GrowthStrategy) {
    setSelectedId(strategy.id)
    setDrawerMode('read')
  }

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

  const hasTableFilters =
    tableQuery.trim() !== '' || tableCategory !== 'all' || tableStatus !== 'all'

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      {/* Top Hero Strip */}
      <header className="space-y-5">
        <div className="surface-obsidian rounded-2xl p-6 text-white sm:p-7">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold tracking-[0.1em] text-[#5EEAD4] uppercase">
                4-Step Execution Playbook
              </p>
              <h2 className="text-[26px] font-bold tracking-[-0.03em] text-white sm:text-[30px]">
                {northStar.current_clinics} → {northStar.target_clinics} Paying Clinics
              </h2>
              <p className="max-w-xl text-[14px] leading-relaxed text-slate-400">
                Our step-by-step growth sequence without burning VC cash. Click any play to read or edit its execution brief.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-3 rounded-xl bg-white/[0.08] px-4 py-2.5 text-[13px] tabular-nums">
                <span>
                  <span className="font-bold text-white">{statusSummary.planned}</span>{' '}
                  <span className="text-slate-400">Planned</span>
                </span>
                <span className="h-3.5 w-px bg-white/15" />
                <span>
                  <span className="font-bold text-amber-300">{statusSummary.active}</span>{' '}
                  <span className="text-slate-400">Active</span>
                </span>
                <span className="h-3.5 w-px bg-white/15" />
                <span>
                  <span className="font-bold text-[#5EEAD4]">{statusSummary.won}</span>{' '}
                  <span className="text-slate-400">Won</span>
                </span>
              </div>
              <button
                type="button"
                onClick={onOpenCreate}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14B8A6] px-4 py-2.5 text-[13px] font-bold text-[#042F2E] transition-all hover:bg-[#2DD4BF]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add Play
              </button>
            </div>
          </div>
        </div>

        {/* 3-Tab Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Growth strategy views"
          className="inline-flex w-full overflow-x-auto rounded-2xl bg-slate-200/70 p-1.5 sm:w-auto"
        >
          {(
            [
              { id: 'roadmap', label: 'Execution Roadmap' },
              { id: 'grexa', label: `Grexa AI Teardown`, count: grexaPlays.length },
              { id: 'table', label: 'All Plays', count: strategies.length },
            ] as const
          ).map((tab) => {
            const isActive = activeTab === tab.id
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-[13.5px] font-semibold transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 ${
                  isActive
                    ? 'bg-white text-[#0F172A] shadow-xs'
                    : 'text-slate-600 hover:text-[#0F172A]'
                }`}
              >
                <span>{tab.label}</span>
                {'count' in tab && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold tabular-nums ${
                      isActive ? 'bg-teal-50 text-[#0F766E]' : 'bg-slate-300/60 text-slate-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </header>

      {/* TAB 1: EXECUTION ROADMAP */}
      {activeTab === 'roadmap' && (
        <section aria-label="4-step execution roadmap" className="space-y-0">
          {groupedPhases.map(({ phase, items, doneCount, activeCount }, index) => {
            const isLast = index === groupedPhases.length - 1
            const pct = items.length > 0 ? Math.round((doneCount / items.length) * 100) : 0
            const isDone = doneCount === items.length && items.length > 0
            const phaseAccent = [
              'bg-teal-50/75 border-teal-100',
              'bg-amber-50/65 border-amber-100',
              'bg-indigo-50/60 border-indigo-100',
              'bg-slate-100/80 border-slate-200/80',
            ][index % 4]

            return (
              <div key={phase.id} className="relative flex gap-4 sm:gap-7">
                {/* Bold Vertical Timeline Rail */}
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-[14px] font-bold tabular-nums shadow-sm transition-all ${
                      isDone
                        ? 'bg-[#0F766E] text-white shadow-[0_4px_14px_-2px_rgba(15,118,110,0.45)]'
                        : activeCount > 0
                          ? 'bg-[#111315] text-[#5EEAD4] ring-2 ring-[#14B8A6]/40'
                          : 'bg-white text-[#0F172A] ring-1 ring-slate-900/10'
                    }`}
                  >
                    {isDone ? (
                      <Check className="h-5 w-5" aria-hidden="true" />
                    ) : (
                      phase.step
                    )}
                  </div>
                  {!isLast && (
                    <div
                      className="my-2.5 w-[2px] flex-1 rounded-full bg-gradient-to-b from-[#0F766E]/45 via-slate-300/70 to-slate-200/70"
                      aria-hidden="true"
                    />
                  )}
                </div>

                {/* Elevated Phase Card with Tinted Header Strip */}
                <div className={`min-w-0 flex-1 ${isLast ? 'pb-2' : 'pb-9'}`}>
                  <div className="surface-card overflow-hidden">
                    <div
                      className={`flex flex-col gap-3 border-b px-6 py-5 sm:flex-row sm:items-center sm:justify-between ${phaseAccent}`}
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="text-[18px] font-bold tracking-[-0.02em] text-[#0F172A]">
                            {phase.title}
                          </h2>
                          <span className="inline-flex items-center rounded-full bg-white/90 px-2.5 py-0.5 text-[11.5px] font-semibold text-slate-700 shadow-2xs">
                            {phase.timing} · {phase.budget}
                          </span>
                        </div>
                        <p className="max-w-2xl text-[13.5px] leading-relaxed text-slate-600">
                          {phase.goal}
                        </p>
                      </div>

                      {items.length > 0 && (
                        <div className="flex shrink-0 items-center gap-2.5">
                          <div className="h-2 w-24 overflow-hidden rounded-full bg-white/90 shadow-inner">
                            <div
                              className="h-full rounded-full bg-[#0F766E] transition-[width] duration-300"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <span className="text-[12px] font-bold text-slate-700 tabular-nums">
                            {doneCount}/{items.length}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Phase Rows */}
                    {items.length === 0 ? (
                      <div className="px-6 py-5 text-[13.5px] text-slate-400">
                        No plays assigned to this step yet.
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-900/[0.06]">
                        {items.map((play) => {
                          const isBusy = busyId === play.id
                          return (
                            <div
                              key={play.id}
                              onClick={() => openRead(play)}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault()
                                  openRead(play)
                                }
                              }}
                              className="group flex cursor-pointer flex-col gap-3 px-6 py-4.5 transition-colors hover:bg-[#F7F6F3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-teal-600/30 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-2.5">
                                  <span
                                    translate="no"
                                    className="rounded-md bg-[#111315] px-2 py-0.5 font-mono text-[11px] font-bold text-slate-100"
                                  >
                                    {play.code}
                                  </span>
                                  <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-[#0F172A] transition-colors group-hover:text-[#0F766E]">
                                    {play.title}
                                  </h3>
                                </div>
                                {play.summary && (
                                  <p className="line-clamp-1 max-w-2xl text-[13.5px] text-slate-500">
                                    {play.summary}
                                  </p>
                                )}
                              </div>

                              <div
                                className="flex shrink-0 flex-wrap items-center gap-2.5 sm:flex-nowrap"
                                onClick={(e) => e.stopPropagation()}
                              >
                                {play.budget_tier && (
                                  <span className="whitespace-nowrap rounded-lg bg-[#F4F3EF] px-2.5 py-1 text-[12px] font-semibold text-slate-700">
                                    {play.budget_tier}
                                  </span>
                                )}
                                <select
                                  aria-label={`Status for ${play.code}`}
                                  value={play.status}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    void handleStatusChange(play, e.target.value as StrategyStatus)
                                  }
                                  className={`rounded-lg border px-2.5 py-1 text-[12.5px] font-semibold outline-none transition-colors focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-60 ${getStatusTone(
                                    play.status,
                                  )}`}
                                >
                                  {STRATEGY_STATUS_ORDER.map((st) => (
                                    <option key={st} value={st} className="bg-white text-stone-800">
                                      {STRATEGY_STATUS_META[st].label}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  onClick={() => openRead(play)}
                                  className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[13px] font-semibold text-slate-500 transition-colors hover:bg-slate-200/60 hover:text-[#0F766E]"
                                >
                                  <span>Open</span>
                                  <ArrowRight
                                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                                    aria-hidden="true"
                                  />
                                </button>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </section>
      )}

      {/* TAB 2: GREXA AI TEARDOWN */}
      {activeTab === 'grexa' && (
        <section aria-label="Grexa AI teardown" className="space-y-5">
          <div className="surface-card px-6 py-5">
            <p className="text-[14.5px] leading-relaxed text-slate-700">
              Same city (Navi Mumbai), ₹15.5 Cr seed round. Here&apos;s every lever they used — and
              how we beat them on low budget.
            </p>
          </div>

          {grexaPlays.length === 0 ? (
            <div className="surface-card px-6 py-14 text-center">
              <p className="text-[15px] font-semibold text-[#0F172A]">
                No Grexa AI breakdown cards yet
              </p>
              <p className="mt-1 text-[13.5px] text-slate-500">
                Add a play with category Grexa AI Analysis to compare their tactics side by side.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {grexaPlays.map((play) => (
                <article
                  key={play.id}
                  onClick={() => openRead(play)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openRead(play)
                    }
                  }}
                  className="surface-card-hover group flex cursor-pointer flex-col p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      translate="no"
                      className="rounded-md bg-[#111315] px-2 py-0.5 font-mono text-[11px] font-bold text-slate-100"
                    >
                      {play.code}
                    </span>
                    {play.channel && (
                      <span className="text-[12px] font-semibold text-slate-500">{play.channel}</span>
                    )}
                  </div>

                  <h3 className="mt-3 text-[17px] font-bold leading-snug tracking-[-0.015em] text-[#0F172A] group-hover:text-[#0F766E]">
                    {play.title}
                  </h3>

                  {play.summary && (
                    <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-slate-600">
                      {play.summary}
                    </p>
                  )}

                  {(play.expected_impact || play.kpi_target) && (
                    <div className="mt-4 rounded-xl bg-[#F7F6F3] px-4 py-3 text-[13px]">
                      {play.kpi_target ? (
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-stone-500">Key takeaway</span>
                          <span className="text-right font-medium text-stone-900">
                            {play.kpi_target}
                          </span>
                        </div>
                      ) : (
                        <div className="flex items-baseline justify-between gap-3">
                          <span className="text-stone-500">Impact</span>
                          <span className="text-right font-medium text-stone-900">
                            {play.expected_impact}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  <div className="mt-auto flex items-center justify-between pt-5 text-[13px]">
                    <div onClick={(e) => e.stopPropagation()}>
                      {play.source_url ? (
                        <a
                          href={safeExternalUrl(play.source_url)}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-stone-500 hover:text-teal-700"
                        >
                          Source
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-stone-400">Internal notes</span>
                      )}
                    </div>

                    <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                      Read Breakdown
                      <ArrowRight
                        className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                        aria-hidden="true"
                      />
                    </span>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ALL PLAYS TABLE */}
      {activeTab === 'table' && (
        <section aria-label="All growth plays table" className="space-y-4">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Search all plays"
                value={tableQuery}
                onChange={(e) => setTableQuery(e.target.value)}
                placeholder="Search plays, codes, budgets, or KPIs…"
                className="w-full rounded-xl border border-stone-200/90 bg-white py-2 pl-10 pr-3 text-[14px] text-stone-900 placeholder:text-stone-400 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by category"
                value={tableCategory}
                onChange={(e) => setTableCategory(e.target.value as 'all' | StrategyCategory)}
                className="rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-[13.5px] font-medium text-stone-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                <option value="all">All Categories</option>
                {STRATEGY_CATEGORY_ORDER.map((cat) => (
                  <option key={cat} value={cat}>
                    {STRATEGY_CATEGORY_META[cat].label}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={tableStatus}
                onChange={(e) => setTableStatus(e.target.value as 'all' | StrategyStatus)}
                className="rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-[13.5px] font-medium text-stone-700 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
              >
                <option value="all">All Statuses</option>
                {STRATEGY_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {STRATEGY_STATUS_META[st].label}
                  </option>
                ))}
              </select>

              {hasTableFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setTableQuery('')
                    setTableCategory('all')
                    setTableStatus('all')
                  }}
                  className="px-2 py-1 text-[13px] font-medium text-teal-700 hover:underline"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-stone-200/80 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-stone-200/80 bg-stone-50/70 text-[12.5px] font-medium text-stone-500">
                    {(
                      [
                        { key: 'code', label: 'Code & Play', width: 'w-[36%]' },
                        { key: 'phase', label: 'Phase / Category', width: 'w-[18%]' },
                        { key: 'budget', label: 'Budget', width: 'w-[14%]' },
                        { key: 'kpi', label: 'KPI Target', width: 'w-[18%]' },
                        { key: 'status', label: 'Status', width: 'w-[14%]' },
                      ] as const
                    ).map((col) => {
                      const isSorted = sortKey === col.key
                      return (
                        <th key={col.key} className={`${col.width} px-4 py-3`}>
                          <button
                            type="button"
                            onClick={() => toggleSort(col.key)}
                            className="inline-flex items-center gap-1 font-medium text-stone-600 hover:text-stone-900"
                          >
                            {col.label}
                            {isSorted ? (
                              sortDir === 'asc' ? (
                                <ArrowUp className="h-3 w-3 text-teal-700" aria-hidden="true" />
                              ) : (
                                <ArrowDown className="h-3 w-3 text-teal-700" aria-hidden="true" />
                              )
                            ) : (
                              <ArrowUpDown className="h-3 w-3 text-stone-300" aria-hidden="true" />
                            )}
                          </button>
                        </th>
                      )
                    })}
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-[13.5px]">
                  {tableRows.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-4 py-12 text-center text-stone-500">
                        No plays match your filters.
                      </td>
                    </tr>
                  ) : (
                    tableRows.map((play) => {
                      const phaseLabel =
                        play.category === 'grexa_analysis'
                          ? 'Grexa AI Teardown'
                          : `Step ${resolvePhase(play).step} · ${STRATEGY_CATEGORY_META[play.category].shortLabel}`
                      const isBusy = busyId === play.id
                      return (
                        <tr
                          key={play.id}
                          onClick={() => openRead(play)}
                          className="cursor-pointer transition-colors hover:bg-stone-50/80"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex items-baseline gap-2">
                              <span
                                translate="no"
                                className="shrink-0 font-mono text-[12px] text-stone-400"
                              >
                                {play.code}
                              </span>
                              <span className="font-medium text-stone-900">{play.title}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3.5 text-stone-600">{phaseLabel}</td>
                          <td className="px-4 py-3.5 text-stone-700">{play.budget_tier || '—'}</td>
                          <td className="px-4 py-3.5 text-stone-600">
                            <span className="line-clamp-1">{play.kpi_target || '—'}</span>
                          </td>
                          <td className="px-4 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <select
                              aria-label={`Status for ${play.code}`}
                              value={play.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(play, e.target.value as StrategyStatus)
                              }
                              className={`rounded-lg border px-2 py-1 text-[12px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-60 ${getStatusTone(
                                play.status,
                              )}`}
                            >
                              {STRATEGY_STATUS_ORDER.map((st) => (
                                <option key={st} value={st} className="bg-white text-stone-800">
                                  {STRATEGY_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Slide-Over Play Drawer */}
      {(createOpen || selected !== null) && (
        <PlayDrawer
          key={selected?.id || 'new-play'}
          strategy={selected}
          initialMode={createOpen ? 'edit' : drawerMode}
          defaultCategory={activeTab === 'grexa' ? 'grexa_analysis' : 'organic'}
          strategies={strategies}
          onClose={() => {
            setSelectedId(null)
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

function PlayDrawer({
  strategy,
  initialMode,
  defaultCategory,
  strategies,
  onClose,
  onCreate,
  onUpdate,
  onDelete,
}: {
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
  const [statusBusy, setStatusBusy] = useState(false)

  const isDirty = useMemo(
    () => mode === 'edit' && JSON.stringify(form) !== JSON.stringify(baseline),
    [mode, form, baseline],
  )

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleSafeClose()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  useEffect(() => {
    if (!isDirty) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [isDirty])

  useEffect(() => {
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prevOverflow
    }
  }, [])

  function handleSafeClose() {
    if (saving || deleting) return
    if (isDirty && !window.confirm('Discard unsaved changes?')) return
    onClose()
  }

  function update<K extends keyof StrategyFormState>(key: K, value: StrategyFormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
  }

  async function handleQuickStatus(nextStatus: StrategyStatus) {
    if (!strategy) return
    setStatusBusy(true)
    try {
      await onUpdate(
        strategy.id,
        { status: nextStatus },
        `${strategy.code}: ${STRATEGY_STATUS_META[nextStatus].label}`,
      )
    } finally {
      setStatusBusy(false)
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const cleanCode = form.code.trim().toUpperCase()
    if (!cleanCode) {
      setError('Enter a unique code (e.g. ORG-01 or GRX-01).')
      return
    }
    if (!form.title.trim()) {
      setError('Enter a play title.')
      return
    }
    const duplicate = strategies.find(
      (s) => s.code.toUpperCase() === cleanCode && s.id !== strategy?.id,
    )
    if (duplicate) {
      setError(`Code "${cleanCode}" is already used by "${duplicate.title}".`)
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
      setError(err instanceof Error ? err.message : 'Could not save play. Try again.')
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
      setError(err instanceof Error ? err.message : 'Could not delete play.')
      setDeleting(false)
    }
  }

  const catLabel = strategy
    ? STRATEGY_CATEGORY_META[strategy.category].label
    : STRATEGY_CATEGORY_META[form.category].label
  const phaseLabel =
    strategy && strategy.category !== 'grexa_analysis'
      ? `Step ${resolvePhase(strategy).step} · ${resolvePhase(strategy).title}`
      : null

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={strategy ? `${strategy.code} ${strategy.title}` : 'Add Play'}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-stone-900/25 backdrop-blur-[1px] transition-opacity"
        onClick={handleSafeClose}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div className="relative z-10 flex h-full w-full max-w-2xl flex-col border-l border-stone-200 bg-white shadow-2xl">
        {/* Sticky Header */}
        <div className="flex items-start justify-between gap-4 border-b border-stone-100 px-6 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-stone-500">
            {isEditExisting && strategy ? (
              <>
                <span translate="no" className="font-mono font-medium text-stone-700">
                  {strategy.code}
                </span>
                <span className="text-stone-300">·</span>
                <span>{catLabel}</span>
                {phaseLabel && (
                  <>
                    <span className="text-stone-300">·</span>
                    <span className="text-teal-700">{phaseLabel}</span>
                  </>
                )}
              </>
            ) : (
              <span className="font-medium text-stone-700">New Growth Play</span>
            )}
          </div>

          <button
            type="button"
            onClick={handleSafeClose}
            aria-label="Close drawer"
            className="-mr-2 rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-8 sm:py-7">
          {mode === 'read' && strategy ? (
            <div className="space-y-7">
              <div className="space-y-3">
                <h2 className="text-[22px] font-semibold leading-snug tracking-[-0.02em] text-stone-900">
                  {strategy.title}
                </h2>
                {strategy.summary && (
                  <p className="text-[15px] leading-relaxed text-stone-600">{strategy.summary}</p>
                )}
              </div>

              {/* 3 Calm Stat Tiles */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-stone-200/70 bg-stone-50 p-4">
                  <p className="text-[12px] font-medium text-stone-500">Budget</p>
                  <p className="mt-1 text-[14px] font-semibold text-stone-900">
                    {strategy.budget_tier || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200/70 bg-stone-50 p-4">
                  <p className="text-[12px] font-medium text-stone-500">Expected Impact</p>
                  <p className="mt-1 text-[14px] font-semibold text-stone-900">
                    {strategy.expected_impact || '—'}
                  </p>
                </div>
                <div className="rounded-xl border border-stone-200/70 bg-stone-50 p-4">
                  <p className="text-[12px] font-medium text-stone-500">Target KPI</p>
                  <p className="mt-1 text-[14px] font-semibold text-teal-800">
                    {strategy.kpi_target || '—'}
                  </p>
                </div>
              </div>

              {strategy.channel && (
                <p className="text-[13.5px] text-stone-500">
                  Channel: <span className="font-medium text-stone-800">{strategy.channel}</span>
                </p>
              )}

              {/* Markdown Playbook */}
              <div className="border-t border-stone-100 pt-6">
                <FormattedBrief text={strategy.details} />
              </div>
            </div>
          ) : (
            <form id="growth-play-form" onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="play-category"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Category
                  </label>
                  <select
                    id="play-category"
                    value={form.category}
                    onChange={(e) => {
                      const nextCat = e.target.value as StrategyCategory
                      setForm((prev) => ({
                        ...prev,
                        category: nextCat,
                        code: isEditExisting ? prev.code : suggestNextCode(strategies, nextCat),
                      }))
                    }}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  >
                    {STRATEGY_CATEGORY_ORDER.map((cat) => (
                      <option key={cat} value={cat}>
                        {STRATEGY_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="play-code"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Code
                  </label>
                  <input
                    id="play-code"
                    required
                    spellCheck={false}
                    value={form.code}
                    onChange={(e) => update('code', e.target.value.toUpperCase())}
                    placeholder="ORG-01"
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="play-status"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Status
                  </label>
                  <select
                    id="play-status"
                    value={form.status}
                    onChange={(e) => update('status', e.target.value as StrategyStatus)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  >
                    {STRATEGY_STATUS_ORDER.map((st) => (
                      <option key={st} value={st}>
                        {STRATEGY_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="play-title"
                  className="mb-1.5 block text-[13px] font-medium text-stone-700"
                >
                  Title
                </label>
                <input
                  id="play-title"
                  required
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="e.g. Clinic WhatsApp referral loop"
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                />
              </div>

              <div>
                <label
                  htmlFor="play-summary"
                  className="mb-1.5 block text-[13px] font-medium text-stone-700"
                >
                  Short summary
                </label>
                <textarea
                  id="play-summary"
                  rows={2}
                  value={form.summary}
                  onChange={(e) => update('summary', e.target.value)}
                  placeholder="One or two plain lines explaining what we're doing and why."
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-[14px] leading-relaxed text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="play-budget"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Budget
                  </label>
                  <input
                    id="play-budget"
                    value={form.budget_tier}
                    onChange={(e) => update('budget_tier', e.target.value)}
                    placeholder="₹0 (Organic), ₹5k/mo…"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="play-channel"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Channel
                  </label>
                  <input
                    id="play-channel"
                    value={form.channel}
                    onChange={(e) => update('channel', e.target.value)}
                    placeholder="Instagram Reels, WhatsApp…"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="play-impact"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Expected impact
                  </label>
                  <input
                    id="play-impact"
                    value={form.expected_impact}
                    onChange={(e) => update('expected_impact', e.target.value)}
                    placeholder="5–10 demos/month"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="play-kpi"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Target KPI
                  </label>
                  <input
                    id="play-kpi"
                    value={form.kpi_target}
                    onChange={(e) => update('kpi_target', e.target.value)}
                    placeholder="CPL < ₹250, 3 demos/week"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label
                    htmlFor="play-source"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Source URL
                  </label>
                  <input
                    id="play-source"
                    type="url"
                    spellCheck={false}
                    value={form.source_url}
                    onChange={(e) => update('source_url', e.target.value)}
                    placeholder="https://…"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="play-priority"
                    className="mb-1.5 block text-[13px] font-medium text-stone-700"
                  >
                    Priority
                  </label>
                  <select
                    id="play-priority"
                    value={form.priority}
                    onChange={(e) => update('priority', e.target.value as Priority)}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-[14px] text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="mb-1.5 flex items-baseline justify-between gap-2">
                  <label
                    htmlFor="play-details"
                    className="text-[13px] font-medium text-stone-700"
                  >
                    Playbook details
                  </label>
                  <span className="text-[12px] text-stone-400">
                    Supports headings (##), bullets (-), and **bold**
                  </span>
                </div>
                <textarea
                  id="play-details"
                  rows={10}
                  value={form.details}
                  onChange={(e) => update('details', e.target.value)}
                  placeholder={'## How we execute\n- Step one\n- Step two'}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-[14px] leading-relaxed text-stone-900 outline-none focus-visible:border-teal-600 focus-visible:ring-2 focus-visible:ring-teal-600/20"
                />
              </div>

              {isEditExisting && strategy && (
                <div className="border-t border-stone-100 pt-4">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] font-medium text-rose-700 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete play
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-[13px]">
                      <span className="font-medium text-rose-800">Delete {strategy.code}?</span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete()}
                        className="rounded-lg bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deleting ? 'Deleting…' : 'Confirm delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg px-2 py-1 font-medium text-stone-600 hover:bg-white"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
              )}
            </form>
          )}
        </div>

        {/* Sticky Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200/80 bg-stone-50/60 px-6 py-4 sm:px-8">
          {mode === 'read' && strategy ? (
            <>
              <div className="flex items-center gap-3">
                <select
                  aria-label="Update play status"
                  value={strategy.status}
                  disabled={statusBusy}
                  onChange={(e) => void handleQuickStatus(e.target.value as StrategyStatus)}
                  className={`rounded-xl border px-3 py-2 text-[13px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30 disabled:opacity-60 ${getStatusTone(
                    strategy.status,
                  )}`}
                >
                  {STRATEGY_STATUS_ORDER.map((st) => (
                    <option key={st} value={st} className="bg-white text-stone-800">
                      {STRATEGY_STATUS_META[st].label}
                    </option>
                  ))}
                </select>
                {strategy.source_url && (
                  <a
                    href={safeExternalUrl(strategy.source_url)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[13px] font-medium text-stone-600 hover:text-teal-700"
                  >
                    Source
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>

              <button
                type="button"
                onClick={() => setMode('edit')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-teal-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
              >
                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                Edit Play
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => {
                  if (isEditExisting && strategy) {
                    if (isDirty && !window.confirm('Discard unsaved changes?')) return
                    setForm(baseline)
                    setError(null)
                    setConfirmDelete(false)
                    setMode('read')
                  } else {
                    handleSafeClose()
                  }
                }}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2 text-[13.5px] font-medium text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>

              <button
                type="submit"
                form="growth-play-form"
                disabled={saving}
                className="rounded-xl bg-teal-700 px-4 py-2 text-[13.5px] font-medium text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {saving ? 'Saving…' : isEditExisting ? 'Save Changes' : 'Add Play'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
