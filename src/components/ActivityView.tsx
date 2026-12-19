import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import type { ActivityLog, Profile } from '../types/database'
import { formatDate, formatRelativeTime } from '../lib/format'
import { Avatar } from './Badge'

const ACTION_BADGE: Record<string, string> = {
  created: 'bg-teal-50/80 text-teal-800 border-teal-200/70',
  updated: 'bg-stone-100 text-stone-700 border-stone-200',
  approved: 'bg-emerald-50/80 text-emerald-800 border-emerald-200/70',
  status_changed: 'bg-stone-100 text-stone-800 border-stone-200',
  note_added: 'bg-amber-50/80 text-amber-800 border-amber-200/70',
  metrics_updated: 'bg-teal-50/60 text-teal-800 border-teal-200/60',
  deleted: 'bg-rose-50/80 text-rose-800 border-rose-200/70',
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
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <p className="text-sm text-stone-500">
          Automatic audit record of every script edit, note, approval, and status change.
        </p>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1 sm:w-64 sm:flex-none">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search person, code, action..."
              className="w-full rounded-xl border border-stone-200/90 bg-white py-2 pl-9 pr-3 text-[13px] text-stone-900 placeholder:text-stone-400 outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
            />
          </div>
          <select
            value={actorFilter}
            aria-label="Filter by team member"
            onChange={(e) => setActorFilter(e.target.value)}
            className="rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-[13px] font-medium text-stone-700 outline-none focus:border-teal-600"
          >
            <option value="all">All members</option>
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
            className="rounded-xl border border-stone-200/90 bg-white px-3 py-2 text-[13px] font-medium text-stone-700 outline-none focus:border-teal-600"
          >
            <option value="all">All actions</option>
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

      <div className="surface-card overflow-hidden">
        <div className="divide-y divide-stone-100">
          {filtered.map((log) => {
            const actor = profiles.find((p) => p.id === log.actor_id)
            const badge =
              ACTION_BADGE[log.action] || 'bg-stone-100 text-stone-700 border-stone-200'
            return (
              <div
                key={log.id}
                className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-start sm:gap-4"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3.5">
                  <Avatar profile={actor} name={log.actor_name} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[13.5px] font-semibold text-stone-900">
                        {log.actor_name}
                      </span>
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${badge}`}
                      >
                        {log.action.replace('_', ' ')}
                      </span>
                      {log.entity_code && (
                        <span className="font-mono text-[11px] text-stone-400">
                          {log.entity_code}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[13px] leading-relaxed text-stone-600">{log.summary}</p>
                  </div>
                </div>
                <div className="shrink-0 pl-10 text-left sm:pl-0 sm:text-right">
                  <p className="text-xs font-medium text-stone-500">
                    {formatRelativeTime(log.created_at)}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-400">{formatDate(log.created_at)}</p>
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <p className="px-6 py-14 text-center text-sm text-stone-400">
              No activity matches your filters yet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
