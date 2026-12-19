import { useMemo, useState } from 'react'
import {
  ChevronDown,
  ChevronRight,
  MessageSquare,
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
  const isFiltering = Boolean(query.trim()) || statusFilter !== 'all'

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm leading-relaxed text-stone-500">
            {stream === 'organic'
              ? `${streamSeries.length} series, ${streamItemCount} episodes. Expand any series to browse or edit scripts.`
              : `${streamSeries.length} campaign${streamSeries.length === 1 ? '' : 's'}, ${streamItemCount} creative variant${streamItemCount === 1 ? '' : 's'}.`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {reviewCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'review' ? 'all' : 'review'))
              }
              className={`rounded-xl border px-3 py-2 text-xs font-medium transition-colors ${
                statusFilter === 'review'
                  ? 'border-amber-300 bg-amber-50 text-amber-800'
                  : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50'
              }`}
            >
              In review ({reviewCount})
            </button>
          )}
          <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search code, title, hook...`}
              className="w-full rounded-xl border border-stone-200/90 bg-white py-2 pl-9 pr-3 text-[13px] text-stone-900 placeholder:text-stone-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ContentStatus)}
            aria-label="Filter by status"
            className="rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-[13px] font-medium text-stone-700 outline-none focus:border-teal-600"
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
        <div className="surface-card p-12 text-center">
          <h3 className="text-base font-semibold text-stone-900">
            No {stream === 'organic' ? 'organic series' : 'ad campaigns'} yet
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-stone-500">
            Create your first {stream === 'organic' ? 'series' : 'campaign'} to start organizing
            scripts sequentially.
          </p>
          <button
            onClick={onNewSeries}
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-teal-800"
          >
            <Plus className="h-4 w-4" />
            Create {stream === 'organic' ? 'Series' : 'Ad Campaign'}
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {streamSeries.map((s) => {
            const list = filteredBySeries[s.id] || []
            if (isFiltering && list.length === 0) return null
            const isOpen = isFiltering ? true : !collapsed[s.id]
            const totalInSeries = items.filter((i) => i.series_id === s.id).length

            return (
              <section key={s.id} className="surface-card overflow-hidden">
                {/* Accordion Header */}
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
                  className="flex cursor-pointer items-start justify-between gap-4 px-6 py-5 transition-colors hover:bg-stone-50/70 sm:items-center"
                >
                  <div className="flex min-w-0 items-start gap-3 sm:items-center">
                    <span className="mt-0.5 text-stone-400 sm:mt-0">
                      {isOpen ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronRight className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <CodeBadge code={s.code} stream={s.stream} kind={s.kind} />
                        <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
                          {s.title}
                        </h2>
                        <span className="text-xs text-stone-400 tabular-nums">
                          {totalInSeries} {totalInSeries === 1 ? 'item' : 'items'}
                        </span>
                      </div>
                      {s.description && (
                        <p className="mt-1 line-clamp-1 text-[13px] text-stone-500">
                          {s.description}
                        </p>
                      )}
                    </div>
                  </div>

                  <div
                    className="flex shrink-0 items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onNewContent(s)}
                      className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-700 transition-colors hover:border-teal-300 hover:text-teal-800"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{itemLabel}</span>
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
                      className="rounded-xl p-1.5 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Clean Episode Rows */}
                {isOpen && (
                  <div className="border-t border-stone-100">
                    {list.length === 0 ? (
                      <div className="px-6 py-8 text-center">
                        <p className="text-sm text-stone-500">
                          No {itemLabel.toLowerCase()}s in this series yet.
                        </p>
                        <button
                          type="button"
                          onClick={() => onNewContent(s)}
                          className="mt-3 inline-flex items-center gap-1.5 text-[13px] font-medium text-teal-700 hover:text-teal-800"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add first {itemLabel.toLowerCase()}
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-stone-100">
                        {list.map((item) => {
                          const notesCount = noteCounts[item.id] || 0
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onOpenItem(item)}
                              className="grid w-full grid-cols-1 gap-3 px-6 py-4 text-left transition-colors hover:bg-stone-50/80 md:grid-cols-[96px_minmax(0,1fr)_auto_64px] md:items-center md:gap-5"
                            >
                              <div className="flex items-center justify-between md:block">
                                <CodeBadge code={item.code} stream={item.stream} />
                                <div className="md:hidden">
                                  <StatusBadge status={item.status} />
                                </div>
                              </div>

                              <div className="min-w-0">
                                <div className="flex items-center gap-2">
                                  <p className="truncate text-sm font-medium text-stone-900">
                                    {item.title}
                                  </p>
                                  {notesCount > 0 && (
                                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-stone-400">
                                      <MessageSquare className="h-3 w-3" />
                                      {notesCount}
                                    </span>
                                  )}
                                </div>
                                {item.hook && (
                                  <p className="mt-0.5 truncate text-[13px] text-stone-500">
                                    {item.hook}
                                  </p>
                                )}
                              </div>

                              <div className="hidden md:block">
                                <StatusBadge status={item.status} />
                              </div>

                              <div className="hidden text-right text-xs text-stone-400 tabular-nums md:block">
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
            <div className="surface-card p-10 text-center">
              <p className="text-sm font-medium text-stone-700">No matching scripts found.</p>
              <p className="mt-1 text-xs text-stone-500">Try clearing your search or status filter.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery('')
                  setStatusFilter('all')
                }}
                className="mt-4 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50"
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
