import { useState } from 'react'
import { ArrowRight, Lightbulb, Plus, Trash2 } from 'lucide-react'
import type { Profile, QuickIdea, Series } from '../types/database'
import { formatRelativeTime } from '../lib/format'
import { Avatar } from './Badge'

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
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm leading-relaxed text-stone-500">
            Capture rough reel or ad thoughts in seconds. Promote them into a series when ready to
            script.
          </p>
        </div>
        <button
          onClick={onOpenQuickIdea}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-[13px] font-semibold text-white transition-colors hover:bg-teal-800"
        >
          <Plus className="h-4 w-4" />
          Capture Idea
        </button>
      </div>

      <div className="space-y-4">
        {inbox.map((idea) => {
          const author = profiles.find((p) => p.id === idea.created_by)
          const compatibleSeries = series.filter((s) => s.stream === idea.stream)
          const fallbackSeries = compatibleSeries[0] || series[0]
          const chosenId = targetSeriesByIdea[idea.id] || fallbackSeries?.id || ''
          const chosenSeries = series.find((s) => s.id === chosenId)

          return (
            <div key={idea.id} className="surface-card p-6">
              <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                <div className="min-w-0 flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-xs font-medium capitalize ${
                        idea.stream === 'organic'
                          ? 'border-teal-200/70 bg-teal-50/80 text-teal-800'
                          : 'border-amber-200/70 bg-amber-50/80 text-amber-800'
                      }`}
                    >
                      {idea.stream === 'organic' ? 'Organic' : 'Paid Ad'}
                    </span>
                    <span className="text-xs text-stone-400">
                      {idea.pillar} · {idea.target_specialty}
                    </span>
                  </div>

                  <h3 className="text-[16px] font-semibold tracking-[-0.015em] text-stone-900">
                    {idea.title}
                  </h3>
                  {idea.thought && (
                    <p className="prose-brief">{idea.thought}</p>
                  )}

                  <div className="flex items-center gap-2 pt-1 text-xs text-stone-400">
                    <Avatar profile={author} size="xs" />
                    <span>
                      {author?.full_name || 'Team'} · {formatRelativeTime(idea.created_at)}
                    </span>
                  </div>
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
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-[13px] text-stone-700 outline-none focus:border-teal-600"
                      >
                        {series.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} · {s.title}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => chosenSeries && onPromoteIdea(idea, chosenSeries)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-stone-900 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-stone-800"
                      >
                        Promote
                        <ArrowRight className="h-3.5 w-3.5" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={onNewSeries}
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2 text-xs font-medium text-stone-600 transition-colors hover:bg-stone-100 hover:text-stone-900"
                    >
                      Create a series first
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteIdea(idea.id)}
                    className="rounded-xl p-2 text-stone-400 transition-colors hover:bg-rose-50 hover:text-rose-600"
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

        {inbox.length === 0 && (
          <div className="surface-card px-6 py-14 text-center">
            <Lightbulb className="mx-auto h-7 w-7 text-stone-300" />
            <p className="mt-3 text-base font-semibold text-stone-900">Idea inbox is clear</p>
            <p className="mx-auto mt-1 max-w-md text-sm text-stone-500">
              Capture your next reel or ad concept before it slips away.
            </p>
          </div>
        )}
      </div>

      {promoted.length > 0 && (
        <div className="surface-card bg-stone-50/70 p-6">
          <p className="text-xs font-semibold text-stone-600">
            Recently promoted ({promoted.length})
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {promoted.slice(0, 8).map((p) => (
              <span
                key={p.id}
                className="rounded-lg border border-stone-200/80 bg-white px-3 py-1.5 text-[13px] text-stone-600"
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
