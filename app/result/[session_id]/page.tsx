'use client'

import { useEffect, useState } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

interface RoastResult {
  grade: string
  roast: string
  issues: Array<{ title: string; description: string }>
  fixes: Array<{ title: string; rewrite: string }>
  verdict: string
}

interface SessionData {
  id: string
  ad_copy: string
  result: RoastResult
  status: string
}

function GradeDisplay({ grade }: { grade: string }) {
  const getColor = (g: string) => {
    if (g.startsWith('A')) return 'text-green-400 border-green-400'
    if (g.startsWith('B')) return 'text-green-400 border-green-400'
    if (g.startsWith('C')) return 'text-yellow-400 border-yellow-400'
    return 'text-red-500 border-red-500'
  }

  return (
    <div className={`text-8xl font-black border-4 w-40 h-40 flex items-center justify-center rounded-2xl ${getColor(grade)}`}>
      {grade}
    </div>
  )
}

export default function ResultPage() {
  const params = useParams()
  const sessionId = params.session_id as string
  const [data, setData] = useState<SessionData | null>(null)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [dots, setDots] = useState('.')

  useEffect(() => {
    const interval = setInterval(() => {
      setDots(d => d.length >= 3 ? '.' : d + '.')
    }, 500)
    return () => clearInterval(interval)
  }, [])

  useEffect(() => {
    if (!sessionId) return

    let attempts = 0
    const maxAttempts = 20

    const poll = async () => {
      try {
        const res = await fetch(`/api/result/${sessionId}`)
        const json = await res.json()

        if (json.status === 'complete' && json.result) {
          setData(json)
          setLoading(false)
          return
        }

        if (json.status === 'error') {
          setError(json.message || 'Failed to load result')
          setLoading(false)
          return
        }

        attempts++
        if (attempts >= maxAttempts) {
          setError('Taking too long. Please refresh the page.')
          setLoading(false)
          return
        }

        setTimeout(poll, 3000)
      } catch (_err) {
        attempts++
        if (attempts >= maxAttempts) {
          setError('Failed to load result. Please try refreshing.')
          setLoading(false)
        } else {
          setTimeout(poll, 3000)
        }
      }
    }

    poll()
  }, [sessionId])

  if (loading) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-6">🔥</div>
          <h1 className="text-3xl font-black mb-4">Roasting your ad{dots}</h1>
          <p className="text-gray-500 max-w-sm mx-auto">
            Our AI copywriter is tearing your ad apart and figuring out exactly how to fix it.
          </p>
          <div className="mt-8 flex gap-2 justify-center">
            {[0,1,2].map(i => (
              <div
                key={i}
                className="w-3 h-3 bg-red-500 rounded-full animate-bounce"
                style={{ animationDelay: `${i * 0.15}s` }}
              />
            ))}
          </div>
        </div>
      </main>
    )
  }

  if (error) {
    return (
      <main className="min-h-screen bg-[#0a0a0a] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="text-6xl mb-6">😬</div>
          <h1 className="text-3xl font-black mb-4 text-red-500">Something went wrong</h1>
          <p className="text-gray-400 mb-8">{error}</p>
          <div className="space-y-3">
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-red-600 hover:bg-red-500 text-white font-bold py-3 rounded-lg transition-colors"
            >
              Try Again
            </button>
            <Link href="/" className="block text-gray-500 hover:text-white transition-colors">
              Back to Home
            </Link>
          </div>
        </div>
      </main>
    )
  }

  if (!data) return null

  const { result } = data
  const shareText = encodeURIComponent(`My ad got a ${result.grade} on @RoastMyAd 😬 "${result.verdict}" — get your ad roasted at roastmyad.com`)

  return (
    <main className="min-h-screen bg-[#0a0a0a]">
      <div className="max-w-3xl mx-auto px-6 py-16">
        {/* Header */}
        <div className="mb-4">
          <span className="text-red-500 text-sm font-bold uppercase tracking-widest">The Verdict Is In</span>
        </div>
        <h1 className="text-4xl font-black mb-12">Your Ad Report Card</h1>

        {/* Scorecard */}
        <div className="border border-gray-800 rounded-2xl p-8 mb-8 bg-[#0d0d0d] flex items-center gap-8">
          <GradeDisplay grade={result.grade} />
          <div>
            <h2 className="text-xl font-bold text-gray-400 mb-3 uppercase tracking-wider text-sm">The Roast</h2>
            <p className="text-xl text-white leading-relaxed">{result.roast}</p>
          </div>
        </div>

        {/* Issues */}
        <div className="mb-8">
          <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
            <span className="text-red-500">⚠</span> What&apos;s Actually Wrong
          </h2>
          <div className="space-y-4">
            {result.issues?.map((issue, i) => (
              <div key={i} className="border border-red-900/50 bg-red-950/20 rounded-xl p-5">
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-red-500 font-black text-sm">#{i + 1}</span>
                  <h3 className="font-bold text-red-400">{issue.title}</h3>
                </div>
                <p className="text-gray-300 text-sm leading-relaxed">{issue.description}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Fixes */}
        <div className="mb-8">
          <h2 className="text-2xl font-black mb-6 flex items-center gap-3">
            <span className="text-green-500">✓</span> How To Fix It
          </h2>
          <div className="space-y-4">
            {result.fixes?.map((fix, i) => (
              <div key={i} className="border border-green-900/50 bg-green-950/20 rounded-xl p-5">
                <h3 className="font-bold text-green-400 mb-3">{fix.title}</h3>
                <div className="bg-[#0a0a0a] border border-gray-800 rounded-lg p-4">
                  <p className="text-gray-200 text-sm leading-relaxed font-mono">{fix.rewrite}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Verdict */}
        <div className="border border-gray-700 rounded-xl p-6 mb-8 bg-[#111]">
          <h2 className="text-sm font-bold uppercase tracking-widest text-gray-500 mb-3">Final Verdict</h2>
          <p className="text-xl font-bold text-white">{result.verdict}</p>
        </div>

        {/* Actions */}
        <div className="flex gap-4 flex-col sm:flex-row">
          <a
            href={`https://twitter.com/intent/tweet?text=${shareText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 bg-[#111] border border-gray-700 hover:border-gray-500 text-white font-bold py-4 rounded-xl transition-colors text-center flex items-center justify-center gap-2"
          >
            <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-4.714-6.231-5.401 6.231H2.744l7.73-8.835L1.254 2.25H8.08l4.253 5.622zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
            Share on X
          </a>
          <Link
            href="/"
            className="flex-1 bg-red-600 hover:bg-red-500 text-white font-bold py-4 rounded-xl transition-colors text-center"
          >
            Roast Another Ad →
          </Link>
        </div>
      </div>
    </main>
  )
}
