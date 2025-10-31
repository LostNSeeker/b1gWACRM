import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const campaignSchema = z.object({
  name: z.string(),
  message: z.string(),
  contactIds: z.array(z.string()),
  scheduledAt: z.string().optional(),
  useTemplate: z.boolean().optional().default(false),
  templateName: z.string().optional(),
  templateLanguage: z.string().optional().default('en_US'),
  templateParams: z.string().optional(),
})

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const campaigns = await prisma.campaign.findMany({
      where: { userId: session.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        _count: {
          select: { messages: true }
        }
      }
    })

    return NextResponse.json(campaigns)
  } catch (error) {
    console.error('Error fetching campaigns:', error)
    return NextResponse.json(
      { error: 'Failed to fetch campaigns' },
      { status: 500 }
    )
  }
}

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
    console.log('Campaign creation request:', JSON.stringify(body, null, 2))
    
    const { name, message, contactIds, scheduledAt, useTemplate, templateName, templateLanguage, templateParams } = campaignSchema.parse(body)

    // Build campaign data object
    const campaignData: any = {
      name,
      message,
      status: scheduledAt ? 'scheduled' : 'draft',
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      useTemplate: useTemplate || false,
      userId: session.user.id,
    }
    
    // Only add template fields if useTemplate is true
    if (useTemplate) {
      campaignData.templateName = templateName || null
      // Normalize language code: convert en-us to en_US format (WhatsApp requires underscore, not hyphen)
      const normalizedLanguage = templateLanguage 
        ? templateLanguage.replace(/-/g, '_') // Replace hyphens with underscores
        : 'en_US'
      campaignData.templateLanguage = normalizedLanguage
      campaignData.templateParams = templateParams || null
    } else {
      campaignData.templateName = null
      campaignData.templateLanguage = null
      campaignData.templateParams = null
    }

    console.log('Creating campaign with data:', JSON.stringify(campaignData, null, 2))

    const campaign = await prisma.campaign.create({
      data: campaignData
    })

    return NextResponse.json(campaign, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      console.error('Validation error:', error.errors)
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating campaign:', error)
    const errorMessage = error instanceof Error ? error.message : 'Unknown error'
    const errorStack = error instanceof Error ? error.stack : undefined
    
    return NextResponse.json(
      { 
        error: 'Failed to create campaign',
        details: errorMessage,
        ...(process.env.NODE_ENV === 'development' && { stack: errorStack })
      },
      { status: 500 }
    )
  }
}

