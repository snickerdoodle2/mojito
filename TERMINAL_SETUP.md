# Terminal Sharing Application - Setup Guide

This guide will help you set up and run the terminal sharing application.

## Prerequisites

- Node.js 18+ or Bun
- A Supabase account (https://supabase.com)

## 1. Create Supabase Project

1. Go to https://supabase.com and create a new project
2. Wait for the project to be provisioned

## 2. Setup Database Schema

In your Supabase dashboard, go to SQL Editor and run the following SQL:

```sql
-- Terminal Sessions Table (metadata only)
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

-- Indexes
CREATE INDEX idx_terminal_sessions_status ON terminal_sessions(status);

-- Enable RLS (allow all for MVP)
ALTER TABLE terminal_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow all" ON terminal_sessions FOR ALL USING (true) WITH CHECK (true);
```

## 3. Configure Environment Variables

1. In your Supabase project dashboard, go to Settings > API
2. Copy your project URL and anon/public key
3. Update `.env.local` file in the project root:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

## 4. Enable Supabase Realtime (Optional for Broadcast)

Supabase Broadcast API is enabled by default, so no additional configuration is needed for this application.

## 5. Install Dependencies

```bash
bun install
```

## 6. Run the Development Server

```bash
bun --bun run dev
```

The application will be available at http://localhost:3000

## 7. Test the Application

### Basic Testing:
1. Navigate to http://localhost:3000
2. Click "Shared Terminal Demo"
3. Click "Create Terminal Session"
4. You should see a terminal window
5. Type commands like `ls`, `pwd`, `echo "Hello"`

### Multi-Client Testing:
1. Create a terminal session
2. Copy the session URL using the "Share Link" button
3. Open the URL in a new browser tab or window
4. Type commands in either tab
5. Verify that output appears in both tabs simultaneously

### Real-Time Sync:
1. Run a command that produces output over time:
   ```bash
   for i in {1..10}; do echo $i; sleep 1; done
   ```
2. Verify numbers appear one by one in real-time
3. Confirm both tabs stay synchronized

## Architecture Overview

### Data Flow:
1. Server spawns a PTY process using node-pty
2. PTY output is captured and broadcast to Supabase Channel
3. All clients subscribed to the channel receive output in real-time
4. Clients render output in xterm.js terminal
5. Client input is broadcast to the channel
6. Server receives input from channel and writes to PTY process

### Key Files:
- `/src/server/terminal-manager.ts` - Core PTY management
- `/src/server/terminal-sessions.ts` - Server functions
- `/src/components/Terminal.tsx` - xterm.js wrapper
- `/src/components/TerminalWrapper.tsx` - Integrated component
- `/src/hooks/useTerminalSession.ts` - Session management hook
- `/src/routes/terminal.tsx` - Terminal index page
- `/src/routes/terminal/$sessionId.tsx` - Session page

## Features

- Real-time terminal output synchronization
- Multiple viewers can watch the same session
- All connected clients can send commands
- Session history buffered for late joiners (last 1000 lines)
- Powered by Supabase Realtime Channels

## Deployment Notes

### Server Requirements:
- Needs Node.js environment with PTY support (not serverless)
- Consider: VPS (DigitalOcean, Linode), Fly.io, Railway, Render
- Ensure server has bash/zsh installed

### Security Considerations:
- Add authentication before production
- Implement rate limiting for session creation
- Consider running PTY in sandboxed container
- Use Supabase RLS to restrict access by user

## Troubleshooting

### Terminal not connecting:
- Check that Supabase credentials in `.env.local` are correct
- Verify that the database schema was created successfully
- Check browser console for error messages

### Commands not appearing in other tabs:
- Verify Supabase Realtime is working (check Network tab for WebSocket connection)
- Ensure both tabs are viewing the same session ID
- Check server logs for errors

### PTY errors:
- Ensure the server has the necessary shell (bash/zsh)
- Check that node-pty is installed correctly
- Verify file permissions for PTY spawning

## Future Extensions

1. **Authentication**: Add Supabase Auth, associate sessions with users
2. **Permissions**: Session owner vs viewers (read-only mode)
3. **Recording**: Save full session for replay
4. **File Transfer**: Upload/download files through terminal
5. **Session Templates**: Pre-configured environments
6. **Collaborative Features**: Show user cursors, typing indicators
