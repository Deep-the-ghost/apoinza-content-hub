export type UserRole = string
export type ContentStream = 'organic' | 'inorganic'
export type SeriesKind = 'series' | 'ad_campaign' | 'special_ad'
export type SeriesStatus = 'active' | 'planned' | 'paused' | 'completed' | 'archived'
export type ContentStatus =
  | 'idea'
  | 'scripting'
  | 'review'
  | 'approved'
  | 'production'
  | 'published'
  | 'analyzing'
  | 'archived'
export type Priority = 'low' | 'medium' | 'high'
export type NoteType = 'note' | 'idea' | 'feedback' | 'approval' | 'change_request'

export interface Profile {
  id: string
  email: string
  full_name: string
  role: UserRole
  avatar_color: string
  created_at: string
}

export interface Series {
  id: string
  code: string
  stream: ContentStream
  kind: SeriesKind
  seq_number: number
  title: string
  description: string
  goal: string
  target_specialty: string
  status: SeriesStatus
  accent_color: string
  is_sample: boolean
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export interface ContentItem {
  id: string
  series_id: string
  code: string
  stream: ContentStream
  seq_number: number
  title: string
  problem_solved: string
  apoinza_feature: string
  hook: string
  script_body: string
  visual_cues: string
  caption: string
  cta_text: string
  cta_type: string
  platform: string
  format: string
  pillar: string
  target_specialty: string
  characters_used: string[]
  duration_sec: number | null
  status: ContentStatus
  priority: Priority
  video_url: string
  asset_url: string
  scheduled_date: string | null
  published_date: string | null
  promoted_from_id: string | null
  views: number
  likes: number
  comments_count: number
  shares: number
  saves: number
  avg_watch_sec: number
  retention_pct: number
  clicks: number
  leads: number
  demos_booked: number
  customers_won: number
  ad_spend_inr: number
  went_well: string
  went_wrong: string
  next_action: string
  is_sample: boolean
  created_by: string | null
  updated_by: string | null
  approved_by: string | null
  approved_at: string | null
  created_at: string
  updated_at: string
}

export interface ContentNote {
  id: string
  content_id: string
  author_id: string
  note_type: NoteType
  body: string
  is_resolved: boolean
  created_at: string
}

export interface ContentRevision {
  id: string
  content_id: string
  version_num: number
  title: string
  hook: string
  script_body: string
  visual_cues: string
  caption: string
  changed_fields: string[]
  change_summary: string
  edited_by: string | null
  created_at: string
}

export interface MetricSnapshot {
  id: string
  content_id: string
  label: string
  views: number
  likes: number
  comments_count: number
  shares: number
  saves: number
  clicks: number
  leads: number
  ad_spend_inr: number
  recorded_by: string | null
  recorded_at: string
}

export interface QuickIdea {
  id: string
  title: string
  thought: string
  stream: ContentStream
  pillar: string
  target_specialty: string
  status: 'inbox' | 'promoted' | 'parked'
  promoted_content_id: string | null
  created_by: string | null
  created_at: string
}

export interface ActivityLog {
  id: string
  actor_id: string | null
  actor_name: string
  actor_email: string
  entity_type: string
  entity_id: string | null
  entity_code: string
  entity_title: string
  action: string
  summary: string
  changes: Record<string, unknown>
  created_at: string
}

export interface NorthStarSettings {
  current_clinics: number
  target_clinics: number
  monthly_video_target: number
  stage: string
}

export type OutreachStatus =
  | 'not_contacted'
  | 'dm_sent'
  | 'email_sent'
  | 'whatsapp_sent'
  | 'replied'
  | 'negotiating'
  | 'agreed'
  | 'declined'
  | 'no_response'
  | 'completed'

export interface Influencer {
  id: string
  name: string
  clinic_name: string
  specialty: string
  city: string
  platform: string
  handle: string
  social_url: string
  secondary_url: string
  followers: string
  followers_count: number
  phone_number: string
  email_address: string
  contact_source: string
  contacted: boolean
  outreach_status: OutreachStatus
  last_contacted_at: string | null
  next_followup_date: string | null
  outcome: string
  fit_notes: string
  estimated_fee_inr: number | null
  priority: Priority
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type StrategyCategory =
  | 'organic'
  | 'inorganic'
  | 'grexa_analysis'
  | 'low_budget'
  | 'influencer'
  | 'funnel_cro'
  | 'retention'
  | 'experiment'

export type StrategyStatus =
  | 'reference'
  | 'planned'
  | 'in_progress'
  | 'testing'
  | 'active'
  | 'paused'
  | 'won'
  | 'dropped'

export interface GrowthStrategy {
  id: string
  code: string
  category: StrategyCategory
  title: string
  summary: string
  details: string
  channel: string
  budget_tier: string
  expected_impact: string
  kpi_target: string
  status: StrategyStatus
  priority: Priority
  sort_order: number
  source_url: string
  owner_id: string | null
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}

export type TargetPriorityTier = 'primary' | 'secondary' | 'expansion' | 'retargeting'
export type TargetProfileStatus = 'active' | 'testing' | 'paused' | 'archived'

export interface TargetProfile {
  id: string
  code: string
  name: string
  role_type: string
  priority_tier: TargetPriorityTier
  status: TargetProfileStatus
  age_min: number
  age_max: number
  gender: string
  locations: string[]
  meta_interests: string[]
  signals: string[]
  languages: string
  placements: string
  advantage_audience: boolean
  recommended_cta: string
  messaging_angle: string
  linked_content_codes: string[]
  notes: string
  sort_order: number
  created_by: string | null
  updated_by: string | null
  created_at: string
  updated_at: string
}
