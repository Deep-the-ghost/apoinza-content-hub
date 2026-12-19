import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import {
  BarChart3,
  Compass,
  Film,
  History,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  Megaphone,
  Menu,
  Plus,
  RefreshCw,
  Users,
  X,
} from 'lucide-react'
import { supabase } from './lib/supabase'
import type {
  ActivityLog,
  ContentItem,
  ContentStream,
  GrowthStrategy,
  Influencer,
  NorthStarSettings,
  Profile,
  QuickIdea,
  Series,
  SeriesKind,
} from './types/database'
import { formatRole, padSeq } from './lib/format'
import { AuthView } from './components/AuthView'
import { Avatar } from './components/Badge'
import { OverviewView } from './components/OverviewView'
import { LibraryView } from './components/LibraryView'
import { IdeaInboxView } from './components/IdeaInboxView'
import { GrowthStrategyView } from './components/GrowthStrategyView'
import { InfluencersView } from './components/InfluencersView'
import { AnalyticsView } from './components/AnalyticsView'
import { ActivityView } from './components/ActivityView'
import { ScriptEditorModal } from './components/ScriptEditorModal'
import {
  NewContentModal,
  NewSeriesModal,
  QuickIdeaModal,
} from './components/CreateModals'

type NavTab =
  | 'overview'
  | 'organic'
  | 'inorganic'
  | 'ideas'
  | 'strategy'
  | 'influencers'
  | 'analytics'
  | 'activity'

const DEFAULT_NORTH_STAR: NorthStarSettings = {
  current_clinics: 12,
  target_clinics: 100,
  monthly_video_target: 20,
  stage: 'Pre-revenue',
}

