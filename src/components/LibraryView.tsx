import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  Plus,
  Search,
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

  const itemNoun = stream === 'organic' ? 'script' : 'ad'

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
  const isFiltering = Boolean(query.trim()) || statusFilter !== 'all'

  return (
    <div className="space-y-6">
      {/* Clean Single-Row Search & Status Filter */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B9388]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search scripts, problems, or features..."
            className="w-full rounded-xl border border-[#E8E3DA] bg-white py-2.5 pl-10 pr-4 text-[14px] text-[#1F1C18] placeholder:text-[#9B9388] shadow-[0_1px_2px_rgba(31,28,24,0.03)] outline-none transition focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value as 'all' | ContentStatus)}
          aria-label="Filter by status"
          className="shrink-0 rounded-xl border border-[#E8E3DA] bg-white px-3.5 py-2.5 text-[14px] font-medium text-[#464038] shadow-[0_1px_2px_rgba(31,28,24,0.03)] outline-none transition focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15 sm:w-48"
        >
          <option value="all">All statuses</option>
          {STATUS_ORDER.map((st) => (
            <option key={st} value={st}>
              {STATUS_META[st].label}
            </option>
          ))}
        </select>
      </div>

      {/* Empty Series State */}
      {streamSeries.length === 0 ? (
        <div className="surface-card p-12 text-center">
          <h3 className="font-display text-[22px] font-medium text-[#1F1C18]">
            No {stream === 'organic' ? 'organic series' : 'ad campaigns'} yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-[#6E675D]">
            Create your first {stream === 'organic' ? 'series' : 'campaign'} to start writing.
          </p>
          <button
            type="button"
            onClick={onNewSeries}
            className="btn-accent mt-5 inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold"
          >
            <Plus className="h-4 w-4" />
            New {stream === 'organic' ? 'Series' : 'Campaign'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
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
            const accent = s.accent_color || (stream === 'organic' ? '#D96343' : '#D97706')

            return (
              <section key={s.id} className="surface-card overflow-hidden">
                {/* Crisp Series Accordion Header */}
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
                  className="group/header flex cursor-pointer items-center justify-between gap-4 bg-[#FAF9F6] px-5 py-4 transition-colors hover:bg-[#F4F2EC]/80 sm:px-6"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="shrink-0 text-[#9B9388] transition-colors group-hover/header:text-[#464038]">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <CodeBadge code={s.code} stream={s.stream} kind={s.kind} />
                    <h2 className="truncate font-display text-[19px] font-medium tracking-[-0.015em] text-[#1F1C18] sm:text-[20px]">
                      {s.title}
                    </h2>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-3 sm:gap-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="hidden items-center gap-2.5 md:flex">
                      <span className="text-[12.5px] font-medium text-[#6E675D] tabular-nums">
                        {totalInSeries} {totalInSeries === 1 ? itemNoun : `${itemNoun}s`}
                      </span>
                      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-[#E8E3DA]">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${pct}%`, backgroundColor: accent }}
                        />
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onNewContent(s)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E3DDD2] bg-white px-3 py-1.5 text-[12.5px] font-semibold text-[#1F1C18] transition-colors hover:border-[#D96343] hover:bg-[#D96343] hover:text-white"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add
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
                      className="rounded-lg p-1.5 text-[#9B9388] transition-all hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:focus:opacity-100 sm:group-hover/header:opacity-100"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Airy Script Rows */}
                {isOpen && (
                  <div className="border-t border-[#EFEAE1]">
                    {list.length === 0 ? (
                      <div className="px-6 py-9 text-center">
                        <p className="text-[13.5px] text-[#6E675D]">No {itemNoun}s yet.</p>
                        <button
                          type="button"
                          onClick={() => onNewContent(s)}
                          className="mt-2.5 inline-flex items-center gap-1 text-[13px] font-semibold text-[#D96343] hover:underline"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add first {itemNoun}
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#EFEAE1]">
                        {list.map((item) => {
                          const hasProblem = Boolean((item.problem_solved || '').trim())
                          const hasFeature = Boolean((item.apoinza_feature || '').trim())
                          const hasHook = Boolean((item.hook || '').trim())

                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onOpenItem(item)}
                              className="group flex w-full items-start gap-4 px-5 py-4.5 text-left transition-colors hover:bg-[#FAF9F6] sm:items-center sm:px-6"
                            >
                              <div className="shrink-0 pt-0.5 sm:pt-0">
                                <CodeBadge code={item.code} stream={item.stream} />
                              </div>

                              <div className="min-w-0 flex-1 space-y-1">
                                <p className="truncate font-display text-[17.5px] font-medium leading-snug tracking-[-0.01em] text-[#1F1C18] transition-colors group-hover:text-[#D96343]">
                                  {item.title}
                                </p>

                                {hasProblem && (
                                  <p className="truncate text-[12.5px] leading-snug text-[#575046]">
                                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-rose-400 align-middle" />
                                    <span className="font-medium text-[#9B9388]">Problem:</span>{' '}
                                    {item.problem_solved}
                                  </p>
                                )}

                                {hasFeature && (
                                  <p className="truncate text-[12.5px] leading-snug text-[#B54325]">
                                    <span className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-[#D96343] align-middle" />
                                    <span className="font-medium text-[#D96343]/85">Feature:</span>{' '}
                                    {item.apoinza_feature}
                                  </p>
                                )}

                                {!hasProblem && !hasFeature && hasHook && (
                                  <p className="truncate text-[13px] italic leading-snug text-[#6E675D]">
                                    &ldquo;{item.hook}&rdquo;
                                  </p>
                                )}
                              </div>

                              <div className="flex shrink-0 items-center gap-3 self-center">
                                <StatusBadge status={item.status} />
                                <span className="hidden w-9 text-right font-mono text-[11.5px] font-medium text-[#9B9388] tabular-nums md:inline">
                                  {item.duration_sec ? `${item.duration_sec}s` : '—'}
                                </span>
                                <ChevronRight className="h-4 w-4 text-[#C9C1B5] transition-transform group-hover:translate-x-0.5 group-hover:text-[#D96343]" />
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
            <div className="surface-card p-10 text-center">
              <p className="font-display text-[19px] font-medium text-[#1F1C18]">No matching scripts</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('all')
                }}
                className="mt-3 rounded-xl border border-[#E8E3DA] bg-[#FAF9F6] px-4 py-2 text-[12.5px] font-semibold text-[#464038] transition-colors hover:bg-[#EFEAE1]"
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
