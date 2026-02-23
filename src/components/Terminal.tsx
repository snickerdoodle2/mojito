import { useEffect, useRef, forwardRef, useImperativeHandle } from 'react'
import { Terminal as XTerm } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'

interface TerminalProps {
  onData?: (data: string) => void
  onResize?: (cols: number, rows: number) => void
  readOnly?: boolean
}

export interface TerminalHandle {
  write: (data: string) => void
  clear: () => void
  fit: () => void
}

export const Terminal = forwardRef<TerminalHandle, TerminalProps>(
  ({ onData, onResize, readOnly = false }, ref) => {
    const terminalRef = useRef<HTMLDivElement>(null)
    const xtermRef = useRef<XTerm | null>(null)
    const fitAddonRef = useRef<FitAddon | null>(null)

    useEffect(() => {
      if (!terminalRef.current) return

      // Create terminal instance
      const xterm = new XTerm({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        theme: {
          background: '#0a0f0a',
          foreground: '#e8f5e8',
          cursor: '#84cc16',
          cursorAccent: '#0a0f0a',
          selectionBackground: '#84cc1640',
          black: '#1e291e',
          red: '#ef4444',
          green: '#22c55e',
          yellow: '#eab308',
          blue: '#3b82f6',
          magenta: '#a855f7',
          cyan: '#10b981',
          white: '#e8f5e8',
          brightBlack: '#475547',
          brightRed: '#f87171',
          brightGreen: '#4ade80',
          brightYellow: '#facc15',
          brightBlue: '#60a5fa',
          brightMagenta: '#c084fc',
          brightCyan: '#34d399',
          brightWhite: '#f0fdf4',
        },
        convertEol: true,
        disableStdin: readOnly,
        cursorStyle: 'block',
        cursorWidth: 2,
        letterSpacing: 0.5,
        lineHeight: 1.2,
        allowTransparency: true,
      })

      // Add addons
      const fitAddon = new FitAddon()
      xterm.loadAddon(fitAddon)
      xterm.loadAddon(new WebLinksAddon())

      // Open terminal
      xterm.open(terminalRef.current)
      fitAddon.fit()

      // Handle input
      if (onData && !readOnly) {
        xterm.onData((data) => {
          onData(data)
        })
      }

      // Handle resize
      const handleResize = () => {
        fitAddon.fit()
        if (onResize) {
          onResize(xterm.cols, xterm.rows)
        }
      }

      window.addEventListener('resize', handleResize)

      xtermRef.current = xterm
      fitAddonRef.current = fitAddon

      return () => {
        window.removeEventListener('resize', handleResize)
        xterm.dispose()
      }
    }, [readOnly, onData, onResize])

    // Expose methods via ref
    useImperativeHandle(ref, () => ({
      write: (data: string) => {
        xtermRef.current?.write(data)
      },
      clear: () => {
        xtermRef.current?.clear()
      },
      fit: () => {
        fitAddonRef.current?.fit()
      },
    }))

    return (
      <div
        ref={terminalRef}
        className="w-full h-full bg-[#0a0f0a]"
        style={{ padding: '12px' }}
      />
    )
  }
)

Terminal.displayName = 'Terminal'
