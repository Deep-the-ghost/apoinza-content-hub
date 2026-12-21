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
    <div className="grid min-h-screen w-full overflow-x-hidden bg-[#FAF9F6] lg:grid-cols-12">
      {/* Left Bespoke Editorial Art Panel */}
      <div className="relative hidden overflow-hidden border-r border-[#E8E3DA] bg-[#F4F2EC] lg:col-span-6 lg:flex lg:flex-col lg:justify-between xl:col-span-7">
        <img
          src="./art/auth-hero.jpg"
          alt="Warm paper and terracotta sculptural waves"
          className="absolute inset-0 h-full w-full object-cover object-center"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#FAF9F6]/75 via-transparent to-[#FAF9F6]/92"
          aria-hidden="true"
        />

        <div className="relative z-10 p-10 xl:p-14">
          <div className="inline-flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#E8E3DA] bg-white p-1.5 shadow-sm">
              <img
                src="./apoinza-logo.png"
                alt="Apoinza"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <p className="font-display text-[20px] font-medium leading-none tracking-[-0.02em] text-[#1F1C18]">
                Apoinza
              </p>
              <p className="mt-0.5 text-[11.5px] font-medium text-[#6E675D]">
                Content Studio
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 max-w-md p-10 xl:p-14">
          <h2 className="font-display text-[36px] font-normal leading-[1.12] tracking-[-0.025em] text-[#1F1C18] xl:text-[40px]">
            Scripts, ads, and clinic growth in one calm studio.
          </h2>
          <p className="mt-3 text-[14px] leading-relaxed text-[#575046]">
            One shared workspace for Apoinza’s organic series, paid campaigns, audience profiles, and outreach.
          </p>
        </div>
      </div>

      {/* Right Calm Form Panel */}
      <div className="flex min-w-0 items-center justify-center px-5 py-10 sm:px-6 sm:py-12 lg:col-span-6 xl:col-span-5">
        <div className="w-full max-w-[392px] min-w-0">
          {/* Mobile Brand Header */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E8E3DA] bg-white p-1.5 shadow-sm">
              <img
                src="./apoinza-logo.png"
                alt="Apoinza"
                className="h-full w-full object-contain"
              />
            </div>
            <p className="font-display text-[20px] font-medium tracking-[-0.02em] text-[#1F1C18]">
              Apoinza Content Hub
            </p>
          </div>

          <h1 className="font-display text-[32px] font-normal leading-tight tracking-[-0.025em] text-[#1F1C18]">
            {mode === 'login' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1.5 text-[14px] text-[#6E675D]">
            {mode === 'login'
              ? 'Sign in to access scripts, ads, and audience profiles.'
              : 'Set up your team profile so edits are attributed to you.'}
          </p>

          <div className="mt-7 mb-6 grid grid-cols-2 rounded-xl border border-[#E8E3DA] bg-[#F4F2EC] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('login')
                setError(null)
              }}
              className={`rounded-lg py-2 text-[13px] transition ${
                mode === 'login'
                  ? 'bg-white font-semibold text-[#1F1C18] shadow-[0_1px_2px_rgba(31,28,24,0.08)]'
                  : 'font-medium text-[#6E675D] hover:text-[#1F1C18]'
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
              className={`rounded-lg py-2 text-[13px] transition ${
                mode === 'signup'
                  ? 'bg-white font-semibold text-[#1F1C18] shadow-[0_1px_2px_rgba(31,28,24,0.08)]'
                  : 'font-medium text-[#6E675D] hover:text-[#1F1C18]'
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
            <div className="mb-4 rounded-xl border border-[#CEE6D8] bg-[#EEF7F2] px-4 py-3 text-[13px] font-medium text-[#1E6B47]">
              {notice}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Full name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Deep Das"
                    className="w-full rounded-xl border border-[#E3DDD2] bg-white px-3.5 py-2.5 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#A69E92] focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                    Role
                  </label>
                  <input
                    type="text"
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    placeholder="Founder"
                    className="w-full rounded-xl border border-[#E3DDD2] bg-white px-3 py-2.5 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#A69E92] focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                Email
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@apoinza.com"
                className="w-full rounded-xl border border-[#E3DDD2] bg-white px-3.5 py-2.5 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#A69E92] focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-[12.5px] font-medium text-[#575046]">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full rounded-xl border border-[#E3DDD2] bg-white px-3.5 py-2.5 text-[13.5px] text-[#1F1C18] outline-none transition placeholder:text-[#A69E92] focus:border-[#D96343] focus:ring-2 focus:ring-[#D96343]/15"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-accent mt-2 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-[13.5px] font-semibold disabled:opacity-60"
            >
              {loading
                ? 'Please wait…'
                : mode === 'login'
                  ? 'Sign in'
                  : 'Create account'}
              {!loading && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
            </button>
          </form>

          <div className="mt-7 flex items-center justify-center gap-1.5 text-[12px] text-[#9B9388]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            Private Apoinza team workspace
          </div>
        </div>
      </div>
    </div>
  )
}
