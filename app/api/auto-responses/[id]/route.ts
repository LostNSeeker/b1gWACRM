import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const body = await request.json()
    
    const autoResponse = await prisma.autoResponse.updateMany({
      where: {
        id: params.id,
        userId: session.user.id,
      },
      data: body,
    })

    if (autoResponse.count === 0) {
      return NextResponse.json(
        { error: 'Auto-response not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error updating auto-response:', error)
    return NextResponse.json(
      { error: 'Failed to update auto-response' },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await getServerSession(authOptions)
    
    if (!session) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      )
    }

    const autoResponse = await prisma.autoResponse.deleteMany({
      where: {
        id: params.id,
        userId: session.user.id,
      },
    })

    if (autoResponse.count === 0) {
      return NextResponse.json(
        { error: 'Auto-response not found' },
        { status: 404 }
      )
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting auto-response:', error)
    return NextResponse.json(
      { error: 'Failed to delete auto-response' },
      { status: 500 }
    )
  }
}

