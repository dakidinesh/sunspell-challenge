# PodcastOS AI

The AI Workspace for Podcast Creators.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

- Marketing site: `/`
- Demo dashboard: `/demo` → `/dashboard`
- Upload + auto-transcribe + summary: `/upload`

Demo mode is on by default — no API keys required.

## Stack

- Next.js 15 · React 19 · TypeScript · Tailwind CSS · shadcn/ui
- Framer Motion · Recharts · Zod · React Hook Form
- Prisma · PostgreSQL · AssemblyAI (optional) · Cloudflare R2 (optional) · Clerk (optional)

## Environment

Copy `.env.example` to `.env.local`:

```bash
cp .env.example .env.local
```

| Variable | Purpose |
|----------|---------|
| `DEMO_MODE` | `true` uses seeded data + mock AI Studio |
| `ASSEMBLYAI_API_KEY` | Live upload transcription |
| `CF_ACCOUNT_ID` / `CF_R2_*` | Cloudflare R2 media storage |
| `CF_R2_PUBLIC_BASE_URL` | Public URL base for R2 objects (needed for AssemblyAI fetch) |
| `OPENAI_API_KEY` | AI Studio + viral clip detection |
| `DATABASE_URL` | **Supabase/Postgres** — required on Vercel; local falls back to `.data/*.json` if unset |
| Clerk keys | Real auth when configured |

Clip **Export** uses browser FFmpeg.wasm + R2 upload (Vercel-safe). See “Clip export” below.

## Database (Supabase + Vercel)

Episodes, clips, AI assets, strategist reports, and YouTube OAuth tokens persist in **Postgres** when `DATABASE_URL` is set. Media files stay on **Cloudflare R2**.

### Local (optional Docker)

```bash
docker compose up -d
npx prisma db push
```

Without `DATABASE_URL`, the app uses `.data/episodes.json` and `.data/clips.json` (fine for local demos; **not** durable on Vercel).

### Supabase (recommended for deploy)

1. Create a project at [supabase.com](https://supabase.com)
2. **Project Settings → Database → Connection string**
3. **For Vercel (required):** choose **Connection pooling** → **Transaction** mode  
   - Host looks like `aws-0-….pooler.supabase.com`  
   - Port **`6543`** (not `db.…supabase.co:5432`)  
   - Username is often `postgres.<project-ref>`  
   - Append `?pgbouncer=true&sslmode=require` if missing
4. Set that URI as `DATABASE_URL` in Vercel env vars, then **redeploy**
5. Locally you may keep the direct `:5432` URI for `prisma db push`, or use the same pooler URI
6. Push schema once (direct or pooler both work from your laptop):

```bash
npx prisma db push
```

**Do not** use `db.<project>.supabase.co:5432` as `DATABASE_URL` on Vercel — serverless cannot reliably reach the direct host (`Can't reach database server`).
### Vercel env checklist

- `DATABASE_URL` (Supabase pooled URI)
- `CF_ACCOUNT_ID`, `CF_R2_*`, `CF_R2_PUBLIC_BASE_URL`
- `ASSEMBLYAI_API_KEY`, `OPENAI_API_KEY`
- `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REDIRECT_URI=https://YOUR_DOMAIN/api/youtube/callback`
- `DEMO_MODE=false`

Build runs `prisma generate` automatically (`npm run build` / `postinstall`).

## Scripts

- `npm run dev` — development server
- `npm run build` — `prisma generate` + production build
- `npm run start` — start production server
- `npm run lint` — ESLint
- `npm run db:push` — apply Prisma schema to the database

## Clip export (Vercel-friendly)

**Generate AI Clips** and **Preview** run on any host (including Vercel).

**Export Clip** cuts video in the **browser** with [FFmpeg.wasm](https://ffmpegwasm.netlify.app/), then uploads the MP4 to Cloudflare R2. No system `ffmpeg` binary is required on the server — this works on **free Vercel**.

Requirements:

1. Episode has `mediaUrl` on R2
2. R2 env vars configured
3. First export downloads the WASM core (~25MB) once per session

Optional: server-side `/api/clips/[id]/export` still exists for hosts with system FFmpeg (Docker/Railway). The Clips UI uses the browser path by default.

### R2 CORS (required for browser uploads on Vercel)

Large episode files upload **directly from the browser to R2** (presigned PUT), then a small JSON API starts transcription. Configure bucket CORS in Cloudflare R2:

```json
[
  {
    "AllowedOrigins": ["https://YOUR_VERCEL_DOMAIN", "http://localhost:3000"],
    "AllowedMethods": ["GET", "PUT", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

Without `PUT` + your Vercel origin, the browser upload will fail CORS even when R2 credentials are set.

Browser clip export uses `/api/media/proxy` so R2 CORS is usually **not** required for that path. If you fetch R2 URLs directly from the client for other features, keep `GET` / `HEAD` as above.