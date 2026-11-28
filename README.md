# Kifi Hospital Voice Agent

**Asha**, an AI phone receptionist that books, changes and cancels hospital appointments in Hinglish and English,
plus a **staff portal** where reception sees every booking and call live.

Built on **Rasen** (voice agent), **Supabase** (database, booking rules, tools, webhooks) and **Next.js** (portal,
deployed on Vercel). Kifi Multispeciality Hospital is fictional; all names and numbers are demo data.

> Start with **[docs/PROJECT_KNOWLEDGE.md](docs/PROJECT_KNOWLEDGE.md)**: architecture, what works, every problem we
> hit and how it was fixed. Feedback for the Rasen team: **[docs/RASEN_FEEDBACK.md](docs/RASEN_FEEDBACK.md)**.

---

## What's in the repo

| Folder | Contents |
|---|---|
| `portal/` | Staff portal (Next.js 15, Tailwind, shadcn/ui). Deploy this folder to Vercel. See [portal/README.md](portal/README.md) |
| `supabase/migrations/` | `001–004` schema, booking engine, seed, scheduled jobs · `005_portal.sql` live updates + reports · `006_hardening.sql` tighter staff permissions |
| `supabase/functions/` | `agent-tools` (Asha's 8 booking tools) · `rasen-webhook` (stores calls, links bookings) |
| `rasen/` | Paste-ready prompt sections, tool JSON, setup guide, knowledge base, reminder agent |
| `docs/` | Project knowledge, Rasen feedback |
| `scripts/` | `call_me.py` (make Asha call your phone) · data builders |
| `testing/` | 5-call quick test script · full test plan |
| `data/` | Hospital master data workbook |
| `BUILD_GUIDE.md` | Original step-by-step build guide · `DEMO_AND_SALES_KIT.md` demo script and pitch |

---

## Run the portal locally

```bash
cd portal
cp .env.local.example .env.local   # then fill in the values (see portal/README.md)
npm install
npm run dev
```

## Deploy the portal to Vercel (for testers)

1. **vercel.com → Add New → Project → Import** this GitHub repository.
2. **Root Directory: `portal`** (click *Edit* next to it). Framework is detected as Next.js; leave build settings.
3. **Environment Variables**, before the first deploy:

   | Name | Value | Sensitive |
   |---|---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` | No |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `sb_publishable_…` | No |
   | `SUPABASE_SERVICE_ROLE_KEY` | `sb_secret_…` (Admin → Staff, slot rebuild) | **Yes** |
   | `RASEN_API_KEY` | Rasen key with `calls.read` (recordings) | **Yes** |

4. **Deploy.** Then in Supabase → **Authentication → URL Configuration**: set **Site URL** to the Vercel address and add
   `https://<your-app>.vercel.app/**` to **Redirect URLs**.
5. Sign in, then create tester logins in **Admin → Staff**.

Vercel's free *Hobby* plan is for non-commercial use; use *Pro* for a paying hospital.

---

## Backend setup (once)

Supabase SQL Editor: run `supabase/migrations/001` → `006` in order. Deploy the Edge Functions:

```bash
npx supabase login
npx supabase functions deploy agent-tools --no-verify-jwt --project-ref <project-ref>
npx supabase functions deploy rasen-webhook --no-verify-jwt --project-ref <project-ref>
```

Secrets (Supabase → Edge Functions → Secrets): `AGENT_TOOL_SECRET`, `RASEN_WEBHOOK_SECRET`. Then follow
[rasen/RASEN_SETUP_GUIDE.md](rasen/RASEN_SETUP_GUIDE.md) for the Rasen side. **Publish** the agent after every change:
phone calls use only the published version.

---

## Security

- Keys live only in `portal/.env.local` (git-ignored), Supabase secrets and Vercel. Never commit them or paste them
  in chat or screenshots.
- Keep this repository **private**: it names the Supabase project and function URLs (they are protected by secrets,
  but there's no reason to publish them).
- Call recordings (`*.ogg`) are git-ignored; they contain patient conversations.
