# Claude Code Instructions for Mojito

## Version Control

**This project uses Jujutsu (jj), NOT git.**

When creating commits:
- Use `jj status` to see working copy changes
- Use `jj describe -m "message"` to set commit description
- Use `jj new` to create a new commit and get a clean working copy
- Use `jj log` to view commit history

Never use git commands for committing changes in this project.

## Project Overview

Mojito is a real-time terminal sharing application built with:
- **Frontend**: TanStack Start (React), Tailwind CSS, shadcn/ui
- **Backend**: Node.js with node-pty for terminal emulation
- **Database**: Supabase (PostgreSQL)
- **Real-time**: Supabase Realtime Channels
- **Auth**: Supabase Auth (email/password)

## Key Features

1. **Real-time Terminal Sharing**: Multiple users can view and interact with shared terminal sessions
2. **User Authentication**: Email/password auth with user profiles
3. **Session Ownership**: Terminal sessions tracked by creator
4. **Debounced Input**: Optimized channel broadcasts for terminal input

## Development Notes

- Auth state managed via React Context (`src/contexts/AuthContext.tsx`)
- Server functions in `src/server/` directory
- Terminal management via `TerminalManager` class
- All terminal routes require authentication
