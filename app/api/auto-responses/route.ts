import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const autoResponseSchema = z.object({
  trigger: z.string(),
  response: z.string(),
  isActive: z.boolean().optional(),
  matchType: z.enum(['exact', 'contains', 'starts_with', 'ends_with']).optional(),
  priority: z.number().optional(),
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

    const autoResponses = await prisma.autoResponse.findMany({
      where: { userId: session.user.id },
      orderBy: { priority: 'desc' },
    })

    return NextResponse.json(autoResponses)
  } catch (error) {
    console.error('Error fetching auto-responses:', error)
    return NextResponse.json(
      { error: 'Failed to fetch auto-responses' },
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
    const data = autoResponseSchema.parse(body)

    const autoResponse = await prisma.autoResponse.create({
      data: {
        ...data,
        userId: session.user.id,
      }
    })

    return NextResponse.json(autoResponse, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Error creating auto-response:', error)
    return NextResponse.json(
      { error: 'Failed to create auto-response' },
      { status: 500 }
    )
  }
}

