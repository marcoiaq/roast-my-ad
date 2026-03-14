'use client'

import { useState, useRef } from 'react'
import { loadStripe } from '@stripe/stripe-js'

const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!)

const EXAMPLE_ROASTS = [
  {
    business: "Fitness Supplement Brand",
    adCopy: "🔥 SUMMER SALE! Get ripped fast with our protein powder! 50% OFF today only! Buy now! Limited time! Click here! 💪",
    grade: "D",
    roast: "This reads like a used car salesman having a panic attack. Every word screams desperation — your prospect's BS detector just red-lined and they scrolled past.",
    topIssue: "You used 4 exclamation marks and 2 emojis in 2 sentences. That's not urgency, that's noise."
  },
  {
    business: "SaaS Project Management Tool",
    adCopy: "Introducing TaskFlow Pro — the revolutionary new way to manage your projects with cutting-edge AI technology and seamless integrations.",
    grade: "C-",
    roast: "Congratulations, you've perfectly described every other SaaS tool ever made. 'Revolutionary,' 'cutting-edge,' 'seamless' — these words have been murdered by overuse. Your prospect has seen this exact ad 400 times.",
    topIssue: "Zero specificity. What does it actually DO? How much time does it save? What pain does it kill?"
  },
  {
    business: "Local Real Estate Agent",
    adCopy: "Looking to buy or sell a home? I'm a trusted local real estate agent with 15 years of experience. Call me today for a free consultation!",
    grade: "D+",
    roast: "You're selling yourself, not the outcome. Nobody wants a real estate agent — they want to sell their house fast and for maximum money, or buy without getting screwed.",
    topIssue: "Lead with the result: 'Sell your home in 30 days or I cut my commission in half' obliterates 'trusted agent with 15 years experience.'"
  }
]

export default function Home() {
  const [adCopy, setAdCopy] = useState('')
  const [image, setImage] = useState<File | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!adCopy.trim()) {
      setError('Please paste your ad copy first.')
      return
    }
    setLoading(true)
    setError('')

    try {
      const formData = new FormData()
      formData.append('ad_copy', adCopy)
      if (image) formData.append('image', image)

      const res = await fetch('/api/create-checkout', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to create checkout')

      const stripe = await stripePromise
      if (!stripe) throw new Error('Stripe failed to load')

      window.location.href = data.url
    } catch (err: any) {
      setError(err.message || 'Something went wrong. Please try again.')
      setLoading(false)
    }
  }

  const gradeColor = (grade: string) => {
    if (grade.startsWith('A')) return 'text-green-400'
    if (grade.startsWith('B')) return 'text-green-400'
    if (grade.startsWith('C')) return 'text-yellow-400'
    return 'text-red-500'
  }

  return (
    <main className="min-h-screen bg-[#0a0a0a]">
      {/* Hero */}
      <section className="max-w-3xl mx-auto px-6 pt-20 pb-16">
        <div className="mb-4">
          <span className="text-red-500 text-sm font-bold uppercase tracking-widest">AI Ad Roaster</span>
        </div>
        <h1 className="text-5xl md:text-6xl font-black leading-tight mb-6">
          Your Ad Is Probably<br />
          <span className="text-red-500">Losing Money.</span>
        </h1>
        <p className="text-xl text-gray-400 mb-12 max-w-xl">
          Paste it here. Get a brutal, honest roast + exactly how to fix it.{' '}
          <span className="text-white font-bold">$9.</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <textarea
              value={adCopy}
              onChange={e => setAdCopy(e.target.value)}
              placeholder="Paste your ad copy here..."
              rows={8}
              className="w-full bg-[#111] border border-gray-800 rounded-lg p-4 text-white placeholder-gray-600 focus:outline-none focus:border-red-500 focus:ring-1 focus:ring-red-500 resize-none text-base"
            />
          </div>

          <div>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={e => setImage(e.target.files?.[0] || null)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="text-sm text-gray-500 hover:text-gray-300 border border-gray-800 rounded px-4 py-2 transition-colors"
            >
              {image ? `📎 ${image.name}` : '+ Attach ad image (optional)'}
            </button>
          </div>

          {error && (
            <p className="text-red-500 text-sm">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-red-600 hover:bg-red-500 disabled:bg-red-900 disabled:cursor-not-allowed text-white font-black text-xl py-5 rounded-lg transition-colors flex items-center justify-center gap-3"
          >
            {loading ? (
              <>
                <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24" fill="none">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/>
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/>
                </svg>
                Preparing checkout...
              </>
            ) : (
              'Roast My Ad → $9'
            )}
          </button>

          <p className="text-center text-gray-600 text-xs">
            Secure payment via Stripe. Results delivered instantly after payment.
          </p>
        </form>
      </section>

      {/* Divider */}
      <div className="border-t border-gray-900 max-w-3xl mx-auto" />

      {/* Example Roasts */}
      <section className="max-w-3xl mx-auto px-6 py-20">
        <h2 className="text-2xl font-black mb-2 text-gray-400 uppercase tracking-wider text-sm">Real Examples</h2>
        <h3 className="text-3xl font-black mb-12">What a Roast Looks Like</h3>

        <div className="space-y-8">
          {EXAMPLE_ROASTS.map((ex, i) => (
            <div key={i} className="border border-gray-800 rounded-xl p-6 bg-[#0d0d0d]">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <span className="text-xs text-gray-600 uppercase tracking-wider">{ex.business}</span>
                  <p className="text-gray-400 mt-1 text-sm italic">&quot;{ex.adCopy}&quot;</p>
                </div>
                <div className={`text-4xl font-black ml-6 shrink-0 ${gradeColor(ex.grade)}`}>
                  {ex.grade}
                </div>
              </div>
              <div className="border-t border-gray-800 pt-4 mt-4">
                <p className="text-white mb-3">{ex.roast}</p>
                <div className="bg-red-950/30 border border-red-900/50 rounded-lg p-3">
                  <span className="text-red-400 text-xs font-bold uppercase tracking-wider">Top Issue: </span>
                  <span className="text-gray-300 text-sm">{ex.topIssue}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-gray-900 max-w-3xl mx-auto px-6 py-8">
        <p className="text-gray-700 text-sm text-center">
          Roast My Ad — $9 one-time payment. No subscription. No bullshit.
        </p>
      </footer>
    </main>
  )
}
