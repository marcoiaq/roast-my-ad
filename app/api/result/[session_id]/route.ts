import { NextRequest, NextResponse } from 'next/server'
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs'
import path from 'path'
import { tmpdir } from 'os'
import Stripe from 'stripe'
import { GoogleGenerativeAI } from '@google/generative-ai'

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
  const model = getGenAI().getGenerativeModel({ model: 'gemini-1.5-flash' })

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

export async function GET(
  req: NextRequest,
  { params }: { params: { session_id: string } }
) {
  const { session_id } = params

  try {
    const sessionPath = getSessionPath(session_id)
    if (existsSync(sessionPath)) {
      const data = JSON.parse(readFileSync(sessionPath, 'utf-8'))
      if (data.status === 'complete' && data.result) {
        return NextResponse.json(data)
      }
    }

    const session = await getStripe().checkout.sessions.retrieve(session_id)

    if (session.payment_status !== 'paid') {
      return NextResponse.json({ status: 'pending', message: 'Payment not yet confirmed' })
    }

    const adCopy = session.metadata?.ad_copy || ''
    if (!adCopy) {
      return NextResponse.json({ status: 'error', message: 'Ad copy not found' }, { status: 404 })
    }

    const result = await generateRoast(adCopy)

    const resultData = {
      id: session_id,
      ad_copy: adCopy,
      result,
      status: 'complete',
      created_at: new Date().toISOString(),
    }

    try {
      mkdirSync(path.dirname(sessionPath), { recursive: true })
      writeFileSync(sessionPath, JSON.stringify(resultData))
    } catch {}

    return NextResponse.json(resultData)
  } catch (err: any) {
    console.error('Result fetch error:', err)
    return NextResponse.json(
      { status: 'error', message: err.message || 'Failed to fetch result' },
      { status: 500 }
    )
  }
}
