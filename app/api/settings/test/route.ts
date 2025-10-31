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

    const body = await request.json()
    const { apiToken, phoneNumberId } = body

    // Check if credentials are configured in environment
    const isConfigured = whatsappAPI.isConfigured()
    
    if (!isConfigured) {
      return NextResponse.json({
        valid: false,
        error: 'Credentials not configured in .env file. Please add WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID to your .env file and restart the server.'
      })
    }

    // Test the connection with current env credentials
    const testResult = await whatsappAPI.getStatus()
    
    return NextResponse.json({
      valid: testResult.isConnected,
      ...testResult
    })
  } catch (error) {
    console.error('Error testing credentials:', error)
    return NextResponse.json(
      { 
        valid: false,
        error: 'Failed to test credentials. Make sure your server is restarted after updating .env file.'
      },
      { status: 500 }
    )
  }
}

