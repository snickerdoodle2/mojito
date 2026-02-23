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
          background: '#1e1e1e',
          foreground: '#d4d4d4',
          cursor: '#d4d4d4',
          black: '#000000',
          red: '#cd3131',
          green: '#0dbc79',
          yellow: '#e5e510',
          blue: '#2472c8',
          magenta: '#bc3fbc',
          cyan: '#11a8cd',
          white: '#e5e5e5',
          brightBlack: '#666666',
          brightRed: '#f14c4c',
          brightGreen: '#23d18b',
          brightYellow: '#f5f543',
          brightBlue: '#3b8eea',
          brightMagenta: '#d670d6',
          brightCyan: '#29b8db',
          brightWhite: '#e5e5e5',
        },
        convertEol: true,
        disableStdin: readOnly,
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
        className="w-full h-full"
        style={{ padding: '8px' }}
      />
    )
  }
)

Terminal.displayName = 'Terminal'
