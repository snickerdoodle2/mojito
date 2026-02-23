import { useRef, useState, useCallback } from 'react'
import { Terminal, type TerminalHandle } from './Terminal'
import { useTerminalSession } from '../hooks/useTerminalSession'

interface TerminalWrapperProps {
  sessionId?: string
  autoCreate?: boolean
  readOnly?: boolean
}

export function TerminalWrapper({
  sessionId,
  autoCreate = false,
  readOnly = false,
}: TerminalWrapperProps) {
  const terminalRef = useRef<TerminalHandle>(null)
  const [isClosed, setIsClosed] = useState(false)

  const handleOutput = useCallback((data: string) => {
    terminalRef.current?.write(data)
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
    })

  const handleData = async (data: string) => {
    if (!readOnly && !isClosed) {
      try {
        await sendInput(data)
      } catch (err) {
        console.error('Failed to send input:', err)
      }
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
      <div className="flex items-center justify-center h-full bg-slate-900">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-4 border-cyan-500 border-t-transparent rounded-full animate-spin"></div>
          <div className="text-white text-sm">Loading terminal...</div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-900">
        <div className="flex flex-col items-center gap-3 max-w-md p-6">
          <div className="text-red-500 text-4xl">⚠</div>
          <div className="text-red-400 text-lg font-semibold">
            Error Loading Terminal
          </div>
          <div className="text-gray-400 text-sm text-center">
            {error.message}
          </div>
        </div>
      </div>
    )
  }

  if (!session) {
    return (
      <div className="flex items-center justify-center h-full bg-slate-900">
        <div className="text-gray-400">No terminal session</div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full bg-gray-900">
      <div className="flex items-center gap-2 px-4 py-2 bg-gray-800 border-b border-gray-700">
        <div className="flex items-center gap-2">
          <div
            className={`w-2 h-2 rounded-full transition-colors ${
              isClosed
                ? 'bg-gray-500'
                : isConnected
                  ? 'bg-green-500'
                  : 'bg-yellow-500 animate-pulse'
            }`}
          />
          <span className="text-sm text-gray-300">
            {isClosed
              ? 'Closed'
              : isConnected
                ? 'Connected'
                : 'Connecting...'}
          </span>
        </div>
        <div className="text-sm text-gray-500 ml-auto font-mono">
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
