import { useMemo, useState } from 'react'
import { History, Search } from 'lucide-react'
import type { ActivityLog, Profile } from '../types/database'
import { formatDate, formatRelativeTime } from '../lib/format'
import { Avatar } from './Badge'

const ACTION_BADGE: Record<string, string> = {
  created: 'bg-teal-50 text-teal-800 border-teal-200',
  updated: 'bg-sky-50 text-sky-800 border-sky-200',
  approved: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  status_changed: 'bg-indigo-50 text-indigo-800 border-indigo-200',
  note_added: 'bg-amber-50 text-amber-800 border-amber-200',
  metrics_updated: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  deleted: 'bg-rose-50 text-rose-800 border-rose-200',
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
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-teal-700" />
          <h2 className="text-base font-bold text-slate-900">
            Team Audit Trail (Who Did What)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Append-only record written automatically by PostgreSQL triggers whenever anyone
          creates, edits, comments, approves, or updates metrics. Cannot be forged or erased.
        </p>

        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search person, content code, or action..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm outline-none focus:border-teal-600"
            />
          </div>
          <select
            value={actorFilter}
            onChange={(e) => setActorFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="all">All Team Members</option>
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {p.full_name} ({p.role})
              </option>
            ))}
          </select>
          <select
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 outline-none"
          >
            <option value="all">All Actions</option>
            <option value="created">Created</option>
            <option value="updated">Edited</option>
            <option value="approved">Approved</option>
            <option value="status_changed">Status Changed</option>
            <option value="note_added">Note Added</option>
            <option value="metrics_updated">Metrics Updated</option>
            <option value="deleted">Deleted</option>
          </select>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white">
        <div className="divide-y divide-slate-100">
          {filtered.map((log) => {
            const actor = profiles.find((p) => p.id === log.actor_id)
            const badge =
              ACTION_BADGE[log.action] || 'bg-slate-100 text-slate-700 border-slate-200'
            return (
              <div key={log.id} className="flex items-start gap-3 px-5 py-3.5">
                <Avatar profile={actor} name={log.actor_name} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-900">
                      {log.actor_name}
                    </span>
                    {log.actor_email && (
                      <span className="text-[11px] text-slate-400">{log.actor_email}</span>
                    )}
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold capitalize ${badge}`}
                    >
                      {log.action.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-700">{log.summary}</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[11px] font-medium text-slate-500">
                    {formatRelativeTime(log.created_at)}
                  </p>
                  <p className="text-[10px] text-slate-400">{formatDate(log.created_at)}</p>
                </div>
              </div>
            )
          })}
          {filtered.length === 0 && (
            <p className="px-5 py-12 text-center text-xs text-slate-400">
              No activity matches your filters yet.
            </p>
          )}
        </div>
      </div>
    </div>
  )
}
