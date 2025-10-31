import { NextResponse } from 'next/server'
import { whatsappAPI } from '@/lib/whatsapp-business-api'

// Webhook verification (GET request from Meta)
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  
  const mode = searchParams.get('hub.mode')
  const token = searchParams.get('hub.verify_token')
  const challenge = searchParams.get('hub.challenge')

  const VERIFY_TOKEN = process.env.WHATSAPP_VERIFY_TOKEN || 'your-verify-token'

  if (mode === 'subscribe' && token === VERIFY_TOKEN) {
    console.log('Webhook verified!')
    return new NextResponse(challenge, { status: 200 })
  }

  return NextResponse.json(
    { error: 'Forbidden' },
    { status: 403 }
  )
}

// Webhook for incoming messages (POST request from Meta)
export async function POST(request: Request) {
  try {
    const body = await request.json()
    
    // Log webhook for debugging
    console.log('[Webhook] Received:', JSON.stringify(body, null, 2))

    // Check for message status updates (delivery, read, etc.)
    const entry = body.entry?.[0]
    const changes = entry?.changes?.[0]
    const value = changes?.value
    
    // Handle status updates (message delivery status)
    if (value?.statuses && value.statuses.length > 0) {
      const status = value.statuses[0]
      console.log(`[Webhook] Message Status Update:`, {
        messageId: status.id,
        status: status.status,
        timestamp: status.timestamp,
        recipient: status.recipient_id,
        errors: status.errors
      })
      
      // Log errors if any
      if (status.errors && status.errors.length > 0) {
        console.error(`[Webhook] Message Delivery Error:`, status.errors)
        status.errors.forEach((err: any) => {
          console.error(`  - Code: ${err.code}, Message: ${err.message}, Subcode: ${err.error_subcode}`)
        })
      }
    }

    // Process the webhook for incoming messages
    const result = await whatsappAPI.handleWebhook(body)

    return NextResponse.json({ success: true, ...result })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json(
      { error: 'Webhook processing failed' },
      { status: 500 }
    )
  }
}

