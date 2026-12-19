# Apoinza Content Hub

Internal content production, script collaboration, analytics, and audit-trail dashboard for **Apoinza** (`apoinza.com`).

## Features

- **Organic Series (`S01`, `S02`, …)** with sequential **Episodes (`S01-E01`, `S01-E02`, …)**
- **Inorganic Paid Ads (`AD01`, `AD02`, …)** with A/B **Variants (`AD01-V1`, …)** and **Special Ads (`SP01-E01`, …)**
- **Collaborative Script Studio:** Opening hook (3s), structured script, visual cues, captions, AI Flow cast tags, CTA, and scheduled date
- **Founder Notes & Approvals:** Separate notes/idea thread so founder feedback never overwrites the script, plus 1-click **Approve Script** / **Needs Changes**
- **Tamper-Resistant Audit Trail ("Who Did What"):** PostgreSQL triggers log every create, edit, status change, note, approval, and metric update into `activity_logs`
- **Automatic Script Version History:** Full snapshots saved to `content_revisions` on every script edit with **1-click Restore**
- **Performance Analytics & Post-Mortem Loop:** Video link, views, likes, comments, shares, saves, clicks, leads, demos, customers won, ad spend (₹), auto-calculated Engagement Rate / Save Rate / CPL, growth snapshots (`Day 1`, `Day 7`, …), and structured **What Went Well / What Went Wrong / Next Action**
- **Idea Inbox & Winner Promotion:** 5-second quick capture for random ideas, 1-click promote into any Series/Campaign, and 1-click promote winning Organic episodes into Paid Ad variants
- **Direct Share Links:** Share `#/content/S01-E01` in WhatsApp to open straight to a specific script

## Where Data Is Stored (Supabase PostgreSQL)

All data lives in the **Supabase** project `apoinza-content-hub` (`ap-south-1` Mumbai):

| Table | Purpose |
| :--- | :--- |
| `profiles` | Team members (`founder`, `intern`, `editor`, `team`) |
| `series` | Organic Series, Paid Ad Campaigns, and Special Ads |
| `content_items` | Episodes, ad variants, scripts, links, metrics, and post-mortems |
| `content_notes` | Founder notes, ideas, change requests, and approvals |
| `content_revisions` | Automatic script snapshots for 1-click restore |
| `metric_snapshots` | Historical view/lead check-ins over time |
| `quick_ideas` | Unassigned idea inbox before promotion |
| `activity_logs` | Append-only audit trail (who changed what and when) |
| `app_settings` | North Star goal progress (`12 → 100 paying clinics`) |

All tables enforce **Row Level Security (RLS)** requiring an authenticated Supabase session (email + password login).

## Local Development

```bash
npm install
npm run dev
```

## Deployment

Deployed via **GitHub Actions → GitHub Pages** on every push to `main` (see `.github/workflows/deploy.yml`).
