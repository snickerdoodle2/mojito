import { HeadContent, Scripts, createRootRoute, Outlet } from '@tanstack/react-router'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { useState, useEffect } from 'react'

import Header from '../components/Header'
import { getCurrentUser } from '../lib/auth'
import { AuthContext } from '../contexts/AuthContext'
import type { AuthUser } from '../types/auth'

import appCss from '../styles.css?url'

export const Route = createRootRoute({
  head: () => ({
    meta: [
      {
        charSet: 'utf-8',
      },
      {
        name: 'viewport',
        content: 'width=device-width, initial-scale=1',
      },
      {
        title: 'Mojito - Real-time Terminal Sharing',
      },
      {
        name: 'description',
        content:
          'Experience real-time collaborative terminal sessions powered by TanStack Start and Supabase Realtime.',
      },
    ],
    links: [
      {
        rel: 'stylesheet',
        href: appCss,
      },
    ],
  }),
  component: RootComponent,
})

function RootComponent() {
  return <RootDocument />
}

function RootDocument() {
  const [auth, setAuth] = useState<AuthUser | null>(null)
  const [isAuthLoading, setIsAuthLoading] = useState(true)

  useEffect(() => {
    // Load auth state on client side only
    getCurrentUser().then((user) => {
      setAuth(user)
      setIsAuthLoading(false)
    })
  }, [])

  return (
    <html lang="en" className="dark">
      <head>
        <HeadContent />
      </head>
      <body className="antialiased">
        <AuthContext.Provider value={{ auth, isAuthLoading }}>
          <Header />
          <RootDocumentContent />
          <TanStackDevtools
            config={{
              position: 'bottom-right',
            }}
            plugins={[
              {
                name: 'Tanstack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
          <Scripts />
        </AuthContext.Provider>
      </body>
    </html>
  )
}

function RootDocumentContent() {
  return <Outlet />
}
