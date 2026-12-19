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
        ? (
            items.reduce((s, i) => s + getEngagementRate(i), 0) / items.length
          ).toFixed(2)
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
        name: 'Inorganic (Ads)',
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
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-16 text-center">
        <TrendingUp className="mx-auto h-8 w-8 text-slate-300" />
        <h2 className="mt-3 text-base font-bold text-slate-900">No analytics yet</h2>
        <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-slate-500">
          Once you create and publish your first organic reel or paid ad, views, engagement rate,
          leads, CPL, and post-mortem learnings will show up here automatically.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Top KPI strip */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Views</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {formatNumber(summary.totalViews)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Avg. Engagement</p>
          <p className="mt-1.5 text-2xl font-bold text-teal-700 tabular-nums">
            {summary.avgEng}%
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Leads / Demos</p>
          <p className="mt-1.5 text-2xl font-bold text-emerald-700 tabular-nums">
            {summary.totalLeads}{' '}
            <span className="text-sm font-medium text-slate-400">/ {summary.totalDemos}</span>
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Total Ad Spend</p>
          <p className="mt-1.5 text-2xl font-bold text-amber-700 tabular-nums">
            {formatINR(summary.totalSpend)}
          </p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-[11px] font-medium text-slate-500">Avg CPL / Won</p>
          <p className="mt-1.5 text-2xl font-bold text-slate-900 tabular-nums">
            {summary.avgCpl !== null ? formatINR(summary.avgCpl) : '—'}{' '}
            <span className="text-sm font-medium text-slate-400">/ {summary.totalWon} won</span>
          </p>
        </div>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">Organic vs Inorganic Views</h3>
          <p className="mb-4 text-xs text-slate-500">
            Compare free organic reach against paid ad volume.
          </p>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={streamData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E5E7EB" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#334155' }} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} axisLine={false} />
                <Tooltip formatter={(v: unknown) => formatNumber(Number(v))} />
                <Bar dataKey="views" fill="#0F766E" radius={[8, 8, 0, 0]} maxBarSize={64} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <h3 className="text-sm font-semibold text-slate-900">Performance by Content Pillar</h3>
          <p className="mb-4 text-xs text-slate-500">
            See which storytelling angle actually drives clinic interest.
          </p>
          <div className="space-y-3 pt-1">
            {pillarData.map((p) => {
              const maxViews = Math.max(1, ...pillarData.map((x) => x.views))
              const pct = Math.round((p.views / maxViews) * 100)
              return (
                <div key={p.pillar} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{p.pillar}</span>
                    <span className="text-slate-500 tabular-nums">
                      {formatNumber(p.views)} views · {p.leads} leads ({p.count})
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-teal-600"
                      style={{ width: `${Math.max(p.views > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Full Leaderboard */}
      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-teal-700" />
            <h3 className="text-sm font-semibold text-slate-900">
              Video Performance Leaderboard
            </h3>
          </div>
          <span className="text-xs text-slate-400">Sorted by views</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 font-semibold text-slate-500">
                <th className="px-5 py-3">Code</th>
                <th className="px-3 py-3">Title</th>
                <th className="px-3 py-3 text-right">Views</th>
                <th className="px-3 py-3 text-right">Eng. %</th>
                <th className="px-3 py-3 text-right">Leads</th>
                <th className="px-3 py-3 text-right">Spend</th>
                <th className="px-3 py-3 text-right">CPL</th>
                <th className="px-5 py-3 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[...items]
                .sort((a, b) => Number(b.views || 0) - Number(a.views || 0))
                .map((i) => {
                  const cpl = getCPL(i)
                  return (
                    <tr
                      key={i.id}
                      onClick={() => onOpenItem(i)}
                      className="cursor-pointer transition hover:bg-slate-50"
                    >
                      <td className="px-5 py-3">
                        <CodeBadge code={i.code} stream={i.stream} />
                      </td>
                      <td className="px-3 py-3 font-medium text-slate-900">{i.title}</td>
                      <td className="px-3 py-3 text-right font-semibold tabular-nums">
                        {formatNumber(i.views)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {getEngagementRate(i)}%
                      </td>
                      <td className="px-3 py-3 text-right font-semibold text-emerald-700 tabular-nums">
                        {i.leads}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {i.ad_spend_inr ? formatINR(i.ad_spend_inr) : '—'}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {cpl !== null ? formatINR(cpl) : '—'}
                      </td>
                      <td className="px-5 py-3 text-right">
                        {i.video_url ? (
                          <a
                            href={safeExternalUrl(i.video_url)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 text-sky-700 hover:underline"
                          >
                            Watch
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        ) : (
                          <span className="text-slate-300">—</span>
                        )}
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Post-Mortem Learnings Digest */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">
          Post-Mortem Learnings Wall
        </h3>
        <p className="mt-0.5 text-xs text-slate-500">
          Every &ldquo;what went well&rdquo; and &ldquo;what went wrong&rdquo; note collected in
          one place so every next reel beats the last one.
        </p>

        {postMortems.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-400">
            No post-mortems logged yet. After publishing a video, open it → Analytics &
            Post-Mortem tab to log what worked and what didn&apos;t.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
            {postMortems.map((pm) => (
              <div
                key={pm.id}
                onClick={() => onOpenItem(pm)}
                className="cursor-pointer rounded-xl border border-slate-200 p-4 transition hover:border-teal-300"
              >
                <div className="flex items-center gap-2">
                  <CodeBadge code={pm.code} stream={pm.stream} />
                  <span className="truncate text-xs font-semibold text-slate-900">
                    {pm.title}
                  </span>
                </div>
                {pm.went_well && (
                  <p className="mt-2.5 flex items-start gap-1.5 text-xs text-emerald-800">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{pm.went_well}</span>
                  </p>
                )}
                {pm.went_wrong && (
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs text-rose-800">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{pm.went_wrong}</span>
                  </p>
                )}
                {pm.next_action && (
                  <p className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] font-medium text-slate-700">
                    Next: {pm.next_action}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
