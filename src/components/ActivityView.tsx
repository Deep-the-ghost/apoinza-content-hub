import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { ActivityLog, Profile } from '../types/database'
import { formatDate, formatRelativeTime } from '../lib/format'
import { Avatar } from './Badge'

const ACTION_LABEL: Record<string, string> = {
  created: 'created',
  updated: 'edited',
  approved: 'approved',
  status_changed: 'changed status',
  note_added: 'added a note',
  metrics_updated: 'updated metrics',
  deleted: 'deleted',
}

export function ActivityView({
  activity,
  profiles,
}: {
  activity: ActivityLog[]
  profiles: Profile[]
}) {
  const [actorFilter, setActorFilter] = useState('all')
  const [actionFilter, setActionFilter] = useState('all')
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return activity.filter((log) => {
      if (actorFilter !== 'all' && log.actor_id !== actorFilter) return false
      if (actionFilter !== 'all' && log.action !== actionFilter) return false
      if (!q) return true
      return (
        log.summary.toLowerCase().includes(q) ||
        log.actor_name.toLowerCase().includes(q) ||
        log.entity_code.toLowerCase().includes(q)
      )
    })
  }, [activity, actorFilter, actionFilter, query])

  return (
    <div className="space-y-6">
      {/* Simple 1-line Header & Filters */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-baseline gap-3">
          <h2 className="font-display text-[24px] font-medium tracking-[-0.02em] text-[#1F1C18]">
            Recent activity
          </h2>
          <span className="text-[13px] text-[#6E675D] tabular-nums">
            {filtered.length} updates
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[200px] flex-1 sm:w-56 sm:flex-none">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9B9388]"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search updates…"
              className="w-full rounded-xl border border-[#E8E3DA] bg-white py-2 pl-9 pr-3 text-[13px] text-[#1F1C18] placeholder:text-[#9B9388] outline-none focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
            />
          </div>
          <select
            value={actorFilter}
            aria-label="Filter by team member"
            onChange={(e) => setActorFilter(e.target.value)}
            className="rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 text-[13px] font-medium text-[#464038] outline-none focus:border-[#D96343]"
          >
            <option value="all">Everyone</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name}
              </option>
            ))}
          </select>
          <select
            value={actionFilter}
            aria-label="Filter by action"
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-[#E8E3DA] bg-white px-3 py-2 text-[13px] font-medium text-[#464038] outline-none focus:border-[#D96343]"
          >
            <option value="all">All changes</option>
            <option value="created">Created</option>
            <option value="updated">Edited</option>
            <option value="approved">Approved</option>
            <option value="status_changed">Status changed</option>
            <option value="note_added">Note added</option>
            <option value="metrics_updated">Metrics updated</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>
      </div>

      {/* Calm Vertical Timeline */}
      <div className="surface-card px-6 py-2 sm:px-8">
        {filtered.length > 0 ? (
          <ol className="relative divide-y divide-[#EFEAE1]">
            {filtered.map((log) => {
              const actor = profiles.find((p) => p.id === log.actor_id)
              const verb = ACTION_LABEL[log.action] || log.action.replace('_', ' ')
              return (
                <li
                  key={log.id}
                  className="flex flex-col gap-2 py-4.5 sm:flex-row sm:items-start sm:justify-between sm:gap-6"
                >
                  <div className="flex min-w-0 items-start gap-3.5">
                    <div className="mt-0.5 shrink-0">
                      <Avatar profile={actor} name={log.actor_name} size="sm" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[13.5px] leading-snug text-[#464038]">
                        <span className="font-semibold text-[#1F1C18]">{log.actor_name}</span>{' '}
                        <span className="text-[#6E675D]">{verb}</span>
                        {log.entity_code && (
                          <span className="ml-1.5 font-mono text-[12px] text-[#9B9388]">
                            {log.entity_code}
                          </span>
                        )}
                      </p>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[#6E675D]">
                        {log.summary}
                      </p>
                    </div>
                  </div>

                  <div
                    title={formatDate(log.created_at)}
                    className="shrink-0 pl-11 text-[12px] text-[#9B9388] tabular-nums sm:pl-0 sm:pt-0.5 sm:text-right"
                  >
                    {formatRelativeTime(log.created_at)}
                  </div>
                </li>
              )
            })}
          </ol>
        ) : (
          <p className="py-16 text-center text-[13.5px] text-[#9B9388]">
            No activity matches your filters yet.
          </p>
        )}
      </div>
    </div>
  )
}
