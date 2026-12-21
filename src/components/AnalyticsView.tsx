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
import { ExternalLink, TrendingUp } from 'lucide-react'
import type { ContentItem } from '../types/database'
import {
  formatINR,
  formatNumber,
  getCPL,
  getEngagementRate,
  safeExternalUrl,
} from '../lib/format'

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
    const avgEng =
      items.length > 0
        ? (items.reduce((s, i) => s + getEngagementRate(i), 0) / items.length).toFixed(1)
        : '0.0'
    return {
      totalViews,
      totalLeads,
      totalDemos,
      totalSpend,
      avgEng,
      avgCpl: totalLeads > 0 && totalSpend > 0 ? Math.round(totalSpend / totalLeads) : null,
    }
  }, [items])

  const pillarData = useMemo(() => {
    const map: Record<string, { pillar: string; views: number; leads: number }> = {}
    for (const i of items) {
      const k = i.pillar || 'Other'
      if (!map[k]) map[k] = { pillar: k, views: 0, leads: 0 }
      map[k].views += Number(i.views || 0)
      map[k].leads += Number(i.leads || 0)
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
      },
      {
        name: 'Paid Ads',
        views: paid.reduce((s, i) => s + Number(i.views || 0), 0),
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

  const sortedItems = useMemo(
    () => [...items].sort((a, b) => Number(b.views || 0) - Number(a.views || 0)),
    [items],
  )

  if (items.length === 0) {
    return (
      <div className="surface-card px-6 py-20 text-center">
        <TrendingUp className="mx-auto h-7 w-7 text-[#C9C1B5]" aria-hidden="true" />
        <h2 className="mt-3 font-display text-[21px] font-medium text-[#1F1C18]">No analytics yet</h2>
        <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-[#6E675D]">
          Publish your first reel or ad to see views, engagement, leads, and spend here.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Clean 4-stat top row */}
      <section className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <div className="surface-card px-6 py-5">
          <p className="font-display text-[34px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {formatNumber(summary.totalViews)}
          </p>
          <p className="mt-2 text-[13px] text-[#6E675D]">Total views</p>
        </div>

        <div className="surface-card px-6 py-5">
          <p className="font-display text-[34px] font-medium leading-none tracking-[-0.025em] text-[#D96343] tabular-nums">
            {summary.avgEng}%
          </p>
          <p className="mt-2 text-[13px] text-[#6E675D]">Avg. engagement</p>
        </div>

        <div className="surface-card px-6 py-5">
          <p className="font-display text-[34px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {summary.totalLeads}
          </p>
          <p className="mt-2 text-[13px] text-[#6E675D] tabular-nums">
            Leads{summary.totalDemos > 0 ? ` · ${summary.totalDemos} demos` : ''}
          </p>
        </div>

        <div className="surface-card px-6 py-5">
          <p className="font-display text-[34px] font-medium leading-none tracking-[-0.025em] text-[#1F1C18] tabular-nums">
            {formatINR(summary.totalSpend)}
          </p>
          <p className="mt-2 text-[13px] text-[#6E675D] tabular-nums">
            Ad spend{summary.avgCpl !== null ? ` · ${formatINR(summary.avgCpl)} CPL` : ''}
          </p>
        </div>
      </section>

      {/* Airy Charts */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className="surface-card p-6 sm:p-7">
          <h3 className="font-display text-[20px] font-medium tracking-[-0.015em] text-[#1F1C18]">
            Organic vs Paid
          </h3>
          <p className="mt-0.5 mb-6 text-[13px] text-[#6E675D]">Views by channel</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={streamData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDE8E0" vertical={false} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 12.5, fill: '#464038', fontWeight: 500 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12, fill: '#8A8175' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: '#F4F2EC' }}
                  contentStyle={{
                    borderRadius: 12,
                    border: '1px solid #E8E3DA',
                    boxShadow: '0 8px 24px -10px rgba(31,28,24,0.14)',
                    fontSize: 12.5,
                  }}
                  formatter={(v: unknown) => [formatNumber(Number(v)), 'Views']}
                />
                <Bar dataKey="views" fill="#D96343" radius={[8, 8, 0, 0]} maxBarSize={72} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="surface-card p-6 sm:p-7">
          <h3 className="font-display text-[20px] font-medium tracking-[-0.015em] text-[#1F1C18]">
            Views by pillar
          </h3>
          <p className="mt-0.5 mb-6 text-[13px] text-[#6E675D]">Top storytelling angles</p>
          <div className="space-y-4">
            {pillarData.map((p) => {
              const maxViews = Math.max(1, ...pillarData.map((x) => x.views))
              const pct = Math.round((p.views / maxViews) * 100)
              return (
                <div key={p.pillar} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
                    <span className="font-medium text-[#1F1C18]">{p.pillar}</span>
                    <span className="shrink-0 text-[12.5px] text-[#6E675D] tabular-nums">
                      {formatNumber(p.views)} · {p.leads} leads
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F2EC]">
                    <div
                      className="h-full rounded-full bg-[#D96343]"
                      style={{ width: `${Math.max(p.views > 0 ? 4 : 0, pct)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Simple Scannable Performance Table */}
      <section className="surface-card overflow-hidden">
        <div className="border-b border-[#E8E3DA] px-6 py-5">
          <h3 className="font-display text-[20px] font-medium tracking-[-0.015em] text-[#1F1C18]">
            Performance
          </h3>
          <p className="mt-0.5 text-[13px] text-[#6E675D]">Every video sorted by views</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-[13.5px]">
            <thead>
              <tr className="border-b border-[#E8E3DA] bg-[#FAF9F6] text-[11px] font-semibold tracking-[0.06em] text-[#6E675D] uppercase">
                <th className="px-6 py-3.5">Video</th>
                <th className="px-4 py-3.5 text-right">Views</th>
                <th className="px-4 py-3.5 text-right">Eng.</th>
                <th className="px-4 py-3.5 text-right">Leads</th>
                <th className="px-4 py-3.5 text-right">Spend</th>
                <th className="px-4 py-3.5 text-right">CPL</th>
                <th className="px-6 py-3.5 text-right">Link</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE1]">
              {sortedItems.map((i) => {
                const cpl = getCPL(i)
                return (
                  <tr
                    key={i.id}
                    onClick={() => onOpenItem(i)}
                    className="cursor-pointer transition-colors hover:bg-[#F4F2EC]"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-baseline gap-2.5">
                        <span className="shrink-0 font-mono text-[12px] font-medium text-[#9B9388]">
                          {i.code}
                        </span>
                        <span className="font-medium text-[#1F1C18]">{i.title}</span>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-[#1F1C18] tabular-nums">
                      {formatNumber(i.views)}
                    </td>
                    <td className="px-4 py-4 text-right text-[#575046] tabular-nums">
                      {getEngagementRate(i)}%
                    </td>
                    <td className="px-4 py-4 text-right font-medium text-[#D96343] tabular-nums">
                      {i.leads}
                    </td>
                    <td className="px-4 py-4 text-right text-[#575046] tabular-nums">
                      {i.ad_spend_inr ? formatINR(i.ad_spend_inr) : '—'}
                    </td>
                    <td className="px-4 py-4 text-right text-[#575046] tabular-nums">
                      {cpl !== null ? formatINR(cpl) : '—'}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {i.video_url ? (
                        <a
                          href={safeExternalUrl(i.video_url)}
                          target="_blank"
                          rel="noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#D96343] hover:underline"
                        >
                          Watch
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <span className="text-[#C9C1B5]">—</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Learnings */}
      {postMortems.length > 0 && (
        <section className="surface-card p-6 sm:p-7">
          <h3 className="font-display text-[20px] font-medium tracking-[-0.015em] text-[#1F1C18]">
            Learnings
          </h3>
          <p className="mt-0.5 mb-5 text-[13px] text-[#6E675D]">Notes from published videos</p>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {postMortems.map((pm) => (
              <div
                key={pm.id}
                onClick={() => onOpenItem(pm)}
                className="surface-inset cursor-pointer border border-[#EFEAE1] p-5 transition hover:border-[#E9BFB0] hover:bg-[#EFEAE1]/80"
              >
                <div className="flex items-baseline gap-2">
                  <span className="font-mono text-[12px] text-[#9B9388]">{pm.code}</span>
                  <span className="truncate text-[14px] font-semibold text-[#1F1C18]">
                    {pm.title}
                  </span>
                </div>
                {pm.went_well && (
                  <p className="mt-2.5 text-[13px] leading-relaxed text-emerald-800">
                    <span className="font-medium">Worked:</span> {pm.went_well}
                  </p>
                )}
                {pm.went_wrong && (
                  <p className="mt-1.5 text-[13px] leading-relaxed text-rose-700">
                    <span className="font-medium">Improve:</span> {pm.went_wrong}
                  </p>
                )}
                {pm.next_action && (
                  <p className="mt-2 text-[13px] font-medium text-[#464038]">
                    Next: {pm.next_action}
                  </p>
                )}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
