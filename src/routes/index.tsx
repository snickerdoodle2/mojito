import { createFileRoute, Link } from '@tanstack/react-router'
import {
  Terminal as TerminalIcon,
  Users,
  Zap,
  Globe,
  Lock,
  Activity,
} from 'lucide-react'
import { Button } from '#/components/ui/button'
import { Card, CardContent } from '#/components/ui/card'

export const Route = createFileRoute('/')({ component: App })

function App() {
  const features = [
    {
      icon: <Users className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Real-time Collaboration',
      description:
        'Multiple users can connect to the same terminal session and see updates in real-time. Perfect for pair programming and debugging.',
    },
    {
      icon: <Zap className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Instant Sync',
      description:
        'Terminal output synchronizes instantly across all connected clients. No delays, no lag, just pure real-time streaming.',
    },
    {
      icon: <Globe className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Share Anywhere',
      description:
        'Generate a shareable link and collaborate with anyone, anywhere. No installation required, just share and connect.',
    },
    {
      icon: <Lock className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Secure Sessions',
      description:
        'Each session gets a unique ID and runs in isolation. Your terminal sessions are private and secure.',
    },
    {
      icon: <Activity className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Session History',
      description:
        'Late joiners see the full terminal history. Never miss important context when joining an ongoing session.',
    },
    {
      icon: <TerminalIcon className="w-12 h-12 text-lime-400 drop-shadow-[0_0_12px_rgba(163,230,53,0.6)]" />,
      title: 'Full Terminal Support',
      description:
        'Complete terminal emulation with ANSI colors, cursor control, and all the features you expect from a modern terminal.',
    },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-950 via-slate-900 to-slate-950">
      {/* Animated background gradient orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-lime-500/10 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl animate-pulse [animation-delay:1s]" />
        <div className="absolute top-1/2 right-1/3 w-96 h-96 bg-green-500/10 rounded-full blur-3xl animate-pulse [animation-delay:2s]" />
      </div>

      <section className="relative py-24 px-6 text-center overflow-hidden">
        <div className="relative max-w-6xl mx-auto">
          <div className="flex items-center justify-center gap-8 mb-8 animate-fade-in">
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-lime-500 to-emerald-500 rounded-3xl blur-2xl opacity-50 animate-pulse" />
              <div className="relative p-8 bg-gradient-to-br from-slate-800 to-slate-900 rounded-3xl border-2 border-lime-500/30 shadow-2xl">
                <TerminalIcon className="w-20 h-20 md:w-28 md:h-28 text-lime-400 drop-shadow-[0_0_16px_rgba(163,230,53,0.8)]" />
              </div>
            </div>
            <h1 className="text-6xl md:text-8xl font-black text-white [letter-spacing:-0.04em]">
              <span className="bg-gradient-to-r from-lime-400 via-emerald-400 to-green-400 bg-clip-text text-transparent drop-shadow-lg animate-gradient">
                Mojito
              </span>
            </h1>
          </div>

          <p className="text-2xl md:text-4xl text-gray-200 mb-6 font-light tracking-tight animate-fade-in-delay-1">
            Share your terminal in real-time
          </p>

          <p className="text-lg md:text-xl text-gray-400 max-w-3xl mx-auto mb-10 leading-relaxed animate-fade-in-delay-2">
            Collaborate with your team through live terminal sessions. Create, share, and watch terminals together with instant synchronization powered by Supabase Realtime.
          </p>

          <div className="flex flex-col items-center gap-6 animate-fade-in-delay-3">
            <div className="flex flex-wrap gap-4 justify-center">
              <Link to="/terminal">
                <Button variant="gradient" size="lg" className="group">
                  <TerminalIcon className="w-5 h-5 group-hover:rotate-12 transition-transform" />
                  Create Terminal Session
                </Button>
              </Link>
            </div>
            <p className="text-gray-500 text-sm px-4 py-2 rounded-full bg-slate-800/50 backdrop-blur-sm border border-slate-700/50">
              ✨ Real-time terminal sharing • No installation required
            </p>
          </div>
        </div>
      </section>

      <section className="relative py-20 px-6 max-w-7xl mx-auto">
        <div className="text-center mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Why Mojito?
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            The simplest way to share your terminal with others. No setup, no hassle.
          </p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((feature, index) => (
            <Card
              key={index}
              className="group border-slate-700/50 hover:border-lime-500/50 hover:shadow-lime-500/20 transition-all duration-500 hover:-translate-y-1 animate-fade-in-up"
              style={{ animationDelay: `${index * 100}ms` }}
            >
              <CardContent className="p-8">
                <div className="mb-6 transform group-hover:scale-110 group-hover:rotate-3 transition-transform duration-300">
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold text-white mb-3 group-hover:text-lime-400 transition-colors">
                  {feature.title}
                </h3>
                <p className="text-gray-400 leading-relaxed">
                  {feature.description}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>
    </div>
  )
}
