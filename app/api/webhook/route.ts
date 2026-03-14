import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { GoogleGenerativeAI } from '@google/generative-ai'
import { readFileSync, writeFileSync, existsSync } from 'fs'
import path from 'path'
import { tmpdir } from 'os'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-02-25.clover' as any,
  })
}

function getGenAI() {
  return new GoogleGenerativeAI(process.env.GEMINI_API_KEY!)
}

function getSessionPath(sessionId: string) {
  return path.join(tmpdir(), 'roastmyad-sessions', `${sessionId}.json`)
}

async function generateRoast(adCopy: string): Promise<any> {
  const genAI = getGenAI()
  const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

  const prompt = `You are a world-class direct response copywriter and Facebook ads expert. You are brutally honest, specific, and actionable. Never be vague. Always return valid JSON.

Roast this Facebook/Instagram ad copy. Be brutal but constructive.

AD COPY: ${adCopy}

Return ONLY valid JSON with this exact structure (no markdown, no code blocks):
{
  "grade": "F to A+",
  "roast": "2-3 sentence brutal honest summary of why this ad fails or succeeds",
  "issues": [
    {"title": "Issue title", "description": "Specific description of the problem"}
  ],
  "fixes": [
    {"title": "Fix title", "rewrite": "Specific rewritten version or actionable fix"}
  ],
  "verdict": "1 sentence final verdict"
}

Provide 3-5 issues and 3-5 fixes. Be specific, not generic. Grade from F (terrible) to A+ (excellent).`

  const result = await model.generateContent(prompt)

  const text = result.response.text()

  // Parse JSON (handle potential markdown wrapping)
  let parsed
  try {
    parsed = JSON.parse(text)
  } catch {
    const jsonMatch = text.match(/\{[\s\S]*\}/)
    if (jsonMatch) {
      parsed = JSON.parse(jsonMatch[0])
    } else {
      throw new Error('Failed to parse Gemini response as JSON')
    }
  }

  return parsed
}

export async function POST(req: NextRequest) {
  const body = await req.text()
  const sig = req.headers.get('stripe-signature')!

  let event: Stripe.Event

  // Verify webhook signature if secret is set
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET
  if (webhookSecret && webhookSecret !== 'whsec_placeholder') {
    try {
      event = getStripe().webhooks.constructEvent(body, sig, webhookSecret)
    } catch (err: any) {
      console.error('Webhook signature verification failed:', err.message)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }
  } else {
    // Dev mode: parse without verification
    event = JSON.parse(body) as Stripe.Event
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    const sessionId = session.id

    try {
      // Get ad copy from stored file or metadata
      let adCopy = session.metadata?.ad_copy || ''

      const sessionPath = getSessionPath(sessionId)
      if (existsSync(sessionPath)) {
        const stored = JSON.parse(readFileSync(sessionPath, 'utf-8'))
        adCopy = stored.ad_copy || adCopy
      }

      if (!adCopy) {
        console.error('No ad copy found for session:', sessionId)
        return NextResponse.json({ received: true })
      }

      // Generate roast
      const roastResult = await generateRoast(adCopy)

      // Store result
      const resultData = {
        id: sessionId,
        ad_copy: adCopy,
        result: roastResult,
        status: 'complete',
        created_at: new Date().toISOString(),
      }

      writeFileSync(sessionPath, JSON.stringify(resultData))
      console.log('Roast generated for session:', sessionId)
    } catch (err) {
      console.error('Failed to generate roast:', err)
    }
  }

  return NextResponse.json({ received: true })
}
