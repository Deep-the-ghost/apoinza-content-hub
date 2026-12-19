import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Layers,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Target,
  Trash2,
} from 'lucide-react'
import type {
  ContentItem,
  ContentStatus,
  ContentStream,
  Profile,
  Series,
} from '../types/database'
import { STATUS_META, STATUS_ORDER } from '../lib/format'
import { CodeBadge, StatusBadge } from './Badge'

export function LibraryView({
  stream,
  series,
  items,
  noteCounts,
  onOpenItem,
  onNewSeries,
  onNewContent,
  onDeleteSeries,
}: {
  stream: ContentStream
  series: Series[]
  items: ContentItem[]
  noteCounts: Record<string, number>
  profiles: Profile[]
  onOpenItem: (item: ContentItem) => void
  onNewSeries: () => void
  onNewContent: (series: Series) => void
  onDeleteSeries: (series: Series) => Promise<void>
}) {
  const streamSeries = useMemo(
    () =>
      series
        .filter((s) => s.stream === stream)
        .sort((a, b) => a.kind.localeCompare(b.kind) || a.seq_number - b.seq_number),
    [series, stream],
  )

  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({})
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all')
  const [query, setQuery] = useState('')

  const itemLabel = stream === 'organic' ? 'Episode' : 'Ad Variant'

  const filteredBySeries = useMemo(() => {
    const q = query.trim().toLowerCase()
    const map: Record<string, ContentItem[]> = {}
    for (const s of streamSeries) {
      map[s.id] = items
        .filter((i) => i.series_id === s.id)
        .filter((i) => (statusFilter === 'all' ? true : i.status === statusFilter))
        .filter((i) => {
          if (!q) return true
          return (
            i.code.toLowerCase().includes(q) ||
            i.title.toLowerCase().includes(q) ||
            i.hook.toLowerCase().includes(q) ||
            (i.problem_solved || '').toLowerCase().includes(q) ||
            (i.apoinza_feature || '').toLowerCase().includes(q) ||
            i.target_specialty.toLowerCase().includes(q)
          )
        })
        .sort((a, b) => a.code.localeCompare(b.code))
    }
    return map
  }, [streamSeries, items, statusFilter, query])

  const totalMatching = Object.values(filteredBySeries).reduce((sum, arr) => sum + arr.length, 0)
  const streamItemCount = items.filter((i) => i.stream === stream).length
  const reviewCount = items.filter((i) => i.stream === stream && i.status === 'review').length
  const readyCount = items.filter(
    (i) =>
      i.stream === stream &&
      ['approved', 'production', 'published', 'analyzing'].includes(i.status),
  ).length
  const isFiltering = Boolean(query.trim()) || statusFilter !== 'all'

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-[0_1px_3px_rgba(15,23,42,0.05),0_8px_24px_-12px_rgba(15,23,42,0.06)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 text-[14px] font-semibold text-[#0F172A]">
            <Layers className="h-4 w-4 text-[#0F766E]" />
            <span className="tabular-nums">
              {streamSeries.length} {stream === 'organic' ? 'series' : streamSeries.length === 1 ? 'campaign' : 'campaigns'}
            </span>
          </div>
          <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
          <span className="text-[13.5px] text-slate-600 tabular-nums">
            {streamItemCount} {stream === 'organic' ? 'scripts' : 'ad variants'}
          </span>
          {readyCount > 0 && (
            <>
              <span className="h-4 w-px bg-slate-200" aria-hidden="true" />
              <span className="text-[13px] font-medium text-[#0F766E] tabular-nums">
                {readyCount} approved or live
              </span>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {reviewCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'review' ? 'all' : 'review'))
              }
              className={`rounded-xl px-3 py-2 text-xs font-semibold transition-all ${
                statusFilter === 'review'
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              In review ({reviewCount})
            </button>
          )}
          <div className="relative min-w-[230px] flex-1 sm:w-72 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, problem, feature..."
              className="w-full rounded-xl bg-[#F4F3EF] py-2 pl-9 pr-3 text-[13px] text-[#0F172A] placeholder:text-slate-400 outline-none transition focus:bg-white focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ContentStatus)}
            aria-label="Filter by status"
            className="rounded-xl bg-[#F4F3EF] px-3 py-2 text-[13px] font-medium text-slate-700 outline-none transition focus:bg-white focus:ring-2 focus:ring-teal-600/20"
          >
            <option value="all">All statuses</option>
            {STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {STATUS_META[st].label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Empty Series State */}
      {streamSeries.length === 0 ? (
        <div className="surface-card p-14 text-center">
          <h3 className="text-lg font-bold tracking-[-0.02em] text-[#0F172A]">
            No {stream === 'organic' ? 'organic series' : 'ad campaigns'} yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">
            Create your first {stream === 'organic' ? 'series' : 'campaign'} to start organizing
            scripts sequentially.
          </p>
          <button
            onClick={onNewSeries}
            className="mt-6 inline-flex items-center gap-1.5 rounded-xl bg-[#0F766E] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D9488]"
          >
            <Plus className="h-4 w-4" />
            Create {stream === 'organic' ? 'Series' : 'Ad Campaign'}
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {streamSeries.map((s) => {
            const list = filteredBySeries[s.id] || []
            if (isFiltering && list.length === 0) return null
            const isOpen = isFiltering ? true : !collapsed[s.id]
            const seriesAll = items.filter((i) => i.series_id === s.id)
            const totalInSeries = seriesAll.length
            const doneInSeries = seriesAll.filter((i) =>
              ['approved', 'production', 'published', 'analyzing'].includes(i.status),
            ).length
            const pct = totalInSeries > 0 ? Math.round((doneInSeries / totalInSeries) * 100) : 0
            const accent = s.accent_color || (stream === 'organic' ? '#0F766E' : '#D97706')

            return (
              <section key={s.id} className="surface-card overflow-hidden">
                {/* Rich Series Header with Accent Bar & Progress */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => setCollapsed((prev) => ({ ...prev, [s.id]: !prev[s.id] }))}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      setCollapsed((prev) => ({ ...prev, [s.id]: !prev[s.id] }))
                    }
                  }}
                  style={{ borderLeft: `4px solid ${accent}` }}
                  className="flex cursor-pointer flex-col gap-4 bg-[#FAFAF8] px-6 py-5 transition-colors hover:bg-[#F4F3EF]/80 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex min-w-0 items-start gap-3 sm:items-center">
                    <span className="mt-1 rounded-lg bg-white p-1 text-slate-500 shadow-[0_1px_2px_rgba(15,23,42,0.06)] sm:mt-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CodeBadge code={s.code} stream={s.stream} kind={s.kind} />
                        <h2 className="text-[17px] font-bold tracking-[-0.02em] text-[#0F172A]">
                          {s.title}
                        </h2>
                      </div>
                      {s.description && (
                        <p className="mt-1 line-clamp-1 text-[13px] text-slate-500">
                          {s.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 flex-wrap items-center gap-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="hidden items-center gap-2.5 md:flex">
                      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-slate-200/80">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: accent }}
                        />
                      </div>
                      <span className="text-[12px] font-semibold text-slate-600 tabular-nums">
                        {doneInSeries}/{totalInSeries} ready
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onNewContent(s)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.07)] transition-all hover:bg-[#0F766E] hover:text-white"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        <span>{itemLabel}</span>
                      </button>
                      <button
                        type="button"
                        title="Delete series"
                        aria-label={`Delete ${s.title}`}
                        onClick={() => {
                          if (
                            window.confirm(
                              `Delete "${s.code} — ${s.title}" and all its ${totalInSeries} items?`,
                            )
                          ) {
                            void onDeleteSeries(s)
                          }
                        }}
                        className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Spacious Episode Rows with Problem -> Feature Metadata Strip */}
                {isOpen && (
                  <div className="border-t border-slate-900/[0.06]">
                    {list.length === 0 ? (
                      <div className="px-6 py-10 text-center">
                        <p className="text-sm font-medium text-slate-500">
                          No {itemLabel.toLowerCase()}s in this series yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => onNewContent(s)}
                          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#0F766E] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add first {itemLabel.toLowerCase()}
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-slate-900/[0.06]">
                        {list.map((item) => {
                          const notesCount = noteCounts[item.id] || 0
                          const hasProblem = Boolean((item.problem_solved || '').trim())
                          const hasFeature = Boolean((item.apoinza_feature || '').trim())

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onOpenItem(item)}
                              className="group grid w-full grid-cols-1 gap-3.5 px-6 py-5 text-left transition-colors hover:bg-[#F7F6F3] md:grid-cols-[100px_minmax(0,1fr)_auto_60px] md:items-start md:gap-5"
                            >
                              <div className="flex items-center justify-between md:block md:pt-0.5">
                                <CodeBadge code={item.code} stream={item.stream} />
                                <div className="md:hidden">
                                  <StatusBadge status={item.status} />
                                </div>
                              </div>

                              <div className="min-w-0 space-y-2">
                                <div className="flex items-center gap-2.5">
                                  <p className="truncate text-[15px] font-semibold tracking-[-0.01em] text-[#0F172A] transition-colors group-hover:text-[#0F766E]">
                                    {item.title}
                                  </p>
                                  {notesCount > 0 && (
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-500">
                                      <MessageSquare className="h-3 w-3" />
                                      {notesCount}
                                    </span>
                                  )}
                                </div>

                                {(hasProblem || hasFeature) && (
                                  <div className="flex flex-col gap-1.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-2.5">
                                    {hasProblem && (
                                      <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-rose-50/90 px-2.5 py-1 text-[12px] leading-snug text-rose-900">
                                        <Target className="h-3.5 w-3.5 shrink-0 text-rose-600" />
                                        <span className="shrink-0 font-semibold text-rose-700">
                                          Problem:
                                        </span>
                                        <span className="truncate font-medium">
                                          {item.problem_solved}
                                        </span>
                                      </span>
                                    )}
                                    {hasFeature && (
                                      <span className="inline-flex max-w-full items-center gap-1.5 rounded-lg bg-teal-50/90 px-2.5 py-1 text-[12px] leading-snug text-teal-950">
                                        <Sparkles className="h-3.5 w-3.5 shrink-0 text-teal-600" />
                                        <span className="shrink-0 font-semibold text-teal-700">
                                          Feature:
                                        </span>
                                        <span className="truncate font-medium">
                                          {item.apoinza_feature}
                                        </span>
                                      </span>
                                    )}
                                  </div>
                                )}

                                {item.hook && (
                                  <p className="line-clamp-1 text-[13px] text-slate-500">
                                    {item.hook}
                                  </p>
                                )}
                              </div>

                              <div className="hidden md:block md:pt-0.5">
                                <StatusBadge status={item.status} />
                              </div>

                              <div className="hidden text-right text-xs font-medium text-slate-400 tabular-nums md:block md:pt-1">
                                {item.duration_sec ? `${item.duration_sec}s` : '—'}
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                )}
              </section>
            )
          })}

          {isFiltering && totalMatching === 0 && (
            <div className="surface-card p-12 text-center">
              <p className="text-[15px] font-semibold text-[#0F172A]">No matching scripts found.</p>
              <p className="mt-1 text-sm text-slate-500">
                Try clearing your search or status filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('all')
                }}
                className="mt-4 rounded-xl bg-[#F4F3EF] px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-200/70"
              >
                Clear filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
