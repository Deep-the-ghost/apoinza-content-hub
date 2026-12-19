import { type FormEvent, useState } from 'react'
import { ArrowRight, Lock } from 'lucide-react'
import { supabase } from '../lib/supabase'

export function AuthView() {
  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [fullName, setFullName] = useState('')
  const [role, setRole] = useState('')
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
              role: role.trim(),
            },
          },
        })
        if (signUpErr) throw signUpErr
        if (data.user && !data.session) {
          setNotice('Account created. Check your email to confirm, then sign in here.')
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
    <div className="flex min-h-screen items-center justify-center bg-[#F4F3EF] px-5 py-10">
      <div className="w-full max-w-[420px]">
        {/* Obsidian-accented Sign-in Card */}
        <div className="overflow-hidden rounded-2xl border border-slate-900/[0.08] bg-white shadow-[0_20px_50px_-24px_rgba(15,23,42,0.28)]">
          {/* Sleek Obsidian Top Band */}
          <div className="surface-obsidian px-8 py-7 text-white">
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0F766E] text-white shadow-sm">
                <span className="text-[15px] font-bold">A</span>
              </div>
              <div>
                <p className="text-[15px] font-semibold tracking-[-0.015em] text-white">
                  Apoinza Content Hub
                </p>
                <p className="text-[12px] text-slate-400">
                  Scripts, ads, outreach &amp; results
                </p>
              </div>
            </div>
          </div>

          <div className="p-8">
            <div className="mb-6 grid grid-cols-2 rounded-xl bg-[#F4F3EF] p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError(null)
                }}
                className={`rounded-lg py-2 text-[13px] font-medium transition ${
                  mode === 'login'
                    ? 'bg-white font-semibold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup')
                  setError(null)
                }}
                className={`rounded-lg py-2 text-[13px] font-medium transition ${
                  mode === 'signup'
                    ? 'bg-white font-semibold text-[#0F172A] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700"
              >
                {error}
              </div>
            )}

            {notice && (
              <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-medium text-emerald-800">
                {notice}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-[12.5px] font-medium text-slate-600">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Deep / Rahul"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/12"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[12.5px] font-medium text-slate-600">
                      Role
                    </label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Founder"
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/12"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-slate-600">
                  Email
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@apoinza.com"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/12"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[12.5px] font-medium text-slate-600">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-[13.5px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-teal-600 focus:ring-2 focus:ring-teal-600/12"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#0F172A] px-4 py-2.5 text-[13.5px] font-semibold text-white transition hover:bg-slate-800 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait…'
                  : mode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
                {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-[12px] text-slate-400">
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Private Apoinza team workspace
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
