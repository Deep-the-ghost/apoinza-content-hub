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
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-bold text-slate-900">Founder & Team Idea Inbox</h2>
          <p className="text-xs text-slate-500">
            Drop random reel or ad ideas in 5 seconds. Promote them into a sequential Series or
            Ad Campaign when you&apos;re ready to script.
          </p>
        </div>
        <button
          onClick={onOpenQuickIdea}
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-teal-800"
        >
          <Plus className="h-3.5 w-3.5" />
          Capture Idea
        </button>
      </div>

      <div className="space-y-3">
        {inbox.map((idea) => {
          const author = profiles.find((p) => p.id === idea.created_by)
          const compatibleSeries = series.filter((s) => s.stream === idea.stream)
          const fallbackSeries = compatibleSeries[0] || series[0]
          const chosenId = targetSeriesByIdea[idea.id] || fallbackSeries?.id || ''
          const chosenSeries = series.find((s) => s.id === chosenId)

          return (
            <div
              key={idea.id}
              className="rounded-2xl border border-slate-200 bg-white p-5"
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                        idea.stream === 'organic'
                          ? 'bg-teal-50 text-teal-800'
                          : 'bg-amber-50 text-amber-800'
                      }`}
                    >
                      {idea.stream}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {idea.pillar}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600">
                      {idea.target_specialty}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{idea.title}</h3>
                  {idea.thought && (
                    <p className="text-xs leading-relaxed text-slate-600">{idea.thought}</p>
                  )}
                  <div className="flex items-center gap-2 pt-1 text-[11px] text-slate-400">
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
                        onChange={(e) =>
                          setTargetSeriesByIdea((prev) => ({
                            ...prev,
                            [idea.id]: e.target.value,
                          }))
                        }
                        className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs outline-none focus:border-teal-600"
                      >
                        {series.map((s) => (
                          <option key={s.id} value={s.id}>
                            {s.code} · {s.title}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => chosenSeries && onPromoteIdea(idea, chosenSeries)}
                        className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                      >
                        Promote
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    </>
                  ) : (
                    <button
                      onClick={onNewSeries}
                      className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-[11px] font-medium text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
                    >
                      Create a Series first to promote
                    </button>
                  )}
                  <button
                    onClick={() => onDeleteIdea(idea.id)}
                    className="rounded-xl p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                    title="Delete idea"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          )
        })}

        {inbox.length === 0 && (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
            <Lightbulb className="mx-auto h-7 w-7 text-slate-300" />
            <p className="mt-2 text-sm font-medium text-slate-700">Idea inbox is clear</p>
            <p className="mt-1 text-xs text-slate-500">
              Next time the founder drops an idea in WhatsApp, capture it here in 5 seconds.
            </p>
          </div>
        )}
      </div>

      {promoted.length > 0 && (
        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
          <p className="text-xs font-semibold text-slate-700">
            Recently Promoted ({promoted.length})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {promoted.slice(0, 8).map((p) => (
              <span
                key={p.id}
                className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-600"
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
