import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('🌱 Seeding database...')

  // Hash passwords
  const userPassword = await bcrypt.hash('user123', 10)
  const adminPassword = await bcrypt.hash('admin123', 10)

  // Create User account
  const user = await prisma.user.upsert({
    where: { email: 'user@example.com' },
    update: {},
    create: {
      email: 'user@example.com',
      password: userPassword,
      name: 'Regular User',
    },
  })

  console.log('✅ Created user account:', user.email)

  // Create Admin account
  const admin = await prisma.user.upsert({
    where: { email: 'admin@example.com' },
    update: {},
    create: {
      email: 'admin@example.com',
      password: adminPassword,
      name: 'Admin User',
    },
  })

  console.log('✅ Created admin account:', admin.email)

  // Create some sample contacts for demonstration
  const sampleContacts = [
    {
      phone: '+1234567890',
      name: 'John Doe',
      email: 'john@example.com',
      tags: JSON.stringify(['customer', 'vip']), // Store as JSON string for SQLite
      notes: 'Important customer',
      userId: user.id,
    },
    {
      phone: '+9876543210',
      name: 'Jane Smith',
      email: 'jane@example.com',
      tags: JSON.stringify(['lead']), // Store as JSON string for SQLite
      notes: 'Potential customer',
      userId: user.id,
    },
  ]

  for (const contact of sampleContacts) {
    const created = await prisma.contact.upsert({
      where: {
        userId_phone: {
          userId: contact.userId,
          phone: contact.phone,
        },
      },
      update: {},
      create: contact,
    })
    console.log('✅ Created sample contact:', created.name)
  }

  // Create sample auto-responses
  const sampleAutoResponses = [
    {
      trigger: 'hello',
      response: 'Hello! Thanks for contacting us. How can we help you today?',
      matchType: 'contains',
      priority: 1,
      isActive: true,
      userId: user.id,
    },
    {
      trigger: 'pricing',
      response: 'For pricing information, please visit our website or call us at +1-234-567-8900.',
      matchType: 'contains',
      priority: 2,
      isActive: true,
      userId: user.id,
    },
    {
      trigger: 'support',
      response: 'Our support team is available 24/7. Please describe your issue and we\'ll get back to you shortly.',
      matchType: 'contains',
      priority: 2,
      isActive: true,
      userId: user.id,
    },
  ]

  for (const autoResponse of sampleAutoResponses) {
    const created = await prisma.autoResponse.create({
      data: autoResponse,
    })
    console.log('✅ Created auto-response for trigger:', created.trigger)
  }

  console.log('\n✨ Seeding completed!')
  console.log('\n📝 Default Credentials:')
  console.log('┌─────────────────────────────────────┐')
  console.log('│ User Account:                       │')
  console.log('│ Email: user@example.com             │')
  console.log('│ Password: user123                   │')
  console.log('├─────────────────────────────────────┤')
  console.log('│ Admin Account:                      │')
  console.log('│ Email: admin@example.com            │')
  console.log('│ Password: admin123                  │')
  console.log('└─────────────────────────────────────┘')
}

main()
  .catch((e) => {
    console.error('Error seeding database:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

