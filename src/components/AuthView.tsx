import { type FormEvent, useState } from 'react'
import { ArrowRight, CheckCircle2, Film, History, Lock, ShieldCheck } from 'lucide-react'
import { supabase } from '../lib/supabase'
import type { UserRole } from '../types/database'

export function AuthView() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState<UserRole>('intern')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setNotice(null)
    setLoading(true)

    try {
      if (mode === 'login') {
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        })
        if (signInErr) throw signInErr
      } else {
        if (!fullName.trim()) {
          throw new Error('Please enter your full name so edits show your name.')
        }
        const { data, error: signUpErr } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              full_name: fullName.trim(),
              role,
            },
          },
        })
        if (signUpErr) throw signUpErr
        if (data.user && !data.session) {
          setNotice(
            'Account created! Check your email to confirm your address, then sign in here.',
          )
          setMode('login')
        }
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Authentication failed.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#F6F7F8] lg:grid-cols-12">
      {/* Left studio panel */}
      <div className="relative hidden flex-col justify-between bg-[#0F2422] p-12 text-white lg:col-span-6 lg:flex">
        <div>
          <div className="inline-flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-500/20 text-teal-300 ring-1 ring-teal-400/30">
              <Film className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight">Apoinza</span>
            <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] font-medium text-teal-200">
              Content Hub
            </span>
          </div>

          <h1 className="mt-14 max-w-md text-4xl font-bold leading-[1.12] tracking-tight text-white">
            Every reel, ad, script, and result — in one calm workspace.
          </h1>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-300">
            Keep organic series, paid ad variants, founder feedback, view analytics, and
            full edit history organized so the whole Apoinza team moves fast toward 100
            paying clinics.
          </p>

          <div className="mt-10 space-y-4">
            {[
              {
                icon: CheckCircle2,
                title: 'Sequential codes that never clash',
                desc: 'Organic S01-E01, paid AD01-V1, and special SP01-E01 stay cleanly separated.',
              },
              {
                icon: History,
                title: 'Full audit trail & 1-click restore',
                desc: 'Every script edit, note, status change, and view update logs who did what and when.',
              },
              {
                icon: ShieldCheck,
                title: 'Locked inside Supabase',
                desc: 'Protected by email/password auth and PostgreSQL Row Level Security.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3">
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
                  <item.icon className="h-3.5 w-3.5" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="text-xs leading-relaxed text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-5 text-xs text-slate-400">
          apoinza.com · Internal marketing & creative operations dashboard
        </div>
      </div>

      {/* Right auth card */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6">
        <div className="w-full max-w-md">
          <div className="mb-8 flex items-center gap-2.5 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <Film className="h-5 w-5" />
            </div>
            <div>
              <p className="text-base font-bold text-slate-900">Apoinza Content Hub</p>
              <p className="text-xs text-slate-500">Scripts, analytics & team audit log</p>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm sm:p-8">
            <div className="mb-6">
              <h2 className="text-xl font-bold tracking-tight text-slate-900">
                {mode === 'login' ? 'Sign in to workspace' : 'Create your team account'}
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                {mode === 'login'
                  ? 'Use your Apoinza team email and password.'
                  : 'Your name appears on every script, note, and metric you update.'}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError(null)
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError(null)
                }}
                className={`rounded-lg py-2 text-xs font-semibold transition ${
                  mode === 'signup'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700'
                }`}
              >
                Create Account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Full Name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Deep / Rahul"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-slate-700">
                      Role
                    </label>
                    <select
                      value={role}
                      onChange={(e) => setRole(e.target.value as UserRole)}
                      className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                    >
                      <option value="founder">Founder</option>
                      <option value="intern">Intern</option>
                      <option value="editor">Editor</option>
                      <option value="team">Team</option>
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@apoinza.com"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-medium text-slate-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-800 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign In'
                    : 'Create Account & Enter'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
              <Lock className="h-3 w-3" />
              Secured by Supabase Auth & PostgreSQL RLS
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
