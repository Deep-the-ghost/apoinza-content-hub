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
  Sparkles,
  Target,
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
import { formatNumber, formatRelativeTime } from '../lib/format'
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
      {/* Dramatic Obsidian North Star Hero Banner */}
      <section className="surface-obsidian overflow-hidden rounded-2xl p-6 text-white sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-[11.5px] font-semibold tracking-[0.1em] text-[#5EEAD4] uppercase">
              North Star Target
            </p>
            <div className="mt-2 flex flex-wrap items-baseline gap-3">
              <h2 className="text-[32px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums sm:text-[38px]">
                {northStar.current_clinics}
                <span className="mx-2.5 text-slate-500">→</span>
                {northStar.target_clinics}
              </h2>
              <span className="text-[15px] font-medium text-slate-300">paying clinics</span>
            </div>
            <p className="mt-2.5 text-[13.5px] text-slate-400">
              {Math.max(0, northStar.target_clinics - northStar.current_clinics)} clinics remaining
              to reach funding-ready traction.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {editingGoal ? (
              <div className="flex items-center gap-2 rounded-xl bg-white/[0.08] p-1.5 backdrop-blur">
                <input
                  type="number"
                  min={0}
                  max={northStar.target_clinics}
                  value={draftClinics}
                  onChange={(e) => setDraftClinics(Number(e.target.value))}
                  aria-label="Current paying clinics"
                  className="w-20 rounded-lg bg-[#0B0D0F] px-3 py-1.5 text-sm font-bold text-white tabular-nums outline-none ring-1 ring-white/15 focus:ring-[#14B8A6]"
                />
                <button
                  onClick={async () => {
                    await onSaveNorthStar({
                      ...northStar,
                      current_clinics: Math.max(0, draftClinics),
                    })
                    setEditingGoal(false)
                  }}
                  className="rounded-lg bg-[#14B8A6] px-3.5 py-1.5 text-[13px] font-bold text-[#042F2E] transition-colors hover:bg-[#2DD4BF]"
                >
                  Save
                </button>
                <button
                  onClick={() => setEditingGoal(false)}
                  className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-300 transition-colors hover:bg-white/10"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[13px] font-semibold text-white transition-all hover:bg-white/[0.14]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#5EEAD4]" />
                Update count
              </button>
            )}
          </div>
        </div>

        <div className="mt-7">
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0D9488] to-[#5EEAD4] shadow-[0_0_16px_rgba(20,184,166,0.5)] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="mt-2.5 flex items-center justify-between text-[12.5px] text-slate-400 tabular-nums">
            <span className="font-semibold text-[#5EEAD4]">{progressPct}% complete</span>
            <span>
              {stats.reviewCount > 0
                ? `${stats.reviewCount} script${stats.reviewCount === 1 ? '' : 's'} waiting for review`
                : `${stats.inboxIdeas} idea${stats.inboxIdeas === 1 ? '' : 's'} in inbox`}
            </span>
          </div>
        </div>
      </section>

      {/* High-Contrast 4-Stat Metric Strip */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4 lg:gap-5">
        <div className="surface-card p-6">
          <p className="text-[11.5px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
            Total Views
          </p>
          <p className="mt-2.5 text-[32px] font-bold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
            {formatNumber(stats.totalViews)}
          </p>
          <p className="mt-2 text-[12.5px] text-slate-500 tabular-nums">
            {formatNumber(stats.organicViews)} organic · {formatNumber(stats.paidViews)} paid
          </p>
        </div>

        <div className="surface-card p-6">
          <p className="text-[11.5px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
            Leads Generated
          </p>
          <p className="mt-2.5 text-[32px] font-bold leading-none tracking-[-0.03em] text-[#0F766E] tabular-nums">
            {formatNumber(stats.totalLeads)}
          </p>
          <p className="mt-2 text-[12.5px] text-slate-500 tabular-nums">
            {stats.publishedCount} published video{stats.publishedCount === 1 ? '' : 's'}
          </p>
        </div>

        <div className="surface-card p-6">
          <p className="text-[11.5px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
            Total Scripts
          </p>
          <p className="mt-2.5 text-[32px] font-bold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
            {items.length}
          </p>
          <p className="mt-2 text-[12.5px] text-slate-500 tabular-nums">
            {stats.organicCount} organic · {stats.inorganicCount} paid
          </p>
        </div>

        <div className="surface-card p-6">
          <p className="text-[11.5px] font-semibold tracking-[0.06em] text-slate-500 uppercase">
            Creator Pipeline
          </p>
          <p className="mt-2.5 text-[32px] font-bold leading-none tracking-[-0.03em] text-[#0F172A] tabular-nums">
            {influencers.length}
          </p>
          <p className="mt-2 text-[12.5px] text-slate-500 tabular-nums">
            {stats.agreedInfluencers} agreed or completed
          </p>
        </div>
      </section>

      {/* Tactile Quick-Jump Workspace Cards */}
      <section>
        <div className="mb-3.5 flex items-center justify-between">
          <h3 className="text-[12px] font-semibold tracking-[0.07em] text-slate-500 uppercase">
            Quick Jump
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onNavigate('organic')}
            className="surface-card-hover group flex flex-col justify-between p-6 text-left"
          >
            <div>
              <div className="flex items-center justify-between">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-50 text-[#0F766E]">
                  <Film className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F766E]" />
              </div>
              <h4 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]">
                Organic Series
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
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
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <Megaphone className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F766E]" />
              </div>
              <h4 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]">
                Paid Ads
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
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
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
                  <Compass className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F766E]" />
              </div>
              <h4 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]">
                Growth Roadmap
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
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
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
                  <Users className="h-5 w-5" />
                </div>
                <ArrowUpRight className="h-4 w-4 text-slate-300 transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#0F766E]" />
              </div>
              <h4 className="mt-4 text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]">
                Influencers
              </h4>
              <p className="mt-1 text-[13px] leading-relaxed text-slate-500">
                {influencers.filter((i) => i.contacted).length} contacted out of{' '}
                {influencers.length} doctor creators.
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Recent Scripts */}
      {items.length === 0 ? (
        <section className="surface-card p-12 text-center">
          <h3 className="text-lg font-bold tracking-[-0.02em] text-[#0F172A]">
            Start your content pipeline
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-slate-500">
            Create your first organic series, launch a paid ad campaign, or capture a rough reel
            idea to populate this dashboard.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => onNewSeries('organic')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D9488]"
            >
              <Film className="h-4 w-4" />
              Create Organic Series
            </button>
            <button
              onClick={() => onNewSeries('inorganic')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F3EF] px-4 py-2.5 text-[13px] font-semibold text-slate-800 transition-colors hover:bg-slate-200/70"
            >
              <Megaphone className="h-4 w-4 text-amber-700" />
              Create Ad Campaign
            </button>
            <button
              onClick={onOpenQuickIdea}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F3EF] px-4 py-2.5 text-[13px] font-semibold text-slate-800 transition-colors hover:bg-slate-200/70"
            >
              <Lightbulb className="h-4 w-4 text-slate-500" />
              Capture Idea
            </button>
          </div>
        </section>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-900/[0.06] px-6 py-5">
            <div>
              <h3 className="text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]">
                Recent scripts
              </h3>
              <p className="mt-0.5 text-[13px] text-slate-500">
                Click any script to open the full Problem → Feature brief &amp; screenplay.
              </p>
            </div>
            <button
              onClick={() => onNavigate('organic')}
              className="inline-flex items-center gap-1 rounded-lg bg-[#F4F3EF] px-3 py-1.5 text-[12.5px] font-semibold text-[#0F766E] transition-colors hover:bg-teal-50"
            >
              View library
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-900/[0.06]">
            {recentScripts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item)}
                className="group flex w-full items-start gap-4 px-6 py-4.5 text-left transition-colors hover:bg-[#F7F6F3] sm:items-center"
              >
                <CodeBadge code={item.code} stream={item.stream} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-[14.5px] font-semibold text-[#0F172A] transition-colors group-hover:text-[#0F766E]">
                    {item.title}
                  </p>
                  {(item.problem_solved || item.apoinza_feature) ? (
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                      {item.problem_solved && (
                        <span className="inline-flex max-w-full items-center gap-1 text-rose-800">
                          <Target className="h-3 w-3 shrink-0 text-rose-500" />
                          <span className="truncate">{item.problem_solved}</span>
                        </span>
                      )}
                      {item.apoinza_feature && (
                        <span className="inline-flex max-w-full items-center gap-1 text-teal-800">
                          <Sparkles className="h-3 w-3 shrink-0 text-teal-600" />
                          <span className="truncate">{item.apoinza_feature}</span>
                        </span>
                      )}
                    </div>
                  ) : item.hook ? (
                    <p className="truncate text-[13px] text-slate-500">{item.hook}</p>
                  ) : null}
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StatusBadge status={item.status} />
                </div>
                <span className="hidden w-20 shrink-0 text-right text-xs font-medium text-slate-400 tabular-nums md:block">
                  {formatRelativeTime(item.updated_at)}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Activity + Views Chart */}
      {(activity.length > 0 || hasChartData) && (
        <section className={`grid grid-cols-1 gap-6 ${hasChartData ? 'lg:grid-cols-12' : ''}`}>
          {hasChartData && (
            <div className="surface-card p-6 lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-[15px] font-bold text-[#0F172A]">Reach by series</h3>
                  <p className="mt-0.5 text-xs text-slate-500">Logged views across active codes.</p>
                </div>
                <button
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-semibold text-[#0F766E] hover:underline"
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
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#64748B', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F4F3EF' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E2E8F0',
                        boxShadow: '0 8px 24px -8px rgba(15,23,42,0.12)',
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
              <h3 className="text-[15px] font-bold text-[#0F172A]">Recent activity</h3>
              <button
                onClick={() => onNavigate('activity')}
                className="text-xs font-semibold text-[#0F766E] hover:underline"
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
                      <p className="text-[13px] leading-snug text-slate-600">
                        <span className="font-semibold text-[#0F172A]">{log.actor_name}</span>{' '}
                        {log.summary}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-400">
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
