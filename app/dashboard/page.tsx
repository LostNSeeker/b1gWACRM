'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import { MessageCircle, Users, Send, Bot, QrCode, CheckCircle, XCircle } from 'lucide-react'

interface Stats {
  totalContacts: number
  totalMessages: number
  totalCampaigns: number
  activeAutoResponses: number
}

interface WhatsAppStatus {
  isConnected: boolean
  qrCode: string | null
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [stats, setStats] = useState<Stats>({
    totalContacts: 0,
    totalMessages: 0,
    totalCampaigns: 0,
    activeAutoResponses: 0
  })
  const [whatsappStatus, setWhatsappStatus] = useState<WhatsAppStatus>({
    isConnected: false,
    qrCode: null
  })
  const [isConnecting, setIsConnecting] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchDashboardData()
      fetchWhatsAppStatus()
      
      // Poll WhatsApp status every 5 seconds
      const interval = setInterval(fetchWhatsAppStatus, 5000)
      return () => clearInterval(interval)
    }
  }, [session])

  const fetchDashboardData = async () => {
    try {
      const [contactsRes, messagesRes, campaignsRes, autoResponsesRes] = await Promise.all([
        fetch('/api/contacts'),
        fetch('/api/messages'),
        fetch('/api/campaigns'),
        fetch('/api/auto-responses'),
      ])

      const contacts = await contactsRes.json()
      const campaigns = await campaignsRes.json()
      const autoResponses = await autoResponsesRes.json()

      setStats({
        totalContacts: contacts.length || 0,
        totalMessages: 0,
        totalCampaigns: campaigns.length || 0,
        activeAutoResponses: autoResponses.filter((r: any) => r.isActive).length || 0,
      })
    } catch (error) {
      console.error('Error fetching dashboard data:', error)
    }
  }

  const fetchWhatsAppStatus = async () => {
    try {
      const res = await fetch('/api/whatsapp/status')
      const data = await res.json()
      setWhatsappStatus(data)
    } catch (error) {
      console.error('Error fetching WhatsApp status:', error)
    }
  }

  const handleConnectWhatsApp = async () => {
    setIsConnecting(true)
    try {
      await fetch('/api/whatsapp/connect', { method: 'POST' })
      // Status will be updated by polling
    } catch (error) {
      console.error('Error connecting WhatsApp:', error)
    } finally {
      setIsConnecting(false)
    }
  }

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
          <p className="text-gray-600 mt-2">Welcome back, {session?.user?.name || session?.user?.email}!</p>
        </div>

        {/* WhatsApp Connection Status */}
        <div className="card mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-semibold mb-2 flex items-center">
                <MessageCircle className="h-6 w-6 text-whatsapp mr-2" />
                WhatsApp Connection
              </h2>
              <div className="flex items-center space-x-2">
                {whatsappStatus.isConnected ? (
                  <>
                    <CheckCircle className="h-5 w-5 text-green-500" />
                    <span className="text-green-600 font-medium">Connected</span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 text-red-500" />
                    <span className="text-red-600 font-medium">Disconnected</span>
                  </>
                )}
              </div>
            </div>

            {!whatsappStatus.isConnected && (
              <button
                onClick={handleConnectWhatsApp}
                disabled={isConnecting}
                className="btn-primary disabled:opacity-50"
              >
                {isConnecting ? 'Connecting...' : 'Connect WhatsApp'}
              </button>
            )}
          </div>

          {whatsappStatus.qrCode && !whatsappStatus.isConnected && (
            <div className="mt-6 p-4 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-600 mb-4">
                Scan this QR code with WhatsApp on your phone:
              </p>
              <div className="flex justify-center">
                <img src={whatsappStatus.qrCode} alt="WhatsApp QR Code" className="w-64 h-64" />
              </div>
            </div>
          )}
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <StatCard
            icon={<Users className="h-8 w-8 text-blue-500" />}
            title="Total Contacts"
            value={stats.totalContacts}
            bgColor="bg-blue-50"
          />
          <StatCard
            icon={<Send className="h-8 w-8 text-green-500" />}
            title="Campaigns"
            value={stats.totalCampaigns}
            bgColor="bg-green-50"
          />
          <StatCard
            icon={<MessageCircle className="h-8 w-8 text-purple-500" />}
            title="Messages Sent"
            value={stats.totalMessages}
            bgColor="bg-purple-50"
          />
          <StatCard
            icon={<Bot className="h-8 w-8 text-orange-500" />}
            title="Active Auto-Responses"
            value={stats.activeAutoResponses}
            bgColor="bg-orange-50"
          />
        </div>

        {/* Quick Actions */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-4">Quick Actions</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <QuickActionButton
              href="/contacts"
              icon={<Users className="h-6 w-6" />}
              title="Manage Contacts"
            />
            <QuickActionButton
              href="/campaigns"
              icon={<Send className="h-6 w-6" />}
              title="Create Campaign"
            />
            <QuickActionButton
              href="/auto-responder"
              icon={<Bot className="h-6 w-6" />}
              title="Auto-Responder"
            />
            <QuickActionButton
              href="/contacts?action=add"
              icon={<Users className="h-6 w-6" />}
              title="Add Contact"
            />
          </div>
        </div>
      </main>
    </div>
  )
}

function StatCard({ icon, title, value, bgColor }: any) {
  return (
    <div className={`${bgColor} rounded-lg p-6`}>
      <div className="flex items-center justify-between mb-2">
        {icon}
      </div>
      <p className="text-gray-600 text-sm">{title}</p>
      <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
    </div>
  )
}

function QuickActionButton({ href, icon, title }: any) {
  return (
    <a
      href={href}
      className="flex items-center space-x-3 p-4 bg-gray-50 hover:bg-gray-100 rounded-lg transition border border-gray-200"
    >
      <div className="text-whatsapp">{icon}</div>
      <span className="font-medium text-gray-700">{title}</span>
    </a>
  )
}

