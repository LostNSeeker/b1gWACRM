import { Client, LocalAuth } from 'whatsapp-web.js'
import QRCode from 'qrcode'
import { prisma } from './prisma'

let whatsappClient: Client | null = null
let currentQR: string | null = null

export function getWhatsAppClient() {
  if (!whatsappClient) {
    whatsappClient = new Client({
      authStrategy: new LocalAuth({
        dataPath: process.env.WHATSAPP_SESSION_PATH || './.wwebjs_auth'
      }),
      puppeteer: {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-accelerated-2d-canvas',
          '--no-first-run',
          '--no-zygote',
          '--disable-gpu'
        ]
      }
    })

    whatsappClient.on('qr', async (qr) => {
      console.log('QR Code received')
      currentQR = await QRCode.toDataURL(qr)
      
      // Update session in database
      await prisma.whatsAppSession.upsert({
        where: { id: 'default' },
        update: { qrCode: currentQR, isConnected: false },
        create: { id: 'default', qrCode: currentQR, isConnected: false }
      })
    })

    whatsappClient.on('ready', async () => {
      console.log('WhatsApp client is ready!')
      currentQR = null
      
      // Update session in database
      await prisma.whatsAppSession.upsert({
        where: { id: 'default' },
        update: { isConnected: true, qrCode: null, lastSync: new Date() },
        create: { id: 'default', isConnected: true }
      })
    })

    whatsappClient.on('authenticated', () => {
      console.log('WhatsApp client authenticated')
    })

    whatsappClient.on('auth_failure', (msg) => {
      console.error('WhatsApp authentication failure:', msg)
    })

    whatsappClient.on('disconnected', async (reason) => {
      console.log('WhatsApp client disconnected:', reason)
      
      await prisma.whatsAppSession.upsert({
        where: { id: 'default' },
        update: { isConnected: false },
        create: { id: 'default', isConnected: false }
      })
    })

    // Message handler for auto-responder
    whatsappClient.on('message', async (msg) => {
      if (msg.from !== 'status@broadcast') {
        // Handle incoming messages for auto-responder
        await handleIncomingMessage(msg)
      }
    })
  }

  return whatsappClient
}

async function handleIncomingMessage(msg: any) {
  try {
    const messageText = msg.body.toLowerCase().trim()
    
    // Get all active auto-responses
    const autoResponses = await prisma.autoResponse.findMany({
      where: { isActive: true },
      orderBy: { priority: 'desc' }
    })

    // Find matching auto-response
    for (const autoResponse of autoResponses) {
      const trigger = autoResponse.trigger.toLowerCase()
      let matches = false

      switch (autoResponse.matchType) {
        case 'exact':
          matches = messageText === trigger
          break
        case 'contains':
          matches = messageText.includes(trigger)
          break
        case 'starts_with':
          matches = messageText.startsWith(trigger)
          break
        case 'ends_with':
          matches = messageText.endsWith(trigger)
          break
      }

      if (matches) {
        await msg.reply(autoResponse.response)
        console.log(`Auto-response sent for trigger: ${trigger}`)
        break
      }
    }
  } catch (error) {
    console.error('Error handling incoming message:', error)
  }
}

export async function initializeWhatsApp() {
  const client = getWhatsAppClient()
  
  if (!client.info) {
    await client.initialize()
  }
  
  return client
}

export async function sendMessage(phoneNumber: string, message: string) {
  const client = getWhatsAppClient()
  
  if (!client.info) {
    throw new Error('WhatsApp client is not connected')
  }

  const chatId = phoneNumber.includes('@c.us') 
    ? phoneNumber 
    : `${phoneNumber.replace(/\D/g, '')}@c.us`

  await client.sendMessage(chatId, message)
}

export function getCurrentQR() {
  return currentQR
}

export async function getConnectionStatus() {
  const session = await prisma.whatsAppSession.findUnique({
    where: { id: 'default' }
  })
  
  return {
    isConnected: session?.isConnected ?? false,
    qrCode: session?.qrCode,
    lastSync: session?.lastSync
  }
}

