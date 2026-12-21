import { useState } from 'react'
import { ArrowRight, Lightbulb, Plus, Trash2 } from 'lucide-react'
import type { Profile, QuickIdea, Series } from '../types/database'
import { formatRelativeTime } from '../lib/format'

export function IdeaInboxView({
  ideas,
  series,
  profiles,
  onOpenQuickIdea,
  onPromoteIdea,
  onDeleteIdea,
  onNewSeries,
}: {
  ideas: QuickIdea[]
  series: Series[]
  profiles: Profile[]
  onOpenQuickIdea: () => void
  onPromoteIdea: (idea: QuickIdea, series: Series) => Promise<void>
  onDeleteIdea: (id: string) => Promise<void>
  onNewSeries: () => void
}) {
  const [targetSeriesByIdea, setTargetSeriesByIdea] = useState<Record<string, string>>({})
  const inbox = ideas.filter((i) => i.status === 'inbox')
  const promoted = ideas.filter((i) => i.status === 'promoted')

  return (
    <div className="space-y-6">
      {/* Simple 1-line Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.02em] text-[#1F1C18]">
            Quick captures
          </h2>
          <span className="text-[13px] text-[#6E675D] tabular-nums">
            {inbox.length} waiting
          </span>
        </div>

        <button
          type="button"
          onClick={onOpenQuickIdea}
          className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-[13px] font-semibold"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          New Idea
        </button>
      </div>

      {/* Minimalist Quick-Capture Cards */}
      {inbox.length > 0 ? (
        <div className="space-y-3.5">
          {inbox.map((idea) => {
            const author = profiles.find((p) => p.id === idea.created_by)
            const compatibleSeries = series.filter((s) => s.stream === idea.stream)
            const fallbackSeries = compatibleSeries[0] || series[0]
            const chosenId = targetSeriesByIdea[idea.id] || fallbackSeries?.id || ''
            const chosenSeries = series.find((s) => s.id === chosenId)

            return (
              <div key={idea.id} className="surface-card p-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex items-center gap-2 text-[12px] text-[#6E675D]">
                      <span className="font-medium text-[#464038]">
                        {idea.stream === 'organic' ? 'Organic' : 'Paid Ad'}
                      </span>
                      {idea.pillar && (
                        <>
                          <span className="text-[#C9C1B5]">·</span>
                          <span>{idea.pillar}</span>
                        </>
                      )}
                      <span className="text-[#C9C1B5]">·</span>
                      <span>
                        {author?.full_name || 'Team'}, {formatRelativeTime(idea.created_at)}
                      </span>
                    </div>

                    <h3 className="font-display text-[19px] font-medium leading-snug tracking-[-0.015em] text-[#1F1C18]">
                      {idea.title}
                    </h3>

                    {idea.thought && (
                      <p className="max-w-2xl text-[13.5px] leading-[1.68] text-[#575046]">
                        {idea.thought}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-2">
                    {series.length > 0 ? (
                      <>
                        <select
                          value={chosenId}
                          aria-label="Target series"
                          onChange={(e) =>
                            setTargetSeriesByIdea((prev) => ({
                              ...prev,
                              [idea.id]: e.target.value,
                            }))
                          }
                          className="rounded-xl border border-[#E8E3DA] bg-[#F4F2EC] px-3 py-2 text-[13px] text-[#464038] outline-none focus:border-[#D96343] focus:bg-white"
                        >
                          {series.map((s) => (
                            <option key={s.id} value={s.id}>
                              {s.code} · {s.title}
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => chosenSeries && onPromoteIdea(idea, chosenSeries)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1C18] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#332E28]"
                        >
                          Turn into Script
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={onNewSeries}
                        className="rounded-xl bg-[#1F1C18] px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-[#332E28]"
                      >
                        Create a series first
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteIdea(idea.id)}
                      className="rounded-xl p-2 text-[#9B9388] transition hover:bg-rose-50 hover:text-rose-600"
                      title="Delete idea"
                      aria-label="Delete idea"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      ) : (
        <div className="surface-card px-6 py-16 text-center">
          <Lightbulb className="mx-auto h-7 w-7 text-[#C9C1B5]" aria-hidden="true" />
          <p className="mt-3 font-display text-[20px] font-medium text-[#1F1C18]">Inbox is clear</p>
          <p className="mx-auto mt-1 max-w-sm text-[13.5px] leading-relaxed text-[#6E675D]">
            Drop a quick reel or ad idea here and turn it into a script later.
          </p>
        </div>
      )}

      {/* Quiet Promoted History */}
      {promoted.length > 0 && (
        <div className="pt-2">
          <p className="mb-2.5 text-[11px] font-semibold tracking-[0.06em] text-[#9B9388] uppercase">
            Moved to scripts ({promoted.length})
          </p>
          <div className="flex flex-wrap gap-2">
            {promoted.slice(0, 8).map((p) => (
              <span
                key={p.id}
                className="rounded-lg border border-[#E8E3DA] bg-white px-3 py-1.5 text-[12.5px] text-[#6E675D]"
              >
                {p.title}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
