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
  Target,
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
  targetProfileCount,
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
  targetProfileCount?: number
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
      iconBg: 'bg-[#F4F2EC] text-[#464038]',
    },
    {
      key: 'inorganic',
      title: 'Paid Ads',
      count: `${stats.paidCampaignCount} ${stats.paidCampaignCount === 1 ? 'campaign' : 'campaigns'} · ${stats.inorganicCount} ads`,
      icon: Megaphone,
      iconBg: 'bg-[#FDF0EB] text-[#D96343]',
    },
    {
      key: 'targets',
      title: 'Target Profiles',
      count: `${targetProfileCount ?? 0} editable audiences`,
      icon: Target,
      iconBg: 'bg-[#FDF0EB] text-[#C35032]',
    },
    {
      key: 'strategy',
      title: 'Growth Roadmap',
      count: `${strategies.length} plays · ${stats.activeStrategies} active`,
      icon: Compass,
      iconBg: 'bg-[#F4F2EC] text-[#464038]',
    },
  ]

  return (
    <div className="space-y-8">
      {/* Luminous Claude-Inspired North Star Hero with Nano Banana Art */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E8E3DA] bg-[#FAF9F6] shadow-[0_1px_2px_rgba(31,28,24,0.03),0_16px_38px_-24px_rgba(120,62,42,0.2)]">
        <img
          src="./art/overview-banner.jpg"
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#FAF9F6] via-[#FAF9F6]/85 to-transparent"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-xl p-7 sm:p-9">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="text-[12px] font-medium text-[#D96343]">Paying clinics goal</p>
              <div className="mt-1.5 flex items-baseline gap-2.5">
                <h2 className="font-display text-[44px] font-normal leading-none tracking-[-0.03em] text-[#1F1C18] tabular-nums sm:text-[52px]">
                  {northStar.current_clinics}
                  <span className="mx-2.5 text-[#C9C0B3]">→</span>
                  {northStar.target_clinics}
                </h2>
                <span className="text-[15px] text-[#6E675D]">clinics</span>
              </div>
            </div>

            {editingGoal ? (
              <div className="flex items-center gap-2 rounded-xl border border-[#E8E3DA] bg-white/95 p-1.5 shadow-sm backdrop-blur">
                <input
                  type="number"
                  min={0}
                  max={northStar.target_clinics}
                  value={draftClinics}
                  onChange={(e) => setDraftClinics(Number(e.target.value))}
                  aria-label="Current paying clinics"
                  className="w-20 rounded-lg border border-[#E3DDD2] bg-[#FAF9F6] px-3 py-1.5 text-sm font-semibold text-[#1F1C18] tabular-nums outline-none focus:border-[#D96343]"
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
                  className="btn-accent rounded-lg px-3 py-1.5 text-[13px] font-semibold"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditingGoal(false)}
                  className="rounded-lg px-2.5 py-1.5 text-[13px] font-medium text-[#6E675D] hover:bg-[#F4F2EC]"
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
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#E3DDD2] bg-white/90 px-3.5 py-2 text-[13px] font-medium text-[#464038] shadow-xs backdrop-blur transition-colors hover:border-[#D96343]/40 hover:text-[#1F1C18]"
              >
                <Pencil className="h-3.5 w-3.5 text-[#D96343]" />
                Update count
              </button>
            )}
          </div>

          <div className="mt-7 flex items-center gap-4">
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E8E3DA]/80">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#D96343] to-[#EC8A6C] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <span className="shrink-0 text-[13px] font-semibold text-[#C35032] tabular-nums">
              {progressPct}%
            </span>
          </div>
        </div>
      </section>

      {/* Open Hairline 4-Stat Strip */}
      <section className="grid grid-cols-2 divide-y divide-[#E8E3DA] overflow-hidden rounded-2xl border border-[#E8E3DA] bg-white sm:divide-y-0 lg:grid-cols-4 lg:divide-x">
        {[
          { label: 'Total views', value: formatNumber(stats.totalViews), tone: 'text-[#1F1C18]' },
          { label: 'Total leads', value: formatNumber(stats.totalLeads), tone: 'text-[#D96343]' },
          { label: 'All scripts', value: String(items.length), tone: 'text-[#1F1C18]' },
          { label: 'Doctor creators', value: String(influencers.length), tone: 'text-[#1F1C18]' },
        ].map((stat) => (
          <div key={stat.label} className="px-6 py-5 sm:py-6">
            <p
              className={`font-display text-[36px] font-normal leading-none tracking-[-0.025em] tabular-nums ${stat.tone}`}
            >
              {stat.value}
            </p>
            <p className="mt-2 text-[13px] text-[#6E675D]">{stat.label}</p>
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
              className="surface-card-hover group flex items-center gap-3.5 p-5 text-left"
            >
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${link.iconBg}`}
              >
                <Icon className="h-[18px] w-[18px]" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="truncate text-[14.5px] font-semibold text-[#1F1C18]">
                  {link.title}
                </h4>
                <p className="mt-0.5 truncate text-[12.5px] text-[#6E675D] tabular-nums">
                  {link.count}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#C9C0B3] transition-all group-hover:translate-x-0.5 group-hover:text-[#D96343]" />
            </button>
          )
        })}
      </section>

      {/* Recent Scripts */}
      {items.length === 0 ? (
        <section className="surface-card p-10 text-center">
          <h3 className="font-display text-[22px] font-normal text-[#1F1C18]">No scripts yet</h3>
          <p className="mx-auto mt-1 max-w-sm text-[14px] text-[#6E675D]">
            Start with an organic series, a paid ad campaign, or a quick idea.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => onNewSeries('organic')}
              className="btn-accent inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-[13px] font-semibold"
            >
              <Film className="h-4 w-4" />
              New Series
            </button>
            <button
              type="button"
              onClick={() => onNewSeries('inorganic')}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F2EC] px-4 py-2.5 text-[13px] font-semibold text-[#1F1C18] transition-colors hover:bg-[#EBE7DE]"
            >
              <Megaphone className="h-4 w-4 text-[#D96343]" />
              New Ad
            </button>
            <button
              type="button"
              onClick={onOpenQuickIdea}
              className="inline-flex items-center gap-2 rounded-xl bg-[#F4F2EC] px-4 py-2.5 text-[13px] font-semibold text-[#1F1C18] transition-colors hover:bg-[#EBE7DE]"
            >
              <Lightbulb className="h-4 w-4 text-[#6E675D]" />
              Quick Idea
            </button>
          </div>
        </section>
      ) : (
        <section className="surface-card overflow-hidden">
          <div className="flex items-center justify-between border-b border-[#EFEAE1] px-6 py-4">
            <h3 className="font-display text-[19px] font-medium tracking-[-0.015em] text-[#1F1C18]">
              Recent scripts
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('organic')}
              className="inline-flex items-center gap-1 text-[13px] font-medium text-[#D96343] transition-colors hover:text-[#B54325]"
            >
              View all
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-[#F0ECE4]">
            {recentScripts.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenItem(item)}
                className="group flex w-full items-center gap-4 px-6 py-3.5 text-left transition-colors hover:bg-[#FAF8F4]"
              >
                <div className="shrink-0">
                  <CodeBadge code={item.code} stream={item.stream} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14.5px] font-medium text-[#1F1C18] transition-colors group-hover:text-[#C35032]">
                    {item.title}
                  </p>
                  {item.apoinza_feature && (
                    <p className="mt-0.5 truncate text-[12.5px] text-[#8A8175]">
                      {item.apoinza_feature}
                    </p>
                  )}
                </div>
                <div className="hidden shrink-0 sm:block">
                  <StatusBadge status={item.status} />
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#C9C0B3] transition-transform group-hover:translate-x-0.5 group-hover:text-[#D96343]" />
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Secondary Insights & Activity */}
      {(hasChartData || activity.length > 0) && (
        <section className={`mt-10 grid grid-cols-1 gap-6 ${hasChartData ? 'lg:grid-cols-12' : ''}`}>
          {hasChartData && (
            <div className="surface-card p-6 lg:col-span-7">
              <div className="mb-5 flex items-center justify-between">
                <h3 className="font-display text-[18px] font-medium text-[#1F1C18]">
                  Views by series
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('analytics')}
                  className="text-xs font-medium text-[#D96343] hover:underline"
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
                    <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" vertical={false} />
                    <XAxis
                      dataKey="code"
                      tick={{ fill: '#6E675D', fontSize: 12, fontWeight: 500 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <YAxis
                      tick={{ fill: '#9B9388', fontSize: 12 }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#F4F2EC' }}
                      contentStyle={{
                        borderRadius: 12,
                        border: '1px solid #E8E3DA',
                        boxShadow: '0 8px 24px -10px rgba(31,28,24,0.12)',
                        fontSize: 12,
                      }}
                      formatter={(val: unknown) => [formatNumber(Number(val)), 'Views']}
                    />
                    <Bar dataKey="views" fill="#D96343" radius={[6, 6, 0, 0]} maxBarSize={44} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}

          {activity.length > 0 && (
            <div className={`surface-card p-6 ${hasChartData ? 'lg:col-span-5' : ''}`}>
              <div className="mb-4 flex items-center justify-between">
                <h3 className="font-display text-[18px] font-medium text-[#1F1C18]">
                  Recent activity
                </h3>
                <button
                  type="button"
                  onClick={() => onNavigate('activity')}
                  className="text-xs font-medium text-[#D96343] hover:underline"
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
                        <p className="text-[13px] leading-snug text-[#575046]">
                          <span className="font-semibold text-[#1F1C18]">{log.actor_name}</span>{' '}
                          {log.summary}
                        </p>
                        <p className="mt-0.5 text-xs text-[#9B9388]">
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