export function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [authReady, setAuthReady] = useState(false)

  const [tab, setTab] = useState<NavTab>('overview')
  const [mobileMenu, setMobileMenu] = useState(false)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const [profiles, setProfiles] = useState<Profile[]>([])
  const [series, setSeries] = useState<Series[]>([])
  const [items, setItems] = useState<ContentItem[]>([])
  const [ideas, setIdeas] = useState<QuickIdea[]>([])
  const [influencers, setInfluencers] = useState<Influencer[]>([])
  const [strategies, setStrategies] = useState<GrowthStrategy[]>([])
  const [activity, setActivity] = useState<ActivityLog[]>([])
  const [noteCounts, setNoteCounts] = useState<Record<string, number>>({})
  const [northStar, setNorthStar] = useState<NorthStarSettings>(DEFAULT_NORTH_STAR)

  // Modals
  const [activeItem, setActiveItem] = useState<ContentItem | null>(null)
  const [newSeriesStream, setNewSeriesStream] = useState<ContentStream | null>(null)
  const [newContentSeries, setNewContentSeries] = useState<Series | null>(null)
  const [quickIdeaOpen, setQuickIdeaOpen] = useState(false)
  const [createInfluencerOpen, setCreateInfluencerOpen] = useState(false)
  const [createStrategyOpen, setCreateStrategyOpen] = useState(false)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
    setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2800)
  }, [])

  // Auth listener
  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setAuthReady(true)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setAuthReady(true)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const loadWorkspace = useCallback(async () => {
    if (!session) return
    setLoading(true)
    try {
      const [pRes, sRes, iRes, qRes, aRes, nRes, stRes, infRes, gsRes] = await Promise.all([
        supabase.from('profiles').select('*').order('created_at', { ascending: true }),
        supabase.from('series').select('*').order('seq_number', { ascending: true }),
        supabase.from('content_items').select('*').order('code', { ascending: true }),
        supabase.from('quick_ideas').select('*').order('created_at', { ascending: false }),
        supabase
          .from('activity_logs')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(120),
        supabase.from('content_notes').select('content_id'),
        supabase.from('app_settings').select('*').eq('key', 'north_star').maybeSingle(),
        supabase.from('influencers').select('*').order('created_at', { ascending: false }),
        supabase
          .from('growth_strategies')
          .select('*')
          .order('sort_order', { ascending: true })
          .order('code', { ascending: true }),
      ])

      if (pRes.data) setProfiles(pRes.data as Profile[])
      if (sRes.data) setSeries(sRes.data as Series[])
      if (iRes.data) {
        const list = iRes.data as ContentItem[]
        setItems(list)
        setActiveItem((prev) => (prev ? list.find((x) => x.id === prev.id) || null : null))
      }
      if (qRes.data) setIdeas(qRes.data as QuickIdea[])
      if (aRes.data) setActivity(aRes.data as ActivityLog[])
      if (nRes.data) {
        const counts: Record<string, number> = {}
        for (const row of nRes.data as { content_id: string }[]) {
          counts[row.content_id] = (counts[row.content_id] || 0) + 1
        }
        setNoteCounts(counts)
      }
      if (stRes.data?.value) {
        setNorthStar({ ...DEFAULT_NORTH_STAR, ...(stRes.data.value as Partial<NorthStarSettings>) })
      }
      if (infRes.data) setInfluencers(infRes.data as Influencer[])
      if (gsRes.data) setStrategies(gsRes.data as GrowthStrategy[])
    } finally {
      setLoading(false)
    }
  }, [session])

  useEffect(() => {
    if (session) {
      void loadWorkspace()
    }
  }, [session, loadWorkspace])

  // Deep link handler: #/content/S01-E01
  useEffect(() => {
    if (!items.length) return
    const match = window.location.hash.match(/^#\/content\/([A-Za-z0-9-]+)$/)
    if (match) {
      const code = match[1].toUpperCase()
      const found = items.find((i) => i.code.toUpperCase() === code)
      if (found) setActiveItem(found)
    }
  }, [items.length])

  const currentUser = useMemo(
    () => profiles.find((p) => p.id === session?.user.id) || null,
    [profiles, session?.user.id],
  )

  async function handleCreateSeries(payload: {
    code: string
    stream: ContentStream
    kind: SeriesKind
    seq_number: number
    title: string
    description: string
    goal: string
    target_specialty: string
    accent_color: string
  }) {
    const { error } = await supabase.from('series').insert({
      ...payload,
      created_by: session?.user.id || null,
      updated_by: session?.user.id || null,
      is_sample: false,
    })
    if (error) throw error
    showToast(`Created ${payload.code} — ${payload.title}`)
    await loadWorkspace()
  }

  async function handleDeleteSeries(target: Series) {
    const { error } = await supabase.from('series').delete().eq('id', target.id)
    if (error) {
      showToast(error.message)
      return
    }
    showToast(`Deleted ${target.code}`)
    await loadWorkspace()
  }

  async function handleCreateContent(
    payload: Partial<ContentItem> & {
      series_id: string
      code: string
      seq_number: number
      title: string
      stream: ContentStream
    },
  ) {
    const { data, error } = await supabase
      .from('content_items')
      .insert({
        ...payload,
        created_by: session?.user.id || null,
        updated_by: session?.user.id || null,
        is_sample: false,
      })
      .select('*')
      .single()
    if (error) throw error
    showToast(`Created ${payload.code}`)
    await loadWorkspace()
    if (data) setActiveItem(data as ContentItem)
  }

  async function handleSaveContent(id: string, patch: Partial<ContentItem>) {
    const { error } = await supabase
      .from('content_items')
      .update({
        ...patch,
        updated_by: session?.user.id || null,
      })
      .eq('id', id)
    if (error) {
      showToast(error.message)
      return
    }
    await loadWorkspace()
  }

  async function handleDeleteContent(target: ContentItem) {
    const { error } = await supabase.from('content_items').delete().eq('id', target.id)
    if (error) {
      showToast(error.message)
      return
    }
    showToast(`Deleted ${target.code}`)
    await loadWorkspace()
  }

  async function handlePromoteToAd(organicItem: ContentItem) {
    let targetCampaign = series.find((s) => s.stream === 'inorganic')
    if (!targetCampaign) {
      const { data, error } = await supabase
        .from('series')
        .insert({
          code: 'AD01',
          stream: 'inorganic',
          kind: 'ad_campaign',
          seq_number: 1,
          title: 'Promoted Organic Winners',
          description: 'High-performing organic reels promoted into paid ad tests.',
          goal: 'Convert winning organic hooks into leads',
          target_specialty: organicItem.target_specialty,
          accent_color: '#b45309',
          created_by: session?.user.id || null,
        })
        .select('*')
        .single()
      if (error) {
        showToast(error.message)
        return
      }
      targetCampaign = data as Series
    }

    const siblings = items.filter((i) => i.series_id === targetCampaign!.id)
    const nextSeq = siblings.reduce((m, i) => Math.max(m, i.seq_number), 0) + 1
    const unit = targetCampaign.kind === 'ad_campaign' ? 'V' : 'E'
    const newCode = `${targetCampaign.code}-${unit}${padSeq(nextSeq)}`

    const { data, error } = await supabase
      .from('content_items')
      .insert({
        series_id: targetCampaign.id,
        code: newCode,
        stream: 'inorganic',
        seq_number: nextSeq,
        title: `${organicItem.title} (Ad Test)`,
        hook: organicItem.hook,
        script_body: organicItem.script_body,
        visual_cues: organicItem.visual_cues,
        caption: organicItem.caption,
        cta_type: organicItem.cta_type,
        platform: 'Meta Ads',
        format: organicItem.format,
        pillar: organicItem.pillar,
        target_specialty: organicItem.target_specialty,
        characters_used: organicItem.characters_used,
        duration_sec: organicItem.duration_sec,
        status: 'scripting',
        promoted_from_id: organicItem.id,
        created_by: session?.user.id || null,
        is_sample: false,
      })
      .select('*')
      .single()

    if (error) {
      showToast(error.message)
      return
    }
    showToast(`Promoted ${organicItem.code} → ${newCode}`)
    await loadWorkspace()
    setTab('inorganic')
    if (data) setActiveItem(data as ContentItem)
  }

  async function handleCreateIdea(payload: {
    title: string
    thought: string
    stream: ContentStream
    pillar: string
    target_specialty: string
  }) {
    const { error } = await supabase.from('quick_ideas').insert({
      ...payload,
      created_by: session?.user.id || null,
      status: 'inbox',
    })
    if (error) {
      showToast(error.message)
      return
    }
    showToast('Idea saved to Inbox')
    await loadWorkspace()
  }

  async function handlePromoteIdea(idea: QuickIdea, targetSeries: Series) {
    const siblings = items.filter((i) => i.series_id === targetSeries.id)
    const nextSeq = siblings.reduce((m, i) => Math.max(m, i.seq_number), 0) + 1
    const unit = targetSeries.kind === 'ad_campaign' ? 'V' : 'E'
    const code = `${targetSeries.code}-${unit}${padSeq(nextSeq)}`

    const { data, error } = await supabase
      .from('content_items')
      .insert({
        series_id: targetSeries.id,
        code,
        stream: targetSeries.stream,
        seq_number: nextSeq,
        title: idea.title,
        hook: '',
        script_body: idea.thought,
        pillar: idea.pillar,
        target_specialty: idea.target_specialty,
        platform: targetSeries.stream === 'inorganic' ? 'Meta Ads' : 'Instagram Reels',
        status: 'scripting',
        created_by: session?.user.id || null,
        is_sample: false,
      })
      .select('*')
      .single()

    if (error) {
      showToast(error.message)
      return
    }

    await supabase
      .from('quick_ideas')
      .update({ status: 'promoted', promoted_content_id: data.id })
      .eq('id', idea.id)

    showToast(`Promoted idea → ${code}`)
    await loadWorkspace()
    setTab(targetSeries.stream)
    if (data) setActiveItem(data as ContentItem)
  }

  async function handleDeleteIdea(id: string) {
    await supabase.from('quick_ideas').delete().eq('id', id)
    await loadWorkspace()
  }

  async function refreshActivity() {
    const { data } = await supabase
      .from('activity_logs')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(120)
    if (data) setActivity(data as ActivityLog[])
  }

  async function handleCreateInfluencer(
    payload: Omit<Influencer, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) {
    const { data, error } = await supabase
      .from('influencers')
      .insert({
        ...payload,
        created_by: session?.user.id || null,
        updated_by: session?.user.id || null,
      })
      .select('*')
      .single()
    if (error) throw error
    if (data) {
      setInfluencers((prev) => [data as Influencer, ...prev])
    }
    showToast(`Added ${payload.name}`)
    void refreshActivity()
  }

  async function handleUpdateInfluencer(
    id: string,
    patch: Partial<Influencer>,
    toastMsg?: string,
  ) {
    const { data, error } = await supabase
      .from('influencers')
      .update({
        ...patch,
        updated_by: session?.user.id || null,
      })
      .eq('id', id)
      .select('*')
      .single()
    if (error) {
      showToast(error.message)
      throw error
    }
    if (data) {
      setInfluencers((prev) => prev.map((row) => (row.id === id ? (data as Influencer) : row)))
    }
    if (toastMsg) showToast(toastMsg)
    void refreshActivity()
  }

  async function handleDeleteInfluencer(target: Influencer) {
    const { error } = await supabase.from('influencers').delete().eq('id', target.id)
    if (error) {
      showToast(error.message)
      throw error
    }
    setInfluencers((prev) => prev.filter((row) => row.id !== target.id))
    showToast(`Removed ${target.name}`)
    void refreshActivity()
  }

  async function handleCreateStrategy(
    payload: Omit<GrowthStrategy, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) {
    const { data, error } = await supabase
      .from('growth_strategies')
      .insert({
        ...payload,
        created_by: session?.user.id || null,
        updated_by: session?.user.id || null,
      })
      .select('*')
      .single()
    if (error) throw error
    if (data) {
      setStrategies((prev) => [...prev, data as GrowthStrategy])
    }
    showToast(`Added ${payload.code}`)
    void refreshActivity()
  }

  async function handleUpdateStrategy(
    id: string,
    patch: Partial<GrowthStrategy>,
    toastMsg?: string,
  ) {
    const { data, error } = await supabase
      .from('growth_strategies')
      .update({
        ...patch,
        updated_by: session?.user.id || null,
      })
      .eq('id', id)
      .select('*')
      .single()
    if (error) {
      showToast(error.message)
      throw error
    }
    if (data) {
      setStrategies((prev) => prev.map((row) => (row.id === id ? (data as GrowthStrategy) : row)))
    }
    if (toastMsg) showToast(toastMsg)
    void refreshActivity()
  }

  async function handleDeleteStrategy(target: GrowthStrategy) {
    const { error } = await supabase.from('growth_strategies').delete().eq('id', target.id)
    if (error) {
      showToast(error.message)
      throw error
    }
    setStrategies((prev) => prev.filter((row) => row.id !== target.id))
    showToast(`Deleted ${target.code}`)
    void refreshActivity()
  }

  async function handleSaveNorthStar(next: NorthStarSettings) {
    setNorthStar(next)
    await supabase.from('app_settings').upsert({
      key: 'north_star',
      value: next,
      updated_by: session?.user.id || null,
      updated_at: new Date().toISOString(),
    })
    showToast('North Star target updated')
  }

  async function handleSignOut() {
    await supabase.auth.signOut()
    setSession(null)
    setActiveItem(null)
  }

  if (!authReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F8] text-sm text-slate-500">
        Loading Apoinza Content Hub...
      </div>
    )
  }

  if (!session) {
    return <AuthView />
  }

  const inboxCount = ideas.filter((i) => i.status === 'inbox').length
  const navItems: { id: NavTab; label: string; icon: typeof LayoutDashboard; badge?: number }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'organic', label: 'Organic Series', icon: Film },
    { id: 'inorganic', label: 'Paid Ads & Specials', icon: Megaphone },
    { id: 'ideas', label: 'Idea Inbox', icon: Lightbulb, badge: inboxCount },
    { id: 'strategy', label: 'Growth Strategy', icon: Compass },
    { id: 'influencers', label: 'Influencers', icon: Users },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'activity', label: 'Audit Log', icon: History },
  ]

  const currentNav = navItems.find((n) => n.id === tab)!

  return (
    <div className="flex min-h-screen bg-[#F6F7F8] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2.5 border-b border-slate-100 px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white">
            <Film className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-slate-900">Apoinza</p>
            <p className="text-[10px] font-medium text-slate-400">Content Hub</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-3">
          {navItems.map((n) => (
            <button
              key={n.id}
              onClick={() => setTab(n.id)}
              className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold transition ${
                tab === n.id
                  ? 'bg-teal-50 text-teal-800'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <n.icon className="h-4 w-4" />
                {n.label}
              </span>
              {typeof n.badge === 'number' && n.badge > 0 && (
                <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                  {n.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div className="border-t border-slate-100 p-3">
          <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-2.5">
            <Avatar profile={currentUser} name={session.user.email || 'User'} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-slate-900">
                {currentUser?.full_name || session.user.email?.split('@')[0]}
              </p>
              <p className="truncate text-[10px] text-slate-500">
                {formatRole(currentUser?.role)}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-white hover:text-rose-600"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/40 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenu(false)
          }}
        >
          <aside className="flex h-full w-64 flex-col bg-white shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-slate-100 px-5">
              <div className="flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-teal-700 text-white">
                  <Film className="h-4 w-4" />
                </div>
                <span className="text-sm font-bold text-slate-900">Apoinza Hub</span>
              </div>
              <button onClick={() => setMobileMenu(false)} className="p-1.5 text-slate-400">
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((n) => (
                <button
                  key={n.id}
                  onClick={() => {
                    setTab(n.id)
                    setMobileMenu(false)
                  }}
                  className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-xs font-semibold ${
                    tab === n.id ? 'bg-teal-50 text-teal-800' : 'text-slate-600'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <n.icon className="h-4 w-4" />
                    {n.label}
                  </span>
                  {typeof n.badge === 'number' && n.badge > 0 && (
                    <span className="rounded-full bg-teal-700 px-1.5 py-0.5 text-[10px] font-bold text-white">
                      {n.badge}
                    </span>
                  )}
                </button>
              ))}
            </nav>
            <div className="border-t border-slate-100 p-4">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-2 text-xs font-semibold text-slate-700"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-base font-bold tracking-tight text-slate-900">
                {currentNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void loadWorkspace()}
              title="Refresh data"
              className="rounded-xl border border-slate-200 p-2 text-slate-500 transition hover:bg-slate-50 hover:text-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            {tab !== 'ideas' && (
              <button
                onClick={() => setQuickIdeaOpen(true)}
                title="Quick Idea"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:px-3"
              >
                <Lightbulb className="h-3.5 w-3.5 text-amber-600" />
                <span className="hidden sm:inline">Quick Idea</span>
              </button>
            )}
            <button
              onClick={() => {
                if (tab === 'ideas') setQuickIdeaOpen(true)
                else if (tab === 'influencers') setCreateInfluencerOpen(true)
                else if (tab === 'strategy') setCreateStrategyOpen(true)
                else setNewSeriesStream(tab === 'inorganic' ? 'inorganic' : 'organic')
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
            >
              {tab === 'ideas' ? (
                <Lightbulb className="h-3.5 w-3.5" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              <span className="hidden sm:inline">
                {tab === 'inorganic'
                  ? 'New Ad Campaign'
                  : tab === 'ideas'
                    ? 'Quick Idea'
                    : tab === 'influencers'
                      ? 'Add Influencer'
                      : tab === 'strategy'
                        ? 'Add Strategy'
                        : 'New Series'}
              </span>
              <span className="sm:hidden">
                {tab === 'ideas' ? 'Idea' : tab === 'influencers' || tab === 'strategy' ? 'Add' : 'New'}
              </span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">
          {tab === 'overview' && (
            <OverviewView
              series={series}
              items={items}
              ideas={ideas}
              influencers={influencers}
              strategies={strategies}
              activity={activity}
              profiles={profiles}
              northStar={northStar}
              onSaveNorthStar={handleSaveNorthStar}
              onOpenItem={(item) => setActiveItem(item)}
              onNavigate={(next) => setTab(next as NavTab)}
              onOpenQuickIdea={() => setQuickIdeaOpen(true)}
              onNewSeries={(stream) => setNewSeriesStream(stream)}
            />
          )}

          {tab === 'organic' && (
            <LibraryView
              stream="organic"
              series={series}
              items={items}
              noteCounts={noteCounts}
              profiles={profiles}
              onOpenItem={(item) => setActiveItem(item)}
              onNewSeries={() => setNewSeriesStream('organic')}
              onNewContent={(s) => setNewContentSeries(s)}
              onDeleteSeries={handleDeleteSeries}
            />
          )}

          {tab === 'inorganic' && (
            <LibraryView
              stream="inorganic"
              series={series}
              items={items}
              noteCounts={noteCounts}
              profiles={profiles}
              onOpenItem={(item) => setActiveItem(item)}
              onNewSeries={() => setNewSeriesStream('inorganic')}
              onNewContent={(s) => setNewContentSeries(s)}
              onDeleteSeries={handleDeleteSeries}
            />
          )}

          {tab === 'ideas' && (
            <IdeaInboxView
              ideas={ideas}
              series={series}
              profiles={profiles}
              onOpenQuickIdea={() => setQuickIdeaOpen(true)}
              onPromoteIdea={handlePromoteIdea}
              onDeleteIdea={handleDeleteIdea}
              onNewSeries={() => setNewSeriesStream('organic')}
            />
          )}

          {tab === 'strategy' && (
            <GrowthStrategyView
              strategies={strategies}
              northStar={northStar}
              createOpen={createStrategyOpen}
              onOpenCreate={() => setCreateStrategyOpen(true)}
              onCloseCreate={() => setCreateStrategyOpen(false)}
              onCreate={handleCreateStrategy}
              onUpdate={handleUpdateStrategy}
              onDelete={handleDeleteStrategy}
            />
          )}

          {tab === 'influencers' && (
            <InfluencersView
              influencers={influencers}
              createOpen={createInfluencerOpen}
              onOpenCreate={() => setCreateInfluencerOpen(true)}
              onCloseCreate={() => setCreateInfluencerOpen(false)}
              onCreate={handleCreateInfluencer}
              onUpdate={handleUpdateInfluencer}
              onDelete={handleDeleteInfluencer}
            />
          )}

          {tab === 'analytics' && (
            <AnalyticsView items={items} onOpenItem={(item) => setActiveItem(item)} />
          )}

          {tab === 'activity' && <ActivityView activity={activity} profiles={profiles} />}
        </main>
      </div>

      {/* Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-[60] rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-medium text-white shadow-lg"
        >
          {toast}
        </div>
      )}

      {/* Script Studio Slide-Over */}
      <ScriptEditorModal
        item={activeItem}
        seriesList={series}
        profiles={profiles}
        currentUser={currentUser}
        onClose={() => {
          setActiveItem(null)
          if (window.location.hash.startsWith('#/content/')) {
            window.history.replaceState(null, '', window.location.pathname)
          }
        }}
        onSaveItem={handleSaveContent}
        onDeleteItem={handleDeleteContent}
        onPromoteToAd={handlePromoteToAd}
        onNoteAdded={() => void loadWorkspace()}
      />

      {/* Creation Modals */}
      <NewSeriesModal
        open={newSeriesStream !== null}
        onClose={() => setNewSeriesStream(null)}
        defaultStream={newSeriesStream || 'organic'}
        existingSeries={series}
        onCreate={handleCreateSeries}
      />

      <NewContentModal
        open={newContentSeries !== null}
        onClose={() => setNewContentSeries(null)}
        series={newContentSeries}
        existingItems={items}
        onCreate={handleCreateContent}
      />

      <QuickIdeaModal
        open={quickIdeaOpen}
        onClose={() => setQuickIdeaOpen(false)}
        onCreate={handleCreateIdea}
      />
    </div>
  )
}

export default App
