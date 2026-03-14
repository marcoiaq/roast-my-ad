import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { writeFileSync, mkdirSync, existsSync } from 'fs'
import path from 'path'
import { tmpdir } from 'os'

function getStripe() {
  return new Stripe(process.env.STRIPE_SECRET_KEY!, {
    apiVersion: '2026-02-25.clover' as any,
  })
}

// Use /tmp for serverless compatibility
function getStorePath() {
  const dir = path.join(tmpdir(), 'roastmyad-sessions')
  if (!existsSync(dir)) {
    try { mkdirSync(dir, { recursive: true }) } catch {}
  }
  return dir
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData()
    const adCopy = formData.get('ad_copy') as string

    if (!adCopy?.trim()) {
      return NextResponse.json({ error: 'Ad copy is required' }, { status: 400 })
    }

    // Create checkout session
    const baseUrl = process.env.NEXT_PUBLIC_URL || `https://${req.headers.get('host')}`

    const session = await getStripe().checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: [{
        price_data: {
          currency: 'usd',
          product_data: {
            name: 'Roast My Ad',
            description: 'Brutal, actionable AI roast of your Facebook/Instagram ad copy',
          },
          unit_amount: 900, // $9.00
        },
        quantity: 1,
      }],
      mode: 'payment',
      success_url: `${baseUrl}/result/{CHECKOUT_SESSION_ID}?status=processing`,
      cancel_url: `${baseUrl}/`,
      metadata: {
        ad_copy: adCopy.substring(0, 500), // Stripe metadata limit
      },
    })

    // Store the full ad copy (may exceed Stripe metadata limit)
    try {
      const storeDir = getStorePath()
      const sessionData = {
        id: session.id,
        ad_copy: adCopy,
        created_at: new Date().toISOString(),
        status: 'pending',
        result: null,
      }
      writeFileSync(
        path.join(storeDir, `${session.id}.json`),
        JSON.stringify(sessionData)
      )
    } catch (storErr) {
      console.error('Failed to store session data:', storErr)
      // Continue anyway - metadata has truncated copy
    }

    return NextResponse.json({ url: session.url })
  } catch (err: any) {
    console.error('Checkout error:', err)
    return NextResponse.json(
      { error: err.message || 'Failed to create checkout session' },
      { status: 500 }
    )
  }
}
