# Terminal Sharing App - Quick Start

## 📋 What Was Built

A real-time terminal sharing application where multiple users can view and interact with the same terminal session, powered by Supabase Channels.

## 📁 Files Created

```
src/
├── components/
│   ├── Terminal.tsx              ✅ xterm.js wrapper component
│   └── TerminalWrapper.tsx       ✅ Integrated terminal with session management
├── hooks/
│   └── useTerminalSession.ts     ✅ Session lifecycle & Supabase channels
├── lib/
│   ├── supabase.ts               ✅ Client-side Supabase client
│   └── supabase-server.ts        ✅ Server-side Supabase client
├── routes/
│   ├── terminal.tsx              ✅ Create session page
│   └── terminal/$sessionId.tsx   ✅ Live terminal session page
├── server/
│   ├── terminal-manager.ts       ✅ PTY spawning & channel broadcasting
│   └── terminal-sessions.ts      ✅ Server functions (API)
└── types/
    └── terminal.ts               ✅ TypeScript types

Configuration:
├── .env.local                    ⚠️  NEEDS YOUR CREDENTIALS
├── TERMINAL_SETUP.md             📖 Full setup guide
└── QUICK_START.md                📄 This file
```

## ⚡ Quick Setup (3 Steps)

### 1️⃣ Create Supabase Project

Go to https://supabase.com → New Project

### 2️⃣ Run SQL Schema

In Supabase Dashboard → SQL Editor, paste and run:

```sql
CREATE TABLE terminal_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'active',
  shell TEXT DEFAULT '/bin/bash',
  cols INTEGER DEFAULT 80,
  rows INTEGER DEFAULT 24,
  metadata JSONB DEFAULT '{}'::jsonb
);

CREATE INDEX idx_terminal_sessions_status ON terminal_sessions(status);
ALTER TABLE terminal_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow all" ON terminal_sessions FOR ALL USING (true) WITH CHECK (true);
```

### 3️⃣ Add Your Credentials

Edit `.env.local`:

```env
VITE_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

Get these from: Supabase Dashboard → Settings → API

## 🚀 Run It

```bash
bun --bun run dev
```

Then:
1. Open http://localhost:3000
2. Click "Shared Terminal Demo"
3. Click "Create Terminal Session"
4. Type commands!
5. Share the link with others to collaborate

## 🧪 Test Multi-Client Sync

1. Create a terminal session
2. Click "Share Link" button
3. Open the link in a new tab/window
4. Type in either tab
5. Watch both terminals update in real-time! ✨

## 📚 How It Works

```
┌─────────┐                    ┌──────────┐                    ┌─────────┐
│ Client A│                    │  Server  │                    │ Client B│
└────┬────┘                    └────┬─────┘                    └────┬────┘
     │                              │                               │
     │ 1. Create Session            │                               │
     ├─────────────────────────────>│                               │
     │                              │ Spawn PTY                     │
     │                              │ Create Channel                │
     │<─────────────────────────────┤                               │
     │                              │                               │
     │ 2. Subscribe to Channel      │                               │
     ├─────────────────────────────>│                               │
     │                              │                               │
     │                              │      3. Join Same Channel     │
     │                              │<──────────────────────────────┤
     │                              │                               │
     │ 4. Send Input "ls"           │                               │
     ├─────────────────────────────>│                               │
     │                              │ Write to PTY                  │
     │                              │ PTY outputs result            │
     │                              │ Broadcast via Channel         │
     │<─────────────────────────────┤──────────────────────────────>│
     │ 5. Receive & Display Output  │  5. Receive & Display Output  │
     │                              │                               │
```

## 🔑 Key Features

- ✅ **Real-time sync** via Supabase Channels (Broadcast API)
- ✅ **No database overhead** for I/O (only metadata stored)
- ✅ **Multiple viewers** can watch the same terminal
- ✅ **All clients can type** (collaborative mode)
- ✅ **Session history** buffered (last 1000 lines) for late joiners
- ✅ **Full color support** with xterm.js

## ⚠️ Important Notes

### Deployment
- **NOT serverless-compatible** (needs node-pty)
- Deploy to: Fly.io, Railway, Render, VPS
- Don't use: Vercel, Netlify (serverless platforms)

### Security (MVP)
- Currently no authentication
- Anyone with session ID can access
- Add Supabase Auth for production

## 🐛 Troubleshooting

**Server won't start:**
- Check `.env.local` has valid Supabase credentials
- Verify SQL schema was created in Supabase

**Terminal not connecting:**
- Open browser DevTools → Network tab
- Look for WebSocket connection to Supabase
- Check Console for errors

**Commands not syncing:**
- Verify both clients have same session ID
- Check Supabase Realtime is enabled (it's on by default)

## 📖 More Info

See `TERMINAL_SETUP.md` for:
- Detailed architecture
- Advanced configuration
- Production deployment guide
- Security best practices
- Future extension ideas

---

Built with ❤️ using:
- TanStack Start
- Supabase Channels
- node-pty
- xterm.js
