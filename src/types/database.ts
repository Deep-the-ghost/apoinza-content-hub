export type UserRole = 'founder' | 'admin' | 'intern' | 'editor' | 'team'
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
