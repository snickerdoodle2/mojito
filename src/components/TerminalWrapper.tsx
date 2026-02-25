import { useRef, useState, useCallback, useEffect } from 'react'
import { Terminal } from './Terminal'
import type { TerminalHandle } from './Terminal'
import { useTerminalSession } from '../hooks/useTerminalSession'
import { Loader2, AlertTriangle } from 'lucide-react'
import { Badge } from './ui/badge'
import { cn } from '#/lib/utils'

interface TerminalWrapperProps {
  sessionId?: string
  autoCreate?: boolean
  readOnly?: boolean
  userId: string
  accessToken: string
}

export function TerminalWrapper({
  sessionId,
  autoCreate = false,
  readOnly = false,
  userId,
  accessToken,
}: TerminalWrapperProps) {
  const terminalRef = useRef<TerminalHandle>(null)
  const [isClosed, setIsClosed] = useState(false)

  // Debounce/batch input before sending to channel
  const inputBufferRef = useRef<string>('')
  const inputTimerRef = useRef<NodeJS.Timeout | null>(null)
  const DEBOUNCE_MS = 8 // Reduced for better responsiveness

  // Queue output that arrives before the terminal is mounted
  const pendingScrollbackRef = useRef<string>('')

  const handleOutput = useCallback((data: string) => {
    if (terminalRef.current) {
      terminalRef.current.write(data)
    } else {
      pendingScrollbackRef.current += data
    }
  }, [])

  const handleClose = useCallback((exitCode?: number) => {
    setIsClosed(true)
    terminalRef.current?.write(
      `\r\n\r\n[Terminal session closed with exit code ${exitCode ?? 0}]\r\n`
    )
  }, [])

  const { session, isConnected, isLoading, error, sendInput, resize } =
    useTerminalSession({
      sessionId,
      autoCreate,
      onOutput: handleOutput,
      onClose: handleClose,
      userId,
      accessToken,
      readOnly,
    })

  // Flush buffered input
  const flushInput = useCallback(async () => {
    if (inputBufferRef.current && !readOnly && !isClosed) {
      const bufferedData = inputBufferRef.current
      inputBufferRef.current = ''

      try {
        await sendInput(bufferedData)
      } catch (err) {
        console.error('Failed to send input:', err)
      }
    }
  }, [readOnly, isClosed, sendInput])

  // Flush pending scrollback once the terminal is mounted (after loading)
  useEffect(() => {
    if (!session || !terminalRef.current) return
    if (pendingScrollbackRef.current) {
      terminalRef.current.write(pendingScrollbackRef.current)
      pendingScrollbackRef.current = ''
    }
  }, [session])

  // Cleanup timer on unmount or when session closes
  useEffect(() => {
    return () => {
      if (inputTimerRef.current) {
        clearTimeout(inputTimerRef.current)
        inputTimerRef.current = null
      }
    }
  }, [])

  // Flush remaining input when terminal closes
  useEffect(() => {
    if (isClosed && inputTimerRef.current) {
      clearTimeout(inputTimerRef.current)
      inputTimerRef.current = null
      flushInput()
    }
  }, [isClosed, flushInput])

  const handleData = (data: string) => {
    if (!readOnly && !isClosed) {
      // Add to buffer
      inputBufferRef.current += data

      // Clear existing timer
      if (inputTimerRef.current) {
        clearTimeout(inputTimerRef.current)
      }

      // Set new timer to flush
      inputTimerRef.current = setTimeout(() => {
        flushInput()
        inputTimerRef.current = null
      }, DEBOUNCE_MS)
    }
  }

  const handleResize = async (cols: number, rows: number) => {
    if (!isClosed) {
      try {
        await resize(cols, rows)
      } catch (err) {
        console.error('Failed to resize terminal:', err)
      }
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-950 to-slate-900">
        <div className="flex flex-col items-center gap-4 animate-fade-in">
          <Loader2 className="w-12 h-12 text-lime-400 animate-spin drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />
          <div className="text-white text-lg font-medium">Loading terminal...</div>
          <div className="text-gray-500 text-sm">Establishing connection</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-950 to-slate-900">
        <div className="flex flex-col items-center gap-4 max-w-md p-8 rounded-xl bg-slate-800/50 backdrop-blur-sm border border-red-500/30 animate-fade-in">
          <AlertTriangle className="w-16 h-16 text-red-400 drop-shadow-[0_0_12px_rgba(248,113,113,0.5)]" />
          <div className="text-red-400 text-xl font-bold text-center">
            Error Loading Terminal
          </div>
          <div className="text-gray-400 text-sm text-center leading-relaxed">
            {error.message}
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center h-full bg-gradient-to-br from-slate-950 to-slate-900">
        <div className="text-gray-400 text-lg">No terminal session</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-[#0a0f0a]">
      <div className="flex items-center justify-between px-4 py-2.5 bg-slate-900/80 backdrop-blur-sm border-b border-slate-700/50">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <div
              className={cn(
                'w-2.5 h-2.5 rounded-full transition-all duration-300',
                isClosed && 'bg-gray-500',
                !isClosed && isConnected && 'bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.6)] animate-pulse',
                !isClosed && !isConnected && 'bg-yellow-500 shadow-[0_0_8px_rgba(234,179,8,0.6)] animate-pulse'
              )}
            />
            <Badge
              variant={isClosed ? 'outline' : isConnected ? 'success' : 'warning'}
              className="text-xs"
            >
              {isClosed ? 'Closed' : isConnected ? 'Connected' : 'Connecting...'}
            </Badge>
          </div>
        </div>
        <div className="text-xs text-gray-500 font-mono bg-slate-800/50 px-2 py-1 rounded">
          {session.id.slice(0, 8)}...
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        <Terminal
          ref={terminalRef}
          onData={handleData}
          onResize={handleResize}
          readOnly={readOnly || isClosed}
        />
      </div>
    </div>
  )
}
