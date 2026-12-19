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
  ArrowRight,
  ArrowUpRight,
  Compass,
  Film,
  Lightbulb,
  Megaphone,
  Pencil,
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
  formatNumber,
  formatRelativeTime,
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
    const activeStrategies = strategies.filter((s) =>
      ['active', 'in_progress', 'testing'].includes(s.status),
    ).length
    const agreedInfluencers = influencers.filter(
      (i) => i.outreach_status === 'agreed' || i.outreach_status === 'completed',
    ).length

    return {
      organicViews,
      paidViews,
      totalViews: organicViews + paidViews,
      totalLeads,
      publishedCount,
      reviewCount,
      inboxIdeas,
      activeStrategies,
      agreedInfluencers,
      organicCount: organicItems.length,
      inorganicCount: inorganicItems.length,
      organicSeriesCount: series.filter((s) => s.stream === 'organic').length,
      paidCampaignCount: series.filter((s) => s.stream === 'inorganic').length,
    }
  }, [items, ideas, strategies, influencers, series])

  const seriesChartData = useMemo(() => {
    return series.map((s) => {
      const sItems = items.filter((i) => i.series_id === s.id)
      return {
        code: s.code,
        views: sItems.reduce((sum, i) => sum + Number(i.views || 0), 0),
      }
    })
  }, [series, items])

  const hasChartData = seriesChartData.some((d) => d.views > 0)

  const recentScripts = useMemo(() => {
    return [...items]
      .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
      .slice(0, 6)
  }, [items])

  const progressPct = Math.min(
    100,
    Math.round((northStar.current_clinics / Math.max(1, northStar.target_clinics)) * 100),
  )

  return (
    <div className="space-y-7">
      {/* Executive North Star Strip */}
      <section className="surface-card p-6 sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-teal-700">North Star goal</p>
            <div className="mt-1 flex flex-wrap items-baseline gap-3">
              <h2 className="text-2xl font-semibold tracking-[-0.03em] text-stone-900 tabular-nums sm:text-[28px]">
                {northStar.current_clinics} → {northStar.target_clinics}
              </h2>
              <span className="text-sm text-stone-500">paying clinics</span>
            </div>
            <p className="mt-1.5 text-[13px] leading-relaxed text-stone-500">
              {northStar.target_clinics - northStar.current_clinics} clinics remaining to reach
              funding-ready traction.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {editingGoal ? (
              <div className="flex items-center gap-2">
                <input
                  type="number"
                  min={0}
                  max={northStar.target_clinics}
                  value={draftClinics}
                  onChange={(e) => setDraftClinics(Number(e.target.value))}
                  aria-label="Current paying clinics"
                  className="w-20 rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm font-semibold text-stone-900 tabular-nums outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
                <button
                  onClick={async () => {
                    await onSaveNorthStar({
                      ...northStar,
                      current_clinics: Math.max(0, draftClinics),
                    })
                    setEditingGoal(false)
                  }}
                  className="rounded-xl bg-teal-700 px-3.5 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-teal-800"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingGoal(false)}
                  className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-[13px] font-medium text-stone-600 transition-colors hover:bg-stone-50"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-[13px] font-medium text-stone-700 transition-colors hover:border-stone-300 hover:bg-white"
              >
                <Pencil className="h-3.5 w-3.5 text-stone-500" />
                Update count
              </button>
            )}
          </div>
        </div>

        <div className="mt-6">
          <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
            <div
              className="h-full rounded-full bg-teal-700 transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-stone-500 tabular-nums">
            <span>{progressPct}% complete</span>
            <span>
              {stats.reviewCount > 0
                ? `${stats.reviewCount} script${stats.reviewCount === 1 ? '' : 's'} waiting for review`
                : `${stats.inboxIdeas} idea${stats.inboxIdeas === 1 ? '' : 's'} in inbox`}
            </span>
          </div>
        </div>
      </section>

      {/* Clean 4-Stat Row */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Total views</p>
          <p className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {formatNumber(stats.totalViews)}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {formatNumber(stats.organicViews)} organic, {formatNumber(stats.paidViews)} paid
          </p>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Leads generated</p>
          <p className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {formatNumber(stats.totalLeads)}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {stats.publishedCount} published video{stats.publishedCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Total scripts</p>
          <p className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {items.length}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {stats.organicCount} organic, {stats.inorganicCount} paid
          </p>
        </div>

        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Creator pipeline</p>
          <p className="mt-2 text-[26px] font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {influencers.length}
          </p>
          <p className="mt-1 text-xs text-stone-500 tabular-nums">
            {stats.agreedInfluencers} agreed or completed
          </p>
        </div>
      </section>

      {/* Airy Launchpad Cards */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="text-sm font-semibold text-stone-900">Workspace</h3>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('organic')}
            className="surface-card-hover group flex flex-col justify-between p-6 text-left"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#F0FDFA] text-teal-700">
                  <Film className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-stone-300 transition-colors group-hover:text-teal-700" />
              </div>
              <h4 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-stone-900">
                Organic Series
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
                {stats.organicSeriesCount} series, {stats.organicCount} episodes ready to script or
                shoot.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('inorganic')}
            className="surface-card-hover group flex flex-col justify-between p-6 text-left"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Megaphone className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-stone-300 transition-colors group-hover:text-teal-700" />
              </div>
              <h4 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-stone-900">
                Paid Ads
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
                {stats.paidCampaignCount} campaign{stats.paidCampaignCount === 1 ? '' : 's'},{' '}
                {stats.inorganicCount} creative variant{stats.inorganicCount === 1 ? '' : 's'}.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('strategy')}
            className="surface-card-hover group flex flex-col justify-between p-6 text-left"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                  <Compass className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-stone-300 transition-colors group-hover:text-teal-700" />
              </div>
              <h4 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-stone-900">
                Growth Roadmap
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
                {strategies.length} playbook card{strategies.length === 1 ? '' : 's'},{' '}
                {stats.activeStrategies} active or testing.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('influencers')}
            className="surface-card-hover group flex flex-col justify-between p-6 text-left"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-stone-700">
                  <Users className="h-4 w-4" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-stone-300 transition-colors group-hover:text-teal-700" />
              </div>
              <h4 className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-stone-900">
                Influencers
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-stone-500">
                {influencers.filter((i) => i.contacted).length} contacted out of{' '}
                {influencers.length} doctor creators.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Scannable Recent Scripts */}
      {items.length === 0 ? (
        <section className="surface-card p-10 text-center">
          <h3 className="text-lg font-semibold tracking-[-0.02em] text-stone-900">
            Start your content pipeline
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-500">
            Create your first organic series, launch a paid ad campaign, or capture a rough reel
            idea to populate this dashboard.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNewSeries('organic')}
              className="inline-flex items-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-teal-800"
            >
              <Film className="h-4 w-4" />
              Create Organic Series
            </button>
            <button
              onClick={() => onNewSeries('inorganic')}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-[13px] font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Megaphone className="h-4 w-4 text-amber-700" />
              Create Ad Campaign
            </button>
            <button
              onClick={onOpenQuickIdea}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-[13px] font-medium text-stone-700 transition-colors hover:bg-stone-50"
            >
              <Lightbulb className="h-4 w-4 text-stone-500" />
              Capture Idea
            </button>
          </div>
        </section>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
            <div>
              <h3 className="text-[16px] font-semibold tracking-[-0.01em] text-stone-900">
                Recent scripts
              </h3>
              <p className="mt-0.5 text-[13px] text-stone-500">
                Select any row to edit script, leave feedback, or update metrics.
              </p>
            </div>
            <button
              onClick={() => onNavigate('organic')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-teal-700 transition-colors hover:text-teal-800"
            >
              View library
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-stone-100">
            {recentScripts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item)}
                className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-stone-50/80"
              >
                <CodeBadge code={item.code} stream={item.stream} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-stone-900">{item.title}</p>
                  {item.hook && (
                    <p className="mt-0.5 truncate text-[13px] text-stone-500">{item.hook}</p>
                  )}
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StatusBadge status={item.status} />
                </div>
                <span className="hidden w-20 shrink-0 text-right text-xs text-stone-400 tabular-nums md:block">
                  {formatRelativeTime(item.updated_at)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Quiet Secondary Row: Activity + Views Chart (only when relevant) */}
      {(activity.length > 0 || hasChartData) && (
        <section className={`grid grid-cols-1 gap-6 ${hasChartData ? 'lg:grid-cols-12' : ''}`}>
          {hasChartData && (
            <div className="surface-card p-6 lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-[15px] font-semibold text-stone-900">Reach by series</h3>
                  <p className="mt-0.5 text-xs text-stone-500">Logged views across active codes.</p>
                </div>
                <button
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-teal-700 hover:text-teal-800"
                >
                  Open analytics
                </button>
              </div>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={seriesChartData}
                    margin={{ top: 4, right: 8, left: -16, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fill: '#57534E', fontSize: 12, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#78716C', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F5F5F4' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E7E5E4',
                        boxShadow: '0 4px 12px rgba(0,0,0,0.06)',
                        fontSize: 12,
                      }}
                      formatter={(val: unknown) => [formatNumber(Number(val)), 'Views']}
                    />
                    <Bar dataKey="views" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          <div className={`surface-card p-6 ${hasChartData ? 'lg:col-span-5' : ''}`}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-[15px] font-semibold text-stone-900">Recent activity</h3>
              <button
                onClick={() => onNavigate('activity')}
                className="text-xs font-medium text-teal-700 hover:text-teal-800"
              >
                Audit log
              </button>
            </div>
            <div className="space-y-4">
              {activity.slice(0, 5).map((log) => {
                const actor = profiles.find((p) => p.id === log.actor_id)
                return (
                  <div key={log.id} className="flex items-start gap-3">
                    <Avatar profile={actor} name={log.actor_name} size="sm" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] leading-snug text-stone-700">
                        <span className="font-semibold text-stone-900">{log.actor_name}</span>{' '}
                        {log.summary}
                      </p>
                      <p className="mt-0.5 text-xs text-stone-400">
                        {formatRelativeTime(log.created_at)}
                      </p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
