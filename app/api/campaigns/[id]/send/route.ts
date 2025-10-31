import { NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { whatsappAPI } from '@/lib/whatsapp-business-api'

export async function POST(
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
    const { contactIds } = body

    // Get campaign
    const campaign = await prisma.campaign.findFirst({
      where: {
        id: params.id,
        userId: session.user.id,
      }
    })

    if (!campaign) {
      return NextResponse.json(
        { error: 'Campaign not found' },
        { status: 404 }
      )
    }

    // Update campaign status
    await prisma.campaign.update({
      where: { id: params.id },
      data: { status: 'sending' }
    })

    // Get contacts
    const contacts = await prisma.contact.findMany({
      where: {
        id: { in: contactIds },
        userId: session.user.id,
      }
    })

    // Prepare contacts for bulk sending
    const contactList = contacts.map(c => ({
      phone: c.phone,
      name: c.name || undefined,
      id: c.id
    }))

    // Send messages based on campaign type (template or free-form)
    let results
    if (campaign.useTemplate && campaign.templateName) {
      // Send using template
      console.log(`[Campaign] Sending template "${campaign.templateName}" to ${contactList.length} contacts`)
      
      // Check if template needs parameters
      // For now, we'll send no parameters (template has 0 params based on error)
      // If template has variables like {{1}}, {{2}}, etc., add them here
      // Normalize language code: ensure underscore format (en_US) not hyphen (en-us)
      const normalizedLanguage = campaign.templateLanguage 
        ? campaign.templateLanguage.replace(/-/g, '_')
        : 'en_US'
      
      results = await whatsappAPI.sendBulkTemplateMessages({
        contacts: contactList,
        templateName: campaign.templateName,
        templateLanguage: normalizedLanguage,
        templateParams: undefined, // No parameters - template has no variables
        // If your template has variables like {{1}}, {{2}}, uncomment and customize:
        // templateParams: (contact) => {
        //   const params = []
        //   if (contact.name) params.push(contact.name) // for {{1}}
        //   if (campaign.message) params.push(campaign.message) // for {{2}}
        //   return params
        // },
        onProgress: async (sent, total) => {
          console.log(`Campaign progress: ${sent}/${total}`)
        }
      })
    } else {
      // Send free-form messages
      console.log(`[Campaign] Sending free-form messages to ${contactList.length} contacts`)
      
      results = await whatsappAPI.sendBulkMessages({
        contacts: contactList,
        message: campaign.message,
        onProgress: async (sent, total) => {
          console.log(`Campaign progress: ${sent}/${total}`)
        }
      })
    }

    // Save successful messages to database
    const successfulContacts = contacts.filter((_, index) => 
      !results.errors.find(e => e.phone === contacts[index].phone)
    )

    for (const contact of successfulContacts) {
      await prisma.message.create({
        data: {
          content: campaign.message,
          direction: 'outbound',
          status: 'sent',
          userId: session.user.id,
          contactId: contact.id,
          campaignId: campaign.id,
        }
      })
    }

    // Update campaign with results
    await prisma.campaign.update({
      where: { id: params.id },
      data: {
        status: 'completed',
        completedAt: new Date(),
        totalSent: results.sent,
        totalFailed: results.failed,
      }
    })

    return NextResponse.json({
      success: true,
      totalSent: results.sent,
      totalFailed: results.failed,
      errors: results.errors.length > 0 ? results.errors.slice(0, 10) : undefined, // Return first 10 errors
    })
  } catch (error) {
    console.error('Error sending campaign:', error)
    
    // Update campaign status to failed
    await prisma.campaign.update({
      where: { id: params.id },
      data: { status: 'failed' }
    })

    return NextResponse.json(
      { error: 'Failed to send campaign' },
      { status: 500 }
    )
  }
}

