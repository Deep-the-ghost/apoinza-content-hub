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
  Target,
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
  TargetProfile,
} from './types/database'
import { formatRole, padSeq } from './lib/format'
import { AuthView } from './components/AuthView'
import { Avatar } from './components/Badge'
import { OverviewView } from './components/OverviewView'
import { LibraryView } from './components/LibraryView'
import { IdeaInboxView } from './components/IdeaInboxView'
import { GrowthStrategyView } from './components/GrowthStrategyView'
import { InfluencersView } from './components/InfluencersView'
import { TargetProfilesView } from './components/TargetProfilesView'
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
  | 'targets'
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
  const [targetProfiles, setTargetProfiles] = useState<TargetProfile[]>([])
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
  const [createTargetOpen, setCreateTargetOpen] = useState(false)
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
      const [pRes, sRes, iRes, qRes, aRes, nRes, stRes, infRes, gsRes, tpRes] = await Promise.all([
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
        supabase
          .from('target_profiles')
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
      if (tpRes.data) setTargetProfiles(tpRes.data as TargetProfile[])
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
        problem_solved: organicItem.problem_solved || '',
        apoinza_feature: organicItem.apoinza_feature || '',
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

  async function handleCreateTargetProfile(
    payload: Omit<TargetProfile, 'id' | 'created_at' | 'updated_at' | 'created_by' | 'updated_by'>,
  ) {
    const { data, error } = await supabase
      .from('target_profiles')
      .insert({
        ...payload,
        created_by: session?.user.id || null,
        updated_by: session?.user.id || null,
      })
      .select('*')
      .single()
    if (error) throw error
    if (data) {
      setTargetProfiles((prev) =>
        [...prev, data as TargetProfile].sort(
          (a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code),
        ),
      )
    }
    showToast(`Added ${payload.code} — ${payload.name}`)
    void refreshActivity()
  }

  async function handleUpdateTargetProfile(
    id: string,
    patch: Partial<TargetProfile>,
    toastMsg?: string,
  ) {
    const { data, error } = await supabase
      .from('target_profiles')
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
      setTargetProfiles((prev) =>
        prev
          .map((row) => (row.id === id ? (data as TargetProfile) : row))
          .sort((a, b) => a.sort_order - b.sort_order || a.code.localeCompare(b.code)),
      )
    }
    if (toastMsg) showToast(toastMsg)
    void refreshActivity()
  }

  async function handleDeleteTargetProfile(target: TargetProfile) {
    const { error } = await supabase.from('target_profiles').delete().eq('id', target.id)
    if (error) {
      showToast(error.message)
      throw error
    }
    setTargetProfiles((prev) => prev.filter((row) => row.id !== target.id))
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
      <div className="flex min-h-screen items-center justify-center bg-[#FAF9F6] text-sm font-medium text-[#6E675D]">
        Loading Apoinza Content Hub...
      </div>
    )
  }

  if (!session) {
    return <AuthView />
  }

  const inboxCount = ideas.filter((i) => i.status === 'inbox').length
  const navGroups: {
    label: string
    items: { id: NavTab; label: string; icon: typeof LayoutDashboard; badge?: number }[]
  }[] = [
    {
      label: 'Content',
      items: [
        { id: 'overview', label: 'Overview', icon: LayoutDashboard },
        { id: 'organic', label: 'Organic Series', icon: Film },
        { id: 'inorganic', label: 'Paid Ads', icon: Megaphone },
        { id: 'ideas', label: 'Idea Inbox', icon: Lightbulb, badge: inboxCount },
      ],
    },
    {
      label: 'Growth',
      items: [
        { id: 'strategy', label: 'Growth Roadmap', icon: Compass },
        { id: 'targets', label: 'Target Profiles', icon: Target },
        { id: 'influencers', label: 'Influencers', icon: Users },
      ],
    },
    {
      label: 'Insights',
      items: [
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'activity', label: 'Audit Log', icon: History },
      ],
    },
  ]

  const allNavItems = navGroups.flatMap((g) => g.items)
  const currentNav = allNavItems.find((n) => n.id === tab) || allNavItems[0]

  const primaryCtaLabel =
    tab === 'inorganic'
      ? 'New Ad Campaign'
      : tab === 'ideas'
        ? 'Capture Idea'
        : tab === 'targets'
          ? 'New Profile'
          : tab === 'influencers'
            ? 'Add Influencer'
            : tab === 'strategy'
              ? 'Add Strategy'
              : 'New Series'

  const handlePrimaryCta = () => {
    if (tab === 'ideas') setQuickIdeaOpen(true)
    else if (tab === 'targets') setCreateTargetOpen(true)
    else if (tab === 'influencers') setCreateInfluencerOpen(true)
    else if (tab === 'strategy') setCreateStrategyOpen(true)
    else setNewSeriesStream(tab === 'inorganic' ? 'inorganic' : 'organic')
  }

  return (
    <div className="flex min-h-screen bg-[#FAF9F6] text-[#1F1C18]">
      {/* Calm Claude-Inspired Warm Sand Sidebar */}
      <aside className="hidden w-[252px] shrink-0 flex-col border-r border-[#E8E3DA] bg-[#F4F2EC] text-[#1F1C18] lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center gap-3 border-b border-[#E8E3DA] px-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3DDD2] bg-white p-1 shadow-[0_1px_2px_rgba(31,28,24,0.06)]">
            <img
              src="./apoinza-logo.png"
              alt="Apoinza"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="leading-tight">
            <p className="font-display text-[19px] font-medium tracking-[-0.02em] text-[#1F1C18]">
              Apoinza
            </p>
            <p className="text-[11px] font-medium text-[#8A8175]">Content Studio</p>
          </div>
        </div>

        <nav
          className="sidebar-scroll flex-1 space-y-6 overflow-y-auto px-3 py-5"
          aria-label="Main navigation"
        >
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1.5 px-3 text-[11px] font-semibold text-[#9B9388]">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((n) => {
                  const active = tab === n.id
                  return (
                    <button
                      key={n.id}
                      onClick={() => setTab(n.id)}
                      className={`group relative flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] transition-all duration-150 ${
                        active
                          ? 'border border-[#E8E3DA] bg-white font-semibold text-[#1F1C18] shadow-[0_1px_3px_rgba(31,28,24,0.05)]'
                          : 'border border-transparent font-medium text-[#575046] hover:bg-[#EBE7DE]/70 hover:text-[#1F1C18]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <n.icon
                          className={`h-[16px] w-[16px] transition-colors ${
                            active
                              ? 'text-[#D96343]'
                              : 'text-[#8A8175] group-hover:text-[#464038]'
                          }`}
                        />
                        {n.label}
                      </span>
                      {typeof n.badge === 'number' && n.badge > 0 && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums ${
                            active
                              ? 'bg-[#FDF0EB] text-[#C35032]'
                              : 'bg-[#E8E3DA] text-[#575046]'
                          }`}
                        >
                          {n.badge}
                        </span>
                      )}
                    </button>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-[#E8E3DA] p-3">
          <div className="flex items-center gap-2.5 rounded-xl p-2 transition-colors hover:bg-[#EBE7DE]/60">
            <Avatar profile={currentUser} name={session.user.email || 'User'} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-semibold text-[#1F1C18]">
                {currentUser?.full_name || session.user.email?.split('@')[0]}
              </p>
              <p className="truncate text-[11.5px] text-[#8A8175]">
                {formatRole(currentUser?.role)}
              </p>
            </div>
            <button
              onClick={handleSignOut}
              title="Sign out"
              aria-label="Sign out"
              className="rounded-lg p-1.5 text-[#8A8175] transition-colors hover:bg-rose-50 hover:text-rose-600"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenu && (
        <div
          className="fixed inset-0 z-50 bg-[#1F1C18]/35 backdrop-blur-[2px] lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileMenu(false)
          }}
        >
          <aside className="flex h-full w-72 flex-col border-r border-[#E8E3DA] bg-[#F4F2EC] text-[#1F1C18] shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-[#E8E3DA] px-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#E3DDD2] bg-white p-1">
                  <img
                    src="./apoinza-logo.png"
                    alt="Apoinza"
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="font-display text-[19px] font-medium tracking-[-0.02em] text-[#1F1C18]">
                  Apoinza Studio
                </span>
              </div>
              <button
                onClick={() => setMobileMenu(false)}
                className="rounded-lg p-1.5 text-[#6E675D] hover:bg-[#EBE7DE] hover:text-[#1F1C18]"
                aria-label="Close menu"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="sidebar-scroll flex-1 space-y-5 overflow-y-auto px-3 py-4">
              {navGroups.map((group) => (
                <div key={group.label}>
                  <p className="mb-1.5 px-3 text-[11px] font-semibold text-[#9B9388]">
                    {group.label}
                  </p>
                  <div className="space-y-0.5">
                    {group.items.map((n) => {
                      const active = tab === n.id
                      return (
                        <button
                          key={n.id}
                          onClick={() => {
                            setTab(n.id)
                            setMobileMenu(false)
                          }}
                          className={`relative flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-[13.5px] transition-colors ${
                            active
                              ? 'border border-[#E8E3DA] bg-white font-semibold text-[#1F1C18] shadow-xs'
                              : 'border border-transparent font-medium text-[#575046] hover:bg-[#EBE7DE]/70'
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <n.icon
                              className={`h-[16px] w-[16px] ${
                                active ? 'text-[#D96343]' : 'text-[#8A8175]'
                              }`}
                            />
                            {n.label}
                          </span>
                          {typeof n.badge === 'number' && n.badge > 0 && (
                            <span className="rounded-full bg-[#FDF0EB] px-2 py-0.5 text-[11px] font-semibold text-[#C35032] tabular-nums">
                              {n.badge}
                            </span>
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </nav>
            <div className="border-t border-[#E8E3DA] p-4">
              <button
                onClick={handleSignOut}
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#E3DDD2] bg-white py-2.5 text-[13px] font-medium text-[#464038] hover:bg-[#FAF9F6]"
              >
                <LogOut className="h-4 w-4" />
                Sign out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[68px] items-center justify-between border-b border-[#E8E3DA] bg-[#FAF9F6]/90 px-5 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenu(true)}
              className="rounded-xl p-2 text-[#464038] hover:bg-[#EFECE4] lg:hidden"
              aria-label="Open menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <h1 className="font-display text-[25px] font-medium tracking-[-0.025em] text-[#1F1C18] sm:text-[26px]">
              {currentNav.label}
            </h1>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => void loadWorkspace()}
              title="Refresh workspace"
              aria-label="Refresh workspace"
              className="rounded-xl border border-[#E3DDD2] bg-white p-2.5 text-[#6E675D] transition-all hover:border-[#D9CFC0] hover:text-[#1F1C18]"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={handlePrimaryCta}
              className="btn-accent inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-[13px] font-semibold"
            >
              {tab === 'ideas' ? (
                <Lightbulb className="h-4 w-4" />
              ) : (
                <Plus className="h-4 w-4" />
              )}
              <span className="hidden sm:inline">{primaryCtaLabel}</span>
              <span className="sm:hidden">New</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1320px] flex-1 px-5 py-7 sm:px-8 sm:py-8">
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
              targetProfileCount={targetProfiles.length}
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

          {tab === 'targets' && (
            <TargetProfilesView
              profiles={targetProfiles}
              items={items}
              createOpen={createTargetOpen}
              onOpenCreate={() => setCreateTargetOpen(true)}
              onCloseCreate={() => setCreateTargetOpen(false)}
              onCreate={handleCreateTargetProfile}
              onUpdate={handleUpdateTargetProfile}
              onDelete={handleDeleteTargetProfile}
              onOpenContentByCode={(code) => {
                const found = items.find((i) => i.code.toUpperCase() === code.toUpperCase())
                if (found) setActiveItem(found)
              }}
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
          className="fixed bottom-5 right-5 z-[60] rounded-xl bg-[#1F1C18] px-4 py-2.5 text-xs font-medium text-[#FAF9F6] shadow-lg"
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
