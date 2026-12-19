import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  ArrowUpRight,
  Compass,
  Eye,
  Film,
  Lightbulb,
  Megaphone,
  Pencil,
  Plus,
  Target,
  TrendingUp,
  Users,
} from 'lucide-react'
import type {
  ActivityLog,
  ContentItem,
  ContentStream,
  GrowthStrategy,
  Influencer,
  NorthStarSettings,
  Profile,
  QuickIdea,
  Series,
} from '../types/database'
import {
  STATUS_META,
  STATUS_ORDER,
  formatNumber,
  formatRelativeTime,
  getEngagementRate,
} from '../lib/format'
import { Avatar, CodeBadge, StatusBadge } from './Badge'

export function OverviewView({
  series,
  items,
  ideas,
  influencers,
  strategies,
  activity,
  profiles,
  northStar,
  onSaveNorthStar,
  onOpenItem,
  onNavigate,
  onOpenQuickIdea,
  onNewSeries,
}: {
  series: Series[]
  items: ContentItem[]
  ideas: QuickIdea[]
  influencers: Influencer[]
  strategies: GrowthStrategy[]
  activity: ActivityLog[]
  profiles: Profile[]
  northStar: NorthStarSettings
  onSaveNorthStar: (next: NorthStarSettings) => Promise<void>
  onOpenItem: (item: ContentItem) => void
  onNavigate: (tab: string) => void
  onOpenQuickIdea: () => void
  onNewSeries: (stream: ContentStream) => void
}) {
  const [editingGoal, setEditingGoal] = useState(false)
  const [draftClinics, setDraftClinics] = useState(northStar.current_clinics)

  const stats = useMemo(() => {
    const organicItems = items.filter((i) => i.stream === 'organic')
    const inorganicItems = items.filter((i) => i.stream === 'inorganic')
    const organicViews = organicItems.reduce((s, i) => s + Number(i.views || 0), 0)
    const paidViews = inorganicItems.reduce((s, i) => s + Number(i.views || 0), 0)
    const totalLeads = items.reduce((s, i) => s + Number(i.leads || 0), 0)
    const publishedCount = items.filter(
      (i) => i.status === 'published' || i.status === 'analyzing',
    ).length
    const reviewCount = items.filter((i) => i.status === 'review').length
    const inboxIdeas = ideas.filter((i) => i.status === 'inbox').length

    return {
      organicViews,
      paidViews,
      totalViews: organicViews + paidViews,
      totalLeads,
      publishedCount,
      reviewCount,
      inboxIdeas,
      organicCount: organicItems.length,
      inorganicCount: inorganicItems.length,
    }
  }, [items, ideas])

  const seriesChartData = useMemo(() => {
    return series.map((s) => {
      const sItems = items.filter((i) => i.series_id === s.id)
      const views = sItems.reduce((sum, i) => sum + Number(i.views || 0), 0)
      return {
        code: s.code,
        title: s.title,
        views,
        episodes: sItems.length,
        stream: s.stream,
      }
    })
  }, [series, items])

  const pipelineCounts = useMemo(() => {
    return STATUS_ORDER.filter((st) => st !== 'archived').map((st) => ({
      status: st,
      label: STATUS_META[st].label,
      dot: STATUS_META[st].dot,
      count: items.filter((i) => i.status === st).length,
    }))
  }, [items])

  const topPerformers = useMemo(() => {
    return [...items]
      .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
      .slice(0, 5)
  }, [items])

  const progressPct = Math.min(
    100,
    Math.round((northStar.current_clinics / Math.max(1, northStar.target_clinics)) * 100),
  )

  return (
    <div className="space-y-6">
      {/* North Star Banner */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-teal-700">
              <Target className="h-3.5 w-3.5" />
              North Star Milestone
            </div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
              {northStar.current_clinics} → {northStar.target_clinics} paying clinics
            </h2>
            <p className="text-xs text-slate-500">
              Every organic reel and paid ad pushes Apoinza toward funding-ready scale.
            </p>
          </div>

          <div className="flex items-center gap-2">
            {editingGoal ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={northStar.target_clinics}
                  value={draftClinics}
                  onChange={(e) => setDraftClinics(Number(e.target.value))}
                  className="w-20 rounded-xl border border-slate-200 px-3 py-1.5 text-sm font-semibold tabular-nums outline-none focus:border-teal-600"
                />
                <button
                  onClick={async () => {
                    await onSaveNorthStar({
                      ...northStar,
                      current_clinics: Math.max(0, draftClinics),
                    })
                    setEditingGoal(false)
                  }}
                  className="rounded-xl bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingGoal(false)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => {
                  setDraftClinics(northStar.current_clinics)
                  setEditingGoal(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              >
                <Pencil className="h-3 w-3" />
                Update count
              </button>
            )}
          </div>
        </div>

        <div className="mt-4">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-teal-600 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px] font-medium text-slate-500 tabular-nums">
            <span>{progressPct}% of target reached</span>
            <span>{northStar.target_clinics - northStar.current_clinics} clinics to go</span>
          </div>
        </div>
      </div>

      {/* Quick Growth & Outreach Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => onNavigate('strategy')}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left transition-colors hover:border-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
              <Compass className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Growth Strategy</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {strategies.length} {strategies.length === 1 ? 'playbook card' : 'playbook cards'}
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {strategies.filter((s) => ['active', 'in_progress', 'testing'].includes(s.status)).length}{' '}
                active or testing
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => onNavigate('influencers')}
          className="flex items-center justify-between rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left transition-colors hover:border-teal-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600/30"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
              <Users className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Influencers</p>
              <p className="text-sm font-bold text-slate-900 tabular-nums">
                {influencers.length} {influencers.length === 1 ? 'creator' : 'creators'} tracked
              </p>
              <p className="text-[11px] text-slate-500 tabular-nums">
                {influencers.filter((i) => i.contacted).length} contacted •{' '}
                {influencers.filter((i) => i.outreach_status === 'agreed' || i.outreach_status === 'completed').length}{' '}
                agreed
              </p>
            </div>
          </div>
          <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
        </button>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center sm:p-10">
          <h3 className="text-base font-bold text-slate-900 sm:text-lg">
            Your workspace is ready for real content
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-slate-500 sm:text-sm">
            Start with one organic series, a paid ad campaign, or capture a rough reel idea —
            pipeline counts, charts, and review queues will appear here automatically.
          </p>
          <div className="mt-6 flex flex-col items-stretch justify-center gap-2.5 sm:flex-row sm:items-center">
            <button
              onClick={() => onNewSeries('organic')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              <Film className="h-3.5 w-3.5" />
              Create Organic Series
            </button>
            <button
              onClick={() => onNewSeries('inorganic')}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
            >
              <Megaphone className="h-3.5 w-3.5" />
              Create Ad Campaign
            </button>
            <button
              onClick={onOpenQuickIdea}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
              Log Quick Idea
            </button>
          </div>
          {series.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-500">
              <span>
                You have {series.length} {series.length === 1 ? 'series' : 'series'} created.
              </span>
              <button
                onClick={() =>
                  onNavigate(series[0].stream === 'inorganic' ? 'inorganic' : 'organic')
                }
                className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
              >
                <Plus className="h-3 w-3" />
                Add first {series[0].stream === 'inorganic' ? 'ad creative' : 'episode'}
              </button>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* KPI Grid */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Total Views</span>
                <Eye className="h-4 w-4 text-teal-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatNumber(stats.totalViews)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
                {formatNumber(stats.organicViews)} organic · {formatNumber(stats.paidViews)} paid
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Leads Generated</span>
                <TrendingUp className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {formatNumber(stats.totalLeads)}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                {stats.publishedCount} published video{stats.publishedCount === 1 ? '' : 's'}
              </p>
            </div>

            <button
              onClick={() => onNavigate('organic')}
              className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-teal-300"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Organic Scripts</span>
                <Film className="h-4 w-4 text-teal-700" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {stats.organicCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Across {series.filter((s) => s.stream === 'organic').length} series
              </p>
            </button>

            <button
              onClick={() => onNavigate('inorganic')}
              className="rounded-2xl border border-slate-200 bg-white p-5 text-left transition hover:border-amber-300"
            >
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Paid Ads &amp; Specials</span>
                <Megaphone className="h-4 w-4 text-amber-600" />
              </div>
              <p className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900 tabular-nums">
                {stats.inorganicCount}
              </p>
              <p className="mt-1 text-[11px] text-slate-500">
                Across {series.filter((s) => s.stream === 'inorganic').length}{' '}
                {series.filter((s) => s.stream === 'inorganic').length === 1
                  ? 'campaign'
                  : 'campaigns'}
              </p>
            </button>
          </div>

          {/* Pipeline Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-slate-900">Production Pipeline</h3>
              <div className="flex items-center gap-3 text-xs">
                {stats.reviewCount > 0 && (
                  <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-semibold text-amber-800">
                    {stats.reviewCount} waiting for founder review
                  </span>
                )}
                <span className="text-slate-500 tabular-nums">{items.length} total items</span>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {pipelineCounts.map((stage) => (
                <div
                  key={stage.status}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                >
                  <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-600">
                    <span className={`h-2 w-2 rounded-full ${stage.dot}`} />
                    <span className="truncate">{stage.label}</span>
                  </div>
                  <p className="mt-1 text-lg font-bold text-slate-900 tabular-nums">{stage.count}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Charts + Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Series Chart */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-7">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Series &amp; Campaign Reach
                  </h3>
                  <p className="text-xs text-slate-500">Live views logged per series.</p>
                </div>
                <button
                  onClick={() => onNavigate('analytics')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  Deep analytics
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="h-64 w-full">
                {seriesChartData.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-xs text-slate-400">
                    No series yet. Create your first Organic Series or Ad Campaign.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={seriesChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                      <XAxis
                        dataKey="code"
                        tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#64748B', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#F8FAFC' }}
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #E2E8F0',
                          fontSize: 12,
                        }}
                        formatter={(val: unknown) => [formatNumber(Number(val)), 'Views']}
                      />
                      <Bar
                        dataKey="views"
                        fill="#0F766E"
                        radius={[8, 8, 0, 0]}
                        maxBarSize={48}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Recent Team Activity */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 lg:col-span-5">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Who Changed What</h3>
                  <p className="text-xs text-slate-500">Live team activity</p>
                </div>
                <button
                  onClick={() => onNavigate('activity')}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:text-teal-800"
                >
                  View all
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
              <div className="space-y-3">
                {activity.slice(0, 6).map((log) => {
                  const actor = profiles.find((p) => p.id === log.actor_id)
                  return (
                    <div key={log.id} className="flex items-start gap-2.5 text-xs">
                      <Avatar profile={actor} name={log.actor_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="leading-snug text-slate-700">
                          <span className="font-semibold text-slate-900">{log.actor_name}</span>{' '}
                          <span className="text-slate-600">{log.summary}</span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatRelativeTime(log.created_at)}
                        </p>
                      </div>
                    </div>
                  )
                })}
                {activity.length === 0 && (
                  <p className="py-8 text-center text-xs text-slate-400">
                    Every edit, script note, and approval you make will appear here automatically.
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Scripts Queue / Top Content */}
          <div className="rounded-2xl border border-slate-200 bg-white">
            <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Active Scripts &amp; Top Content
                </h3>
                <p className="text-xs text-slate-500">
                  Click any item to edit the script, leave founder notes, or log views.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold text-slate-500">
                    <th className="px-5 py-3">Code</th>
                    <th className="px-3 py-3">Title</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="px-3 py-3 text-right">Views</th>
                    <th className="px-3 py-3 text-right">Eng. Rate</th>
                    <th className="px-5 py-3 text-right">Updated</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {topPerformers.map((item) => (
                    <tr
                      key={item.id}
                      onClick={() => onOpenItem(item)}
                      className="cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-3.5">
                        <CodeBadge code={item.code} stream={item.stream} />
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-medium text-slate-900">{item.title}</p>
                        <p className="line-clamp-1 text-xs text-slate-500">
                          {item.hook || item.platform}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <StatusBadge status={item.status} />
                      </td>
                      <td className="px-3 py-3.5 text-right font-medium text-slate-800 tabular-nums">
                        {formatNumber(item.views)}
                      </td>
                      <td className="px-3 py-3.5 text-right text-slate-600 tabular-nums">
                        {getEngagementRate(item)}%
                      </td>
                      <td className="px-5 py-3.5 text-right text-xs text-slate-400">
                        {formatRelativeTime(item.updated_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
