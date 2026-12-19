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
  ChevronRight,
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
    const totalViews = items.reduce((s, i) => s + Number(i.views || 0), 0)
    const totalLeads = items.reduce((s, i) => s + Number(i.leads || 0), 0)
    const activeStrategies = strategies.filter((s) =>
      ['active', 'in_progress', 'testing'].includes(s.status),
    ).length

    return {
      totalViews,
      totalLeads,
      organicCount: organicItems.length,
      inorganicCount: inorganicItems.length,
      organicSeriesCount: series.filter((s) => s.stream === 'organic').length,
      paidCampaignCount: series.filter((s) => s.stream === 'inorganic').length,
      activeStrategies,
      inboxIdeas: ideas.filter((i) => i.status === 'inbox').length,
    }
  }, [items, ideas, strategies, series])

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

  const quickLinks = [
    {
      key: 'organic',
      title: 'Organic Series',
      count: `${stats.organicSeriesCount} series · ${stats.organicCount} scripts`,
      icon: Film,
      iconBg: 'bg-teal-50 text-[#0F766E]',
    },
    {
      key: 'inorganic',
      title: 'Paid Ads',
      count: `${stats.paidCampaignCount} ${stats.paidCampaignCount === 1 ? 'campaign' : 'campaigns'} · ${stats.inorganicCount} ads`,
      icon: Megaphone,
      iconBg: 'bg-amber-50 text-amber-700',
    },
    {
      key: 'strategy',
      title: 'Growth Roadmap',
      count: `${strategies.length} cards · ${stats.activeStrategies} active`,
      icon: Compass,
      iconBg: 'bg-stone-100 text-stone-700',
    },
    {
      key: 'influencers',
      title: 'Influencers',
      count: `${influencers.length} creators`,
      icon: Users,
      iconBg: 'bg-indigo-50 text-indigo-700',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Clean Obsidian North Star Hero */}
      <section className="surface-obsidian overflow-hidden rounded-2xl p-6 text-white sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.1em] text-[#5EEAD4] uppercase">
              North Star
            </p>
            <div className="mt-1.5 flex items-baseline gap-2.5">
              <h2 className="text-[34px] font-bold leading-none tracking-[-0.035em] text-white tabular-nums sm:text-[40px]">
                {northStar.current_clinics}
                <span className="mx-2 text-slate-500">→</span>
                {northStar.target_clinics}
              </h2>
              <span className="text-[15px] font-medium text-slate-300">clinics</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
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
                  type="button"
                  onClick={async () => {
                    await onSaveNorthStar({
                      ...northStar,
                      current_clinics: Math.max(0, draftClinics),
                    })
                    setEditingGoal(false)
                  }}
                  className="rounded-lg bg-[#14B8A6] px-3 py-1.5 text-[13px] font-semibold text-[#042F2E] transition-colors hover:bg-[#2DD4BF]"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-slate-300 transition-colors hover:bg-white/10"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setDraftClinics(northStar.current_clinics)
                  setEditingGoal(true)
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/[0.08] px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-white/[0.14]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#5EEAD4]" />
                Edit
              </button>
            )}
          </div>
        </div>

        <div className="mt-6 flex items-center gap-4">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0D9488] to-[#5EEAD4] shadow-[0_0_12px_rgba(20,184,166,0.45)] transition-all duration-500"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="shrink-0 text-[13px] font-semibold text-[#5EEAD4] tabular-nums">
            {progressPct}%
          </span>
        </div>
      </section>

      {/* Ultra-Clean 4-Stat Row */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: 'Total Views', value: formatNumber(stats.totalViews), tone: 'text-stone-900' },
          { label: 'Total Leads', value: formatNumber(stats.totalLeads), tone: 'text-[#0F766E]' },
          { label: 'All Scripts', value: String(items.length), tone: 'text-stone-900' },
          { label: 'Creators', value: String(influencers.length), tone: 'text-stone-900' },
        ].map((stat) => (
          <div key={stat.label} className="surface-card px-5 py-5 sm:px-6">
            <p className={`text-[30px] font-bold leading-none tracking-[-0.03em] tabular-nums ${stat.tone}`}>
              {stat.value}
            </p>
            <p className="mt-2 text-[13px] font-medium text-stone-500">{stat.label}</p>
          </div>
        ))}
      </section>

      {/* 4 Quick-Access Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {quickLinks.map((link) => {
          const Icon = link.icon
          return (
            <button
              key={link.key}
              type="button"
              onClick={() => onNavigate(link.key)}
              className="surface-card-hover group flex items-center gap-4 p-5 text-left"
            >
              <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${link.iconBg}`}>
                <Icon className="h-5 w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-[14.5px] font-semibold text-stone-900">
                  {link.title}
                </h4>
                <p className="mt-0.5 truncate text-[12.5px] text-stone-500 tabular-nums">
                  {link.count}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
            </button>
          )
        })}
      </section>

      {/* Recent Scripts */}
      {items.length === 0 ? (
        <section className="surface-card p-10 text-center">
          <h3 className="text-base font-semibold text-stone-900">No scripts yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-sm text-stone-500">
            Start with an organic series, a paid ad campaign, or a quick idea.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onNewSeries('organic')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0F766E] px-4 py-2.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#0D9488]"
            >
              <Film className="h-4 w-4" />
              New Series
            </button>
            <button
              type="button"
              onClick={() => onNewSeries('inorganic')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F3EF] px-4 py-2.5 text-[13px] font-semibold text-stone-800 transition-colors hover:bg-stone-200/70"
            >
              <Megaphone className="h-4 w-4 text-amber-700" />
              New Ad
            </button>
            <button
              type="button"
              onClick={onOpenQuickIdea}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F3EF] px-4 py-2.5 text-[13px] font-semibold text-stone-800 transition-colors hover:bg-stone-200/70"
            >
              <Lightbulb className="h-4 w-4 text-stone-500" />
              Quick Idea
            </button>
          </div>
        </section>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-stone-900/[0.06] px-6 py-4">
            <h3 className="text-[15px] font-semibold text-stone-900">Recent scripts</h3>
            <button
              type="button"
              onClick={() => onNavigate('organic')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0F766E] transition-colors hover:text-[#0D9488]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-stone-900/[0.05]">
            {recentScripts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item)}
                className="group flex w-full items-center gap-4 px-6 py-3.5 text-left transition-colors hover:bg-[#F7F6F3]"
              >
                <div className="shrink-0">
                  <CodeBadge code={item.code} stream={item.stream} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-semibold text-stone-900 transition-colors group-hover:text-[#0F766E]">
                    {item.title}
                  </p>
                  {item.apoinza_feature && (
                    <p className="mt-0.5 truncate text-[12.5px] text-teal-700">
                      {item.apoinza_feature}
                    </p>
                  )}
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StatusBadge status={item.status} />
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-stone-300 transition-transform group-hover:translate-x-0.5 group-hover:text-[#0F766E]" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Secondary Insights & Activity (well below the fold) */}
      {(hasChartData || activity.length > 0) && (
        <section className={`mt-10 grid grid-cols-1 gap-6 ${hasChartData ? 'lg:grid-cols-12' : ''}`}>
          {hasChartData && (
            <div className="surface-card p-6 lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="text-[14.5px] font-semibold text-stone-900">Views by series</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-[#0F766E] hover:underline"
                >
                  Analytics
                </button>
              </div>
              <div className="h-52 w-full">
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
                      cursor={{ fill: '#F4F3EF' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E7E5E4',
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

          {activity.length > 0 && (
            <div className={`surface-card p-6 ${hasChartData ? 'lg:col-span-5' : ''}`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-[14.5px] font-semibold text-stone-900">Recent activity</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('activity')}
                  className="text-xs font-medium text-[#0F766E] hover:underline"
                >
                  View log
                </button>
              </div>
              <div className="space-y-3.5">
                {activity.slice(0, 4).map((log) => {
                  const actor = profiles.find((p) => p.id === log.actor_id)
                  return (
                    <div key={log.id} className="flex items-start gap-3">
                      <Avatar profile={actor} name={log.actor_name} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[13px] leading-snug text-stone-600">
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
          )}
        </section>
      )}
    </div>
  )
}
