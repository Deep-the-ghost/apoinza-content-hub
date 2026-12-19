import { type FormEvent, useState } from 'react'
import { ArrowRight, CheckCircle2, History, Lock, ShieldCheck } from 'lucide-react'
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
          setNotice(
            'Account created. Check your email to confirm your address, then sign in here.',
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
    <div className="grid min-h-screen grid-cols-1 bg-[#F8F8F6] lg:grid-cols-12">
      {/* Left Editorial Studio Panel */}
      <div className="relative hidden flex-col justify-between bg-[#0F2422] p-14 text-white lg:col-span-6 lg:flex">
        <div>
          <div className="inline-flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-600 text-white">
              <span className="text-base font-bold">A</span>
            </div>
            <div>
              <p className="text-[16px] font-semibold tracking-[-0.02em]">Apoinza</p>
              <p className="text-xs text-teal-200/80">Content Hub</p>
            </div>
          </div>

          <h1 className="mt-16 max-w-md text-[38px] font-semibold leading-[1.14] tracking-[-0.03em] text-white">
            Every script, ad, roadmap, and result in one calm studio.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-stone-300">
            Organize organic series, paid campaigns, creator outreach, and live team feedback as
            Apoinza scales from 12 to 100 paying clinics.
          </p>

          <div className="mt-12 space-y-5">
            {[
              {
                icon: CheckCircle2,
                title: 'Clean sequential codes',
                desc: 'Organic S01-E01, paid AD01-V01, and special SP01-E01 stay clearly organized.',
              },
              {
                icon: History,
                title: 'Full audit trail',
                desc: 'Every edit, note, status change, and view update records who made it and when.',
              },
              {
                icon: ShieldCheck,
                title: 'Private team workspace',
                desc: 'Protected access strictly for Apoinza founders and team members.',
              },
            ].map((item) => (
              <div key={item.title} className="flex items-start gap-3.5">
                <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-teal-500/15 text-teal-300">
                  <item.icon className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">{item.title}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-stone-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="border-t border-white/10 pt-6 text-xs text-stone-400">
          apoinza.com · Internal marketing and creative operations
        </div>
      </div>

      {/* Right Auth Card */}
      <div className="flex items-center justify-center p-6 sm:p-10 lg:col-span-6">
        <div className="w-full max-w-[420px]">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-700 text-white">
              <span className="text-base font-bold">A</span>
            </div>
            <div>
              <p className="text-base font-semibold text-stone-900">Apoinza Content Hub</p>
              <p className="text-xs text-stone-500">Scripts, roadmap and team audit log</p>
            </div>
          </div>

          <div className="surface-card p-8">
            <div className="mb-6">
              <h2 className="text-[22px] font-semibold tracking-[-0.02em] text-stone-900">
                {mode === 'login' ? 'Sign in to workspace' : 'Create team account'}
              </h2>
              <p className="mt-1.5 text-[13px] text-stone-500">
                {mode === 'login'
                  ? 'Use your Apoinza team email and password.'
                  : 'Your name appears on every script, note, and update.'}
              </p>
            </div>

            <div className="mb-6 grid grid-cols-2 rounded-xl bg-stone-100 p-1">
              <button
                type="button"
                onClick={() => {
                  setMode('login')
                  setError(null)
                }}
                className={`rounded-lg py-2 text-[13px] font-medium transition-colors ${
                  mode === 'login'
                    ? 'bg-white font-semibold text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-stone-500 hover:text-stone-700'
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
                className={`rounded-lg py-2 text-[13px] font-medium transition-colors ${
                  mode === 'signup'
                    ? 'bg-white font-semibold text-stone-900 shadow-[0_1px_2px_rgba(0,0,0,0.06)]'
                    : 'text-stone-500 hover:text-stone-700'
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-[13px] font-medium text-rose-700">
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
                    <label className="mb-1.5 block text-[13px] font-medium text-stone-700">
                      Full name
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Deep / Rahul"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-[13px] font-medium text-stone-700">
                      Role
                    </label>
                    <input
                      type="text"
                      value={role}
                      onChange={(e) => setRole(e.target.value)}
                      placeholder="Founder"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-stone-700">
                  Email address
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@apoinza.com"
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-[13px] font-medium text-stone-700">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none transition focus:border-teal-600 focus:ring-2 focus:ring-teal-600/15"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-teal-800 disabled:opacity-60"
              >
                {loading
                  ? 'Please wait...'
                  : mode === 'login'
                    ? 'Sign in'
                    : 'Create account'}
                {!loading && <ArrowRight className="h-4 w-4" />}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-center gap-1.5 text-xs text-stone-400">
              <Lock className="h-3.5 w-3.5" />
              Private access for Apoinza team members
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
