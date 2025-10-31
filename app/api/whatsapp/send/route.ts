import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { whatsappAPI } from '@/lib/whatsapp-business-api'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const sendMessageSchema = z.object({
  phoneNumber: z.string(),
  message: z.string(),
  contactId: z.string().optional(),
})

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
    const { phoneNumber, message, contactId } = sendMessageSchema.parse(body)

    // Send message via WhatsApp Business API
    const result = await whatsappAPI.sendMessage({
      to: phoneNumber,
      message
    })

    if (!result.success) {
      return NextResponse.json(
        { error: result.error },
        { status: 400 }
      )
    }

    // Save message to database
    if (contactId) {
      await prisma.message.create({
        data: {
          content: message,
          direction: 'outbound',
          status: 'sent',
          userId: session.user.id,
          contactId,
        }
      })
    }

    return NextResponse.json({ 
      success: true,
      messageId: result.messageId
    })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    )
  }
}
