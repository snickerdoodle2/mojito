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
