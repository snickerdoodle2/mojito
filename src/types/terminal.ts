export interface TerminalSession {
  id: string
  created_at: string
  updated_at: string
  status: 'active' | 'closed' | 'error'
  shell: string
  cols: number
  rows: number
  metadata: Record<string, any>
  creator_id: string | null
}

export interface TerminalSessionWithAccess extends TerminalSession {
  accessLevel: 'owner' | 'read' | 'write'
}

export interface SessionWithAccess extends TerminalSession {
  accessLevel: 'owner' | 'read' | 'write'
  creator_username: string
  user_profiles?: {
    username: string
    avatar_url: string | null
  }
}

export interface TerminalPermission {
  id: string
  session_id: string
  user_id: string
  granted_by: string
  permission_type: 'read' | 'write'
  created_at: string
  user_profiles?: {
    username: string
    avatar_url: string | null
  }
}

export interface ChannelOutputMessage {
  type: 'output'
  data: string
}

export interface ChannelInputMessage {
  type: 'input'
  data: string
}

export interface ChannelResizeMessage {
  type: 'resize'
  cols: number
  rows: number
}

export type ChannelMessage =
  | ChannelOutputMessage
  | ChannelInputMessage
  | ChannelResizeMessage
