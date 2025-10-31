import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { whatsappAPI } from '@/lib/whatsapp-business-api'

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Just verify the configuration
    const status = await whatsappAPI.getStatus()

    if (!status.isConnected) {
      return NextResponse.json(
        { error: status.error || 'Failed to connect to WhatsApp Business API' },
        { status: 400 }
      )
    }

    return NextResponse.json({ 
      success: true,
      ...status
    })
  } catch (error) {
    console.error('WhatsApp connection error:', error)
    return NextResponse.json(
      { error: 'Failed to verify WhatsApp Business API connection' },
      { status: 500 }
    )
  }
}
