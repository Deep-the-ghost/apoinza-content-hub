import { useMemo, useState } from 'react'
import {
  ExternalLink,
  Eye,
  Film,
  FolderPlus,
  Megaphone,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react'
import type {
  ContentItem,
  ContentStatus,
  ContentStream,
  Profile,
  Series,
} from '../types/database'
import {
  STATUS_META,
  STATUS_ORDER,
  formatINR,
  formatNumber,
  formatRelativeTime,
  getEngagementRate,
  safeExternalUrl,
} from '../lib/format'
import { Avatar, CodeBadge, StatusBadge } from './Badge'

export function LibraryView({
  stream,
  series,
  items,
  noteCounts,
  profiles,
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

  const [selectedSeriesId, setSelectedSeriesId] = useState<string>('all')
  const [statusFilter, setStatusFilter] = useState<'all' | ContentStatus>('all')
  const [query, setQuery] = useState('')

  const activeSeries =
    selectedSeriesId === 'all'
      ? null
      : streamSeries.find((s) => s.id === selectedSeriesId) || null

  const streamItems = useMemo(
    () => items.filter((i) => i.stream === stream),
    [items, stream],
  )
  const reviewCount = useMemo(
    () => streamItems.filter((i) => i.status === 'review').length,
    [streamItems],
  )

  const filteredItems = useMemo(() => {
    const q = query.trim().toLowerCase()
    return streamItems
      .filter((i) => (activeSeries ? i.series_id === activeSeries.id : true))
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
  }, [streamItems, activeSeries, statusFilter, query])

  const streamLabel = stream === 'organic' ? 'Organic Series' : 'Paid Ads & Specials'
  const itemLabel = stream === 'organic' ? 'Episode' : 'Ad Creative'

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Left pane: Series / Campaigns */}
      <div className="space-y-3 lg:col-span-4 xl:col-span-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">{streamLabel}</h2>
          <button
            onClick={onNewSeries}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            New
          </button>
        </div>

        <button
          onClick={() => setSelectedSeriesId('all')}
          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-3 text-left transition ${
            selectedSeriesId === 'all'
              ? 'border-teal-600 bg-teal-50/70 text-teal-900'
              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
          }`}
        >
          <span className="flex items-center gap-2 text-xs font-semibold">
            {stream === 'organic' ? (
              <Film className="h-4 w-4 text-teal-700" />
            ) : (
              <Megaphone className="h-4 w-4 text-amber-600" />
            )}
            All {stream === 'organic' ? 'Episodes' : 'Ads & Specials'}
          </span>
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600 tabular-nums">
            {items.filter((i) => i.stream === stream).length}
          </span>
        </button>

        <div className="space-y-2">
          {streamSeries.map((s) => {
            const sItems = items.filter((i) => i.series_id === s.id)
            const sViews = sItems.reduce((sum, i) => sum + Number(i.views || 0), 0)
            const isActive = activeSeries?.id === s.id
            return (
              <div
                key={s.id}
                onClick={() => setSelectedSeriesId(s.id)}
                className={`group cursor-pointer rounded-xl border p-3.5 transition ${
                  isActive
                    ? 'border-teal-600 bg-teal-50/60 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <CodeBadge code={s.code} stream={s.stream} kind={s.kind} />
                    {s.kind === 'special_ad' && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-rose-700">
                        <Sparkles className="h-3 w-3" />
                        Special
                      </span>
                    )}
                  </div>
                  <button
                    title="Delete series"
                    onClick={(e) => {
                      e.stopPropagation()
                      if (
                        window.confirm(
                          `Delete "${s.code} — ${s.title}" and all its ${sItems.length} items?`,
                        )
                      ) {
                        onDeleteSeries(s)
                        if (selectedSeriesId === s.id) setSelectedSeriesId('all')
                      }
                    }}
                    className="rounded-md p-1 text-slate-400 opacity-60 transition hover:bg-rose-50 hover:text-rose-600 sm:opacity-0 sm:group-hover:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">{s.title}</p>
                {s.description && (
                  <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                    {s.description}
                  </p>
                )}
                <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-500 tabular-nums">
                  <span>
                    {sItems.length} {sItems.length === 1 ? 'item' : 'items'}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="h-3 w-3" />
                    {formatNumber(sViews)}
                  </span>
                </div>
              </div>
            )
          })}
          {streamSeries.length === 0 && (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              No {stream === 'organic' ? 'series' : 'ad campaigns'} yet. Click &ldquo;New&rdquo; to
              start sequentially!
            </div>
          )}
        </div>
      </div>

      {/* Right pane: Sequential Episodes / Ad Variants */}
      <div className="space-y-4 lg:col-span-8 xl:col-span-9">
        <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              {activeSeries
                ? `${activeSeries.code} — ${activeSeries.title}`
                : stream === 'organic'
                  ? 'All Organic Episodes'
                  : 'All Paid Ads & Special Creatives'}
            </h3>
            <p className="text-xs text-slate-500">
              {activeSeries?.goal ||
                (stream === 'organic'
                  ? 'Sequential series & episodes designed to grow Apoinza organically.'
                  : 'Track ad hooks, A/B variants, ad spend (₹), leads, and post-mortems.')}
            </p>
          </div>
          <button
            onClick={() => {
              const target = activeSeries || streamSeries[0]
              if (target) onNewContent(target)
              else onNewSeries()
            }}
            className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition ${
              stream === 'inorganic'
                ? 'bg-amber-600 hover:bg-amber-700'
                : 'bg-teal-700 hover:bg-teal-800'
            }`}
          >
            <Plus className="h-3.5 w-3.5" />
            New {itemLabel}
          </button>
        </div>

        {/* Filter bar */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={`Search by code (e.g. ${stream === 'organic' ? 'S01-E01' : 'AD01-V1'}), title, hook...`}
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          {reviewCount > 0 && (
            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) => (prev === 'review' ? 'all' : 'review'))
              }
              className={`shrink-0 rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                statusFilter === 'review'
                  ? 'border-amber-500 bg-amber-100 text-amber-900'
                  : 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100'
              }`}
            >
              Needs Review ({reviewCount})
            </button>
          )}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ContentStatus)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none focus:border-teal-600"
          >
            <option value="all">All Statuses</option>
            {STATUS_ORDER.map((st) => (
              <option key={st} value={st}>
                {STATUS_META[st].label}
              </option>
            ))}
          </select>
        </div>

        {/* Episode / Ad Cards */}
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const updater = profiles.find((p) => p.id === item.updated_by)
            const notesCount = noteCounts[item.id] || 0
            return (
              <div
                key={item.id}
                onClick={() => onOpenItem(item)}
                className="cursor-pointer rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-teal-300 hover:shadow-sm sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <CodeBadge code={item.code} stream={item.stream} />
                      <StatusBadge status={item.status} />
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.platform}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {item.target_specialty}
                      </span>
                    </div>

                    <h4 className="text-base font-semibold text-slate-900">{item.title}</h4>
                    {item.hook && (
                      <p className="text-xs text-slate-600">
                        <span className="font-semibold text-slate-700">Hook:</span> {item.hook}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-500">
                      <span className="inline-flex items-center gap-1.5">
                        <Avatar profile={updater} name={updater?.full_name || 'Team'} size="xs" />
                        Updated {formatRelativeTime(item.updated_at)}
                      </span>
                      {notesCount > 0 && (
                        <span className="inline-flex items-center gap-1 font-medium text-teal-700">
                          <MessageSquare className="h-3 w-3" />
                          {notesCount} {notesCount === 1 ? 'note' : 'notes'}
                        </span>
                      )}
                      {item.video_url && (
                        <a
                          href={safeExternalUrl(item.video_url)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 font-medium text-sky-700 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                          Watch link
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right metrics summary */}
                  <div className="flex shrink-0 items-center gap-4 border-t border-slate-100 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-slate-400">Views</p>
                      <p className="text-sm font-bold text-slate-900 tabular-nums">
                        {formatNumber(item.views)}
                      </p>
                    </div>
                    <div className="text-left sm:text-right">
                      <p className="text-[11px] text-slate-400">Eng.</p>
                      <p className="text-sm font-semibold text-slate-700 tabular-nums">
                        {getEngagementRate(item)}%
                      </p>
                    </div>
                    {stream === 'inorganic' ? (
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-slate-400">Spend</p>
                        <p className="text-sm font-semibold text-amber-700 tabular-nums">
                          {formatINR(item.ad_spend_inr)}
                        </p>
                      </div>
                    ) : (
                      <div className="text-left sm:text-right">
                        <p className="text-[11px] text-slate-400">Leads</p>
                        <p className="text-sm font-semibold text-emerald-700 tabular-nums">
                          {formatNumber(item.leads)}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )
          })}

          {filteredItems.length === 0 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
              {streamItems.length === 0 && !query.trim() && statusFilter === 'all' ? (
                <>
                  <p className="text-sm font-semibold text-slate-800">
                    No {stream === 'organic' ? 'organic episodes' : 'paid ads'} yet
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {streamSeries.length === 0
                      ? `Create your first ${stream === 'organic' ? 'series' : 'ad campaign'} to start adding scripts.`
                      : `Add your first ${itemLabel.toLowerCase()} inside ${activeSeries ? activeSeries.code : streamSeries[0].code}.`}
                  </p>
                  <button
                    onClick={() => {
                      const target = activeSeries || streamSeries[0]
                      if (target) onNewContent(target)
                      else onNewSeries()
                    }}
                    className={`mt-4 inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white shadow-sm transition ${
                      stream === 'inorganic'
                        ? 'bg-amber-600 hover:bg-amber-700'
                        : 'bg-teal-700 hover:bg-teal-800'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    {streamSeries.length === 0
                      ? `Create ${stream === 'organic' ? 'Series' : 'Ad Campaign'}`
                      : `New ${itemLabel}`}
                  </button>
                </>
              ) : (
                <>
                  <p className="text-sm font-medium text-slate-700">No matching items found.</p>
                  <p className="mt-1 text-xs text-slate-500">
                    Try clearing your search or status filter.
                  </p>
                  <button
                    onClick={() => {
                      setQuery('')
                      setStatusFilter('all')
                      setSelectedSeriesId('all')
                    }}
                    className="mt-3 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Clear filters
                  </button>
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
