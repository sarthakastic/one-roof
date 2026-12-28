# One Roof

**Live together. Stay in sync.** A household coordination app for flatmates: chores that take turns, favors, a shared calendar, who's home, and an AI assistant that understands Hinglish. The backend is in [one-roof-api](https://github.com/sarthakastic/one-roof-api).

<img src="src/app/welcome/shots/chores-desktop.webp" alt="The chores board" width="640"> <img src="src/app/welcome/shots/home-mobile.webp" alt="The Home screen on a phone" width="190">

- Next.js (App Router), React, TypeScript, Tailwind, shadcn/ui
- TanStack Query for server data, dnd-kit for the board
- Supabase Auth with Google login. The browser uses Supabase only for auth; everything else goes through the API
- Vitest and Testing Library

## Local development

Needs Node 22 or later, and the API running on port 8000.

```bash
npm install
cp .env.example .env.local  # fill in values
npm run dev
```

Before pushing:

```bash
npm run lint && npm test && npm run build
```

Stop `npm run dev` before a build, because both write to `.next`.

## Where things are

- `src/app/welcome`: the landing page, shown at `/` to visitors who aren't logged in
- `src/app/(app)`: the screens after login. Each flat lives under `/w/[workspaceId]`
- `src/components/<feature>`: each feature's screens, queries and tests
- `src/components/art`: the drawings. Animations stop for people who turned on reduced motion
- `src/lib`: API calls and shared logic

## Deploying

Runs on Vercel. Set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_CONTACT_EMAIL`. They are built into the pages, so redeploy after changing one. Anyone can read them, so never put a secret in a `NEXT_PUBLIC_` setting.

Then add the site's address to the API's `CORS_ORIGINS`, to Supabase's redirect URLs (with `/auth/callback`), and to the Google client's JavaScript origins.

## Notes
- Tailwind is pinned to 4.3.3 from when this ran on Node 20.18. On Node 22 the pin can be lifted.
- The landing page's screenshots show a made-up flat. Retake them when the screens change.
- `NEXT_PUBLIC_WHATSAPP_LOGIN=true` shows WhatsApp login next to Google. Until then the login page says it's coming soon.
