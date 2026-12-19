import { useMemo } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { AlertTriangle, CheckCircle2, ExternalLink, TrendingUp } from 'lucide-react'
import type { ContentItem } from '../types/database'
import {
  formatINR,
  formatNumber,
  getCPL,
  getEngagementRate,
  safeExternalUrl,
} from '../lib/format'
import { CodeBadge } from './Badge'

export function AnalyticsView({
  items,
  onOpenItem,
}: {
  items: ContentItem[]
  onOpenItem: (item: ContentItem) => void
}) {
  const summary = useMemo(() => {
    const totalViews = items.reduce((s, i) => s + Number(i.views || 0), 0)
    const totalLeads = items.reduce((s, i) => s + Number(i.leads || 0), 0)
    const totalDemos = items.reduce((s, i) => s + Number(i.demos_booked || 0), 0)
    const totalSpend = items.reduce((s, i) => s + Number(i.ad_spend_inr || 0), 0)
    const totalWon = items.reduce((s, i) => s + Number(i.customers_won || 0), 0)
    const avgEng =
      items.length > 0
        ? (items.reduce((s, i) => s + getEngagementRate(i), 0) / items.length).toFixed(2)
        : '0.00'
    return {
      totalViews,
      totalLeads,
      totalDemos,
      totalSpend,
      totalWon,
      avgEng,
      avgCpl: totalLeads > 0 && totalSpend > 0 ? Math.round(totalSpend / totalLeads) : null,
    }
  }, [items])

  const pillarData = useMemo(() => {
    const map: Record<string, { pillar: string; views: number; leads: number; count: number }> = {}
    for (const i of items) {
      const k = i.pillar || 'Other'
      if (!map[k]) map[k] = { pillar: k, views: 0, leads: 0, count: 0 }
      map[k].views += Number(i.views || 0)
      map[k].leads += Number(i.leads || 0)
      map[k].count += 1
    }
    return Object.values(map).sort((a, b) => b.views - a.views)
  }, [items])

  const streamData = useMemo(() => {
    const org = items.filter((i) => i.stream === 'organic')
    const paid = items.filter((i) => i.stream === 'inorganic')
    return [
      {
        name: 'Organic',
        views: org.reduce((s, i) => s + Number(i.views || 0), 0),
        leads: org.reduce((s, i) => s + Number(i.leads || 0), 0),
      },
      {
        name: 'Paid Ads',
        views: paid.reduce((s, i) => s + Number(i.views || 0), 0),
        leads: paid.reduce((s, i) => s + Number(i.leads || 0), 0),
      },
    ]
  }, [items])

  const postMortems = useMemo(
    () =>
      items.filter(
        (i) => (i.went_well || '').trim() || (i.went_wrong || '').trim() || (i.next_action || '').trim(),
      ),
    [items],
  )

  if (items.length === 0) {
    return (
      <div className="surface-card px-6 py-16 text-center">
        <TrendingUp className="mx-auto h-7 w-7 text-stone-300" />
        <h2 className="mt-3 text-base font-semibold text-stone-900">No analytics yet</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-stone-500">
          Once you create and publish your first organic reel or paid ad, views, engagement rate,
          leads, CPL, and post-mortem learnings will appear here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-7">
      {/* Top KPI Row */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-5 lg:gap-5">
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Total views</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {formatNumber(summary.totalViews)}
          </p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Avg. engagement</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-teal-700 tabular-nums">
            {summary.avgEng}%
          </p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Leads / demos</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {summary.totalLeads}{' '}
            <span className="text-sm font-normal text-stone-400">/ {summary.totalDemos}</span>
          </p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Total ad spend</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {formatINR(summary.totalSpend)}
          </p>
        </div>
        <div className="surface-card p-5 sm:p-6">
          <p className="text-[13px] font-medium text-stone-500">Avg. CPL / won</p>
          <p className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-stone-900 tabular-nums">
            {summary.avgCpl !== null ? formatINR(summary.avgCpl) : '—'}{' '}
            <span className="text-sm font-normal text-stone-400">/ {summary.totalWon}</span>
          </p>
        </div>
      </section>

      {/* Charts */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="surface-card p-6 sm:p-7">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
            Organic vs Paid views
          </h3>
          <p className="mt-1 mb-5 text-[13px] text-stone-500">
            Compare organic reach against paid ad volume.
          </p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={streamData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E7E5E4" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12, fill: '#44403C', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#78716C' }}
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
                  formatter={(v: unknown) => [formatNumber(Number(v)), 'Views']}
                />
                <Bar dataKey="views" fill="#0F766E" radius={[6, 6, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-6 sm:p-7">
          <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
            Performance by content pillar
          </h3>
          <p className="mt-1 mb-5 text-[13px] text-stone-500">
            Which storytelling angle drives the strongest clinic interest.
          </p>
          <div className="space-y-4">
            {pillarData.map((p) => {
              const maxViews = Math.max(1, ...pillarData.map((x) => x.views))
              const pct = Math.round((p.views / maxViews) * 100)
              return (
                <div key={p.pillar} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="font-medium text-stone-800">{p.pillar}</span>
                    <span className="shrink-0 text-xs text-stone-500 tabular-nums">
                      {formatNumber(p.views)} views · {p.leads} leads ({p.count})
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full bg-teal-700"
                      style={{ width: `${Math.max(p.views > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Leaderboard */}
      <section className="surface-card overflow-hidden">
        <div className="flex items-center justify-between border-b border-stone-100 px-6 py-5">
          <div>
            <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
              Content leaderboard
            </h3>
            <p className="mt-0.5 text-[13px] text-stone-500">Sorted by logged views.</p>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-[13px]">
            <thead>
              <tr className="border-b border-stone-100 text-xs font-medium text-stone-500">
                <th className="px-6 py-3.5">Code</th>
                <th className="px-3 py-3.5">Title</th>
                <th className="px-3 py-3.5 text-right">Views</th>
                <th className="px-3 py-3.5 text-right">Eng. %</th>
                <th className="px-3 py-3.5 text-right">Leads</th>
                <th className="px-3 py-3.5 text-right">Spend</th>
                <th className="px-3 py-3.5 text-right">CPL</th>
                <th className="px-6 py-3.5 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {[...items]
                .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
                .map((i) => {
                  const cpl = getCPL(i)
                  return (
                    <tr
                      key={i.id}
                      onClick={() => onOpenItem(i)}
                      className="cursor-pointer transition-colors hover:bg-stone-50/80"
                    >
                      <td className="px-6 py-4">
                        <CodeBadge code={i.code} stream={i.stream} />
                      </td>
                      <td className="px-3 py-4 font-medium text-stone-900">{i.title}</td>
                      <td className="px-3 py-4 text-right font-semibold text-stone-900 tabular-nums">
                        {formatNumber(i.views)}
                      </td>
                      <td className="px-3 py-4 text-right text-stone-600 tabular-nums">
                        {getEngagementRate(i)}%
                      </td>
                      <td className="px-3 py-4 text-right font-medium text-emerald-700 tabular-nums">
                        {i.leads}
                      </td>
                      <td className="px-3 py-4 text-right text-stone-600 tabular-nums">
                        {i.ad_spend_inr ? formatINR(i.ad_spend_inr) : '—'}
                      </td>
                      <td className="px-3 py-4 text-right text-stone-600 tabular-nums">
                        {cpl !== null ? formatINR(cpl) : '—'}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {i.video_url ? (
                          <a
                            href={safeExternalUrl(i.video_url)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-medium text-teal-700 hover:underline"
                          >
                            Watch
                            <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        ) : (
                          <span className="text-stone-300">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Post-Mortem Learnings */}
      <section className="surface-card p-6 sm:p-7">
        <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
          Post-mortem learnings
        </h3>
        <p className="mt-1 text-[13px] text-stone-500">
          Notes collected after publishing so each next video outperforms the last.
        </p>

        {postMortems.length === 0 ? (
          <p className="py-10 text-center text-sm text-stone-400">
            No post-mortems logged yet. Open any script and add notes in the Analytics tab.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            {postMortems.map((pm) => (
              <div
                key={pm.id}
                onClick={() => onOpenItem(pm)}
                className="cursor-pointer rounded-xl border border-stone-200/80 bg-stone-50/40 p-5 transition-colors hover:border-teal-300 hover:bg-white"
              >
                <div className="flex items-center gap-2.5">
                  <CodeBadge code={pm.code} stream={pm.stream} />
                  <span className="truncate text-sm font-semibold text-stone-900">{pm.title}</span>
                </div>
                {pm.went_well && (
                  <p className="mt-3 flex items-start gap-2 text-[13px] leading-relaxed text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span>{pm.went_well}</span>
                  </p>
                )}
                {pm.went_wrong && (
                  <p className="mt-2 flex items-start gap-2 text-[13px] leading-relaxed text-rose-800">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                    <span>{pm.went_wrong}</span>
                  </p>
                )}
                {pm.next_action && (
                  <p className="mt-3 rounded-lg bg-white px-3 py-2 text-xs font-medium text-stone-700 border border-stone-200/60">
                    Next: {pm.next_action}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
