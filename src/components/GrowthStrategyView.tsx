import { type FormEvent, type ReactNode, useEffect, useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowRight,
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

type ViewTab = 'roadmap' | 'insights' | 'table'

interface PhaseDef {
  step: string
  id: string
  title: string
  timing: string
  codes: string[]
  fallbackCategories: StrategyCategory[]
}

const ROADMAP_PHASES: PhaseDef[] = [
  {
    step: '01',
    id: 'foundation',
    title: 'Start Warm',
    timing: 'Week 1–2 · ₹0',
    codes: ['RET-01', 'LOW-04', 'LOW-07'],
    fallbackCategories: ['retention', 'funnel_cro'],
  },
  {
    step: '02',
    id: 'organic-local',
    title: 'Build Buzz',
    timing: 'Week 2–6 · ₹0–₹5K/mo',
    codes: ['ORG-01', 'ORG-02', 'ORG-03', 'LOW-01', 'LOW-02', 'LOW-06'],
    fallbackCategories: ['organic', 'low_budget', 'experiment'],
  },
  {
    step: '03',
    id: 'multiply',
    title: 'Add Partners',
    timing: 'Month 2–4 · Rev-share',
    codes: ['INF-01', 'INF-02', 'LOW-03', 'LOW-05'],
    fallbackCategories: ['influencer'],
  },
  {
    step: '04',
    id: 'scale-paid',
    title: 'Scale Ads',
    timing: 'Month 2–6 · ₹9K–₹15K/mo',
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

function getStatusTone(status: StrategyStatus): string {
  switch (status) {
    case 'won':
      return 'bg-[#FDF0EB] text-[#B54325] border-[#F3D0C4]'
    case 'active':
      return 'bg-[#FDF0EB] text-[#B54325] border-[#F3D0C4]'
    case 'in_progress':
    case 'testing':
      return 'bg-amber-50/70 text-amber-800 border-amber-200/80'
    case 'dropped':
      return 'bg-rose-50/70 text-rose-700 border-rose-200/80'
    case 'paused':
      return 'bg-[#F4F2EC] text-[#6E675D] border-[#E8E3DA]'
    default:
      return 'bg-white text-[#575046] border-[#E8E3DA]'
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
        <strong key={key++} className="font-semibold text-[#1F1C18]">
          {raw.slice(2, -2)}
        </strong>,
      )
    } else if (raw.startsWith('`') && raw.endsWith('`')) {
      tokens.push(
        <code
          key={key++}
          className="rounded-md bg-[#F4F2EC] px-1.5 py-0.5 font-mono text-[12px] text-[#2E2A25]"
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
            className="font-medium text-[#C35032] underline decoration-[#E9BFB0] underline-offset-2 hover:text-[#8F321A]"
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
          className="break-all font-medium text-[#C35032] underline decoration-[#E9BFB0] underline-offset-2 hover:text-[#8F321A]"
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
      <p className="text-[14px] text-[#9B9388]">
        No notes yet. Click Edit to add steps or details.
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
          className="list-decimal space-y-2.5 pl-5 text-[14.5px] leading-[1.75] text-[#3D3730] marker:font-medium marker:text-[#C35032]"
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
        <ul key={blockKey++} className="space-y-2.5 text-[14.5px] leading-[1.75] text-[#3D3730]">
          {listItems.map((it, idx) => (
            <li key={idx} className="flex gap-2.5">
              <span
                aria-hidden="true"
                className="mt-[0.68em] h-1.5 w-1.5 shrink-0 rounded-full bg-[#D96343]/75"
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
      blocks.push(<hr key={blockKey++} className="my-2 border-[#E8E3DA]" />)
      continue
    }
    const h3Match = line.match(/^###\s+(.+)/)
    if (h3Match) {
      flushList()
      blocks.push(
        <h4 key={blockKey++} className="pt-2 font-display text-[17px] font-medium text-[#1F1C18]">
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
          className="pt-3 font-display text-[20px] font-medium tracking-[-0.015em] text-[#1F1C18]"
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
      <p key={blockKey++} className="max-w-[65ch] text-[14.5px] leading-[1.76] text-[#3D3730]">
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
      budget_tier: '₹0',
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
    budget_tier: strategy.budget_tier || '₹0',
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
  const [searchQuery, setSearchQuery] = useState('')

  const selected = useMemo(
    () => (selectedId ? strategies.find((s) => s.id === selectedId) ?? null : null),
    [selectedId, strategies],
  )

  const insightPlays = useMemo(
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
      return { phase, items, doneCount }
    })
  }, [roadmapPlays])

  const filteredTableRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase()
    const rows = q
      ? strategies.filter((s) =>
          [s.code, s.title, s.summary, s.budget_tier, STRATEGY_CATEGORY_META[s.category].label].some(
            (v) => (v || '').toLowerCase().includes(q),
          ),
        )
      : strategies
    return [...rows].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0) || a.code.localeCompare(b.code))
  }, [strategies, searchQuery])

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

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-12">
      {/* Clean Minimal Header */}
      <header className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-[25px] font-medium tracking-[-0.02em] text-[#1F1C18]">
              Path to {northStar.target_clinics} paying clinics
            </h2>
            <p className="mt-0.5 text-[13.5px] text-[#6E675D] tabular-nums">
              Currently at {northStar.current_clinics} paying clinics · phased execution plan
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenCreate}
            className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13.5px] font-semibold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Play
          </button>
        </div>

        {/* Compact 3-Tab Switcher */}
        <div
          role="tablist"
          aria-label="Growth roadmap views"
          className="inline-flex rounded-xl bg-[#F4F2EC] p-1"
        >
          {(
            [
              { id: 'roadmap', label: 'Roadmap' },
              { id: 'insights', label: 'Market Insights' },
              { id: 'table', label: 'All Plays' },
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
                className={`rounded-lg px-3.5 py-1.5 text-[13.5px] font-medium transition-all ${
                  isActive
                    ? 'bg-white text-[#1F1C18] shadow-xs'
                    : 'text-[#575046] hover:text-[#1F1C18]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>
      </header>

      {/* TAB 1: ROADMAP */}
      {activeTab === 'roadmap' && (
        <section aria-label="4-step growth roadmap" className="space-y-5">
          {groupedPhases.map(({ phase, items, doneCount }) => {
            const allDone = items.length > 0 && doneCount === items.length
            return (
              <div
                key={phase.id}
                className="overflow-hidden rounded-2xl border border-[#E8E3DA]/80 bg-white"
              >
                {/* Phase Header */}
                <div className="flex items-center justify-between gap-4 border-b border-[#EFEAE1] px-5 py-4 sm:px-6">
                  <div className="flex items-center gap-3.5">
                    <span
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[12px] font-bold tabular-nums ${
                        allDone
                          ? 'bg-[#C35032] text-white'
                          : 'bg-[#1F1C18] text-white'
                      }`}
                    >
                      {allDone ? <Check className="h-4 w-4" aria-hidden="true" /> : phase.step}
                    </span>
                    <div>
                      <h3 className="font-display text-[19px] font-medium tracking-[-0.015em] text-[#1F1C18]">
                        {phase.title}
                      </h3>
                      <p className="text-[12.5px] text-[#6E675D]">{phase.timing}</p>
                    </div>
                  </div>
                  <span className="text-[12.5px] font-medium text-[#9B9388] tabular-nums">
                    {doneCount}/{items.length}
                  </span>
                </div>

                {/* Phase Rows */}
                {items.length === 0 ? (
                  <p className="px-6 py-5 text-[13.5px] text-[#9B9388]">
                    No plays in this step yet.
                  </p>
                ) : (
                  <div className="divide-y divide-[#EFEAE1]">
                    {items.map((play) => {
                      const isBusy = busyId === play.id
                      return (
                        <div
                          key={play.id}
                          role="button"
                          tabIndex={0}
                          onClick={() => openRead(play)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault()
                              openRead(play)
                            }
                          }}
                          className="group flex cursor-pointer flex-col gap-3 px-5 py-3.5 transition-colors hover:bg-[#FAF9F6]/80 sm:flex-row sm:items-center sm:justify-between sm:px-6"
                        >
                          <div className="min-w-0 flex-1 flex items-baseline gap-3">
                            <span
                              translate="no"
                              className="w-[4.25rem] shrink-0 font-mono text-[11.5px] font-medium text-[#9B9388]"
                            >
                              {play.code}
                            </span>
                            <div className="min-w-0 flex-1">
                              <span className="block truncate text-[14.5px] font-semibold text-[#1F1C18] transition-colors group-hover:text-[#C35032]">
                                {play.title}
                              </span>
                              {play.summary && (
                                <p className="mt-0.5 line-clamp-1 text-[13px] text-[#6E675D]">
                                  {play.summary}
                                </p>
                              )}
                            </div>
                          </div>

                          <div
                            className="flex shrink-0 items-center gap-2.5"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <select
                              aria-label={`Status for ${play.code}`}
                              value={play.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(play, e.target.value as StrategyStatus)
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-[#D96343]/25 disabled:opacity-60 ${getStatusTone(
                                play.status,
                              )}`}
                            >
                              {STRATEGY_STATUS_ORDER.map((st) => (
                                <option key={st} value={st} className="bg-white text-[#2E2A25]">
                                  {STRATEGY_STATUS_META[st].label}
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              aria-label={`Open ${play.title}`}
                              onClick={() => openRead(play)}
                              className="rounded-lg p-1 text-[#9B9388] transition-colors hover:bg-[#EBE7DE]/60 hover:text-[#C35032]"
                            >
                              <ArrowRight
                                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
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
            )
          })}
        </section>
      )}

      {/* TAB 2: MARKET INSIGHTS */}
      {activeTab === 'insights' && (
        <section aria-label="Market insights" className="space-y-4">
          {insightPlays.length === 0 ? (
            <div className="rounded-2xl border border-[#E8E3DA]/80 bg-white px-6 py-14 text-center">
              <p className="text-[15px] font-semibold text-[#1F1C18]">
                No market insights yet
              </p>
              <p className="mt-1 text-[13.5px] text-[#6E675D]">
                Add a play under Market Insights to track competitor benchmarks and takeaways.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {insightPlays.map((play) => (
                <article
                  key={play.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => openRead(play)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      openRead(play)
                    }
                  }}
                  className="group flex cursor-pointer flex-col rounded-2xl border border-[#E8E3DA] bg-white p-5.5 transition-colors hover:border-[#E9BFB0] hover:bg-[#FAF9F6]/60"
                >
                  <h3 className="font-display text-[19px] font-medium leading-snug tracking-[-0.015em] text-[#1F1C18] group-hover:text-[#C35032]">
                    {play.title}
                  </h3>

                  {(play.summary || play.kpi_target) && (
                    <p className="mt-2 line-clamp-2 text-[13.5px] leading-relaxed text-[#575046]">
                      {play.summary || play.kpi_target}
                    </p>
                  )}

                  <div className="mt-auto flex items-center justify-end pt-4 text-[13px] font-medium text-[#C35032]">
                    <span>Read</span>
                    <ArrowRight
                      className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: ALL PLAYS */}
      {activeTab === 'table' && (
        <section aria-label="All growth plays" className="space-y-4">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B9388]"
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search plays"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search plays…"
              className="w-full rounded-xl border border-[#E8E3DA] bg-white py-2 pl-10 pr-3 text-[14px] text-[#1F1C18] placeholder:text-[#9B9388] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
            />
          </div>

          <div className="overflow-hidden rounded-2xl border border-[#E8E3DA]/80 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-[#EFEAE1] text-[12px] font-medium text-[#6E675D]">
                    <th className="w-[46%] px-5 py-3">Play</th>
                    <th className="w-[20%] px-5 py-3">Category</th>
                    <th className="w-[16%] px-5 py-3">Budget</th>
                    <th className="w-[18%] px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFEAE1] text-[13.5px]">
                  {filteredTableRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-5 py-12 text-center text-[#9B9388]">
                        No plays found.
                      </td>
                    </tr>
                  ) : (
                    filteredTableRows.map((play) => {
                      const isBusy = busyId === play.id
                      return (
                        <tr
                          key={play.id}
                          onClick={() => openRead(play)}
                          className="cursor-pointer transition-colors hover:bg-[#FAF9F6]/80"
                        >
                          <td className="px-5 py-3.5">
                            <div className="flex items-baseline gap-2.5">
                              <span
                                translate="no"
                                className="shrink-0 font-mono text-[11.5px] text-[#9B9388]"
                              >
                                {play.code}
                              </span>
                              <span className="font-medium text-[#1F1C18]">{play.title}</span>
                            </div>
                          </td>
                          <td className="px-5 py-3.5 text-[#575046]">
                            {STRATEGY_CATEGORY_META[play.category].shortLabel}
                          </td>
                          <td className="px-5 py-3.5 text-[#575046]">
                            {play.budget_tier || '—'}
                          </td>
                          <td className="px-5 py-3.5" onClick={(e) => e.stopPropagation()}>
                            <select
                              aria-label={`Status for ${play.code}`}
                              value={play.status}
                              disabled={isBusy}
                              onChange={(e) =>
                                void handleStatusChange(play, e.target.value as StrategyStatus)
                              }
                              className={`rounded-lg border px-2.5 py-1 text-[12px] font-medium outline-none focus-visible:ring-2 focus-visible:ring-[#D96343]/25 disabled:opacity-60 ${getStatusTone(
                                play.status,
                              )}`}
                            >
                              {STRATEGY_STATUS_ORDER.map((st) => (
                                <option key={st} value={st} className="bg-white text-[#2E2A25]">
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
          defaultCategory={activeTab === 'insights' ? 'grexa_analysis' : 'organic'}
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

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const cleanCode = form.code.trim().toUpperCase()
    if (!cleanCode) {
      setError('Enter a unique code (e.g. ORG-01 or MKT-01).')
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
      budget_tier: form.budget_tier.trim() || '₹0',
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

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={strategy ? `${strategy.code} ${strategy.title}` : 'Add Play'}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[#1F1C18]/25 backdrop-blur-[1px] transition-opacity"
        onClick={handleSafeClose}
        aria-hidden="true"
      />

      {/* Sheet */}
      <div className="relative z-10 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#EFEAE1] px-6 py-4">
          <span className="font-mono text-[12px] font-medium text-[#9B9388]">
            {isEditExisting && strategy ? strategy.code : 'New Play'}
          </span>
          <button
            type="button"
            onClick={handleSafeClose}
            aria-label="Close drawer"
            className="-mr-1.5 rounded-lg p-1.5 text-[#9B9388] transition-colors hover:bg-[#F4F2EC] hover:text-[#464038]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-6 sm:px-7">
          {mode === 'read' && strategy ? (
            <div className="space-y-6">
              <div>
                <h2 className="font-display text-[26px] font-medium leading-tight tracking-[-0.02em] text-[#1F1C18]">
                  {strategy.title}
                </h2>
                {strategy.summary && (
                  <p className="mt-2.5 max-w-[60ch] text-[15px] leading-[1.65] text-[#575046]">
                    {strategy.summary}
                  </p>
                )}
              </div>

              {/* 3 Quiet Inline Stats */}
              <div className="grid grid-cols-3 gap-4 border-y border-[#EFEAE1] py-4 text-[13px]">
                <div>
                  <p className="text-[#9B9388]">Budget</p>
                  <p className="mt-0.5 font-semibold text-[#1F1C18]">
                    {strategy.budget_tier || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#9B9388]">Impact</p>
                  <p className="mt-0.5 font-semibold text-[#1F1C18]">
                    {strategy.expected_impact || '—'}
                  </p>
                </div>
                <div>
                  <p className="text-[#9B9388]">KPI</p>
                  <p className="mt-0.5 font-semibold text-[#B54325]">
                    {strategy.kpi_target || '—'}
                  </p>
                </div>
              </div>

              {/* Formatted Notes */}
              <FormattedBrief text={strategy.details} />

              {strategy.source_url && (
                <a
                  href={safeExternalUrl(strategy.source_url)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#C35032] hover:underline"
                >
                  Open source
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
          ) : (
            <form id="growth-play-form" onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13.5px] text-rose-700"
                >
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="play-category"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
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
                    className="w-full rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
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
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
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
                    className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 font-mono text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  />
                </div>

                <div>
                  <label
                    htmlFor="play-status"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    Status
                  </label>
                  <select
                    id="play-status"
                    value={form.status}
                    onChange={(e) => update('status', e.target.value as StrategyStatus)}
                    className="w-full rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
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
                  className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                >
                  Title
                </label>
                <input
                  id="play-title"
                  required
                  value={form.title}
                  onChange={(e) => update('title', e.target.value)}
                  placeholder="e.g. Clinic WhatsApp referral loop"
                  className="w-full rounded-xl border border-[#E8E3DA] px-3.5 py-2 text-[14px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="play-summary"
                  className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                >
                  Summary
                </label>
                <textarea
                  id="play-summary"
                  rows={2}
                  value={form.summary}
                  onChange={(e) => update('summary', e.target.value)}
                  placeholder="One short line explaining what this does."
                  className="w-full rounded-xl border border-[#E8E3DA] px-3.5 py-2 text-[14px] leading-relaxed text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="play-budget"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    Budget
                  </label>
                  <input
                    id="play-budget"
                    value={form.budget_tier}
                    onChange={(e) => update('budget_tier', e.target.value)}
                    placeholder="₹0"
                    className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="play-impact"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    Impact
                  </label>
                  <input
                    id="play-impact"
                    value={form.expected_impact}
                    onChange={(e) => update('expected_impact', e.target.value)}
                    placeholder="5–10 demos/mo"
                    className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="play-kpi"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    KPI
                  </label>
                  <input
                    id="play-kpi"
                    value={form.kpi_target}
                    onChange={(e) => update('kpi_target', e.target.value)}
                    placeholder="3 demos/week"
                    className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="play-channel"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    Channel
                  </label>
                  <input
                    id="play-channel"
                    value={form.channel}
                    onChange={(e) => update('channel', e.target.value)}
                    placeholder="Instagram, WhatsApp…"
                    className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="play-priority"
                    className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                  >
                    Priority
                  </label>
                  <select
                    id="play-priority"
                    value={form.priority}
                    onChange={(e) => update('priority', e.target.value as Priority)}
                    className="w-full rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                  >
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="play-source"
                  className="mb-1 block text-[12.5px] font-medium text-[#575046]"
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
                  className="w-full rounded-xl border border-[#E8E3DA] px-3 py-2 text-[13.5px] text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                />
              </div>

              <div>
                <label
                  htmlFor="play-details"
                  className="mb-1 block text-[12.5px] font-medium text-[#575046]"
                >
                  Notes
                </label>
                <textarea
                  id="play-details"
                  rows={8}
                  value={form.details}
                  onChange={(e) => update('details', e.target.value)}
                  placeholder={'- Step one\n- Step two'}
                  className="w-full rounded-xl border border-[#E8E3DA] px-3.5 py-2.5 text-[14px] leading-relaxed text-[#1F1C18] outline-none focus-visible:border-[#D96343] focus-visible:ring-2 focus-visible:ring-[#D96343]/20"
                />
              </div>

              {isEditExisting && strategy && (
                <div className="border-t border-[#EFEAE1] pt-3">
                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[13px] font-medium text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Delete play
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-[13px]">
                      <span className="font-medium text-rose-800">Delete {strategy.code}?</span>
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => void handleConfirmDelete()}
                        className="rounded-lg bg-rose-600 px-3 py-1 font-medium text-white hover:bg-rose-700 disabled:opacity-60"
                      >
                        {deleting ? 'Deleting…' : 'Delete'}
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-lg px-2 py-1 font-medium text-[#575046] hover:bg-white"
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

        {/* Bottom Action Bar */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[#EFEAE1] bg-[#FAF9F6]/70 px-6 py-3.5">
          {mode === 'read' && strategy ? (
            <button
              type="button"
              onClick={() => setMode('edit')}
              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13.5px] font-semibold"
            >
              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
              Edit
            </button>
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
                className="rounded-xl border border-[#E8E3DA] bg-white px-4 py-2 text-[13.5px] font-medium text-[#464038] hover:bg-[#FAF9F6]"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="growth-play-form"
                disabled={saving}
                className="btn-accent rounded-xl px-4 py-2 text-[13.5px] font-semibold disabled:opacity-60"
              >
                {saving ? 'Saving…' : isEditExisting ? 'Save' : 'Add Play'}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
