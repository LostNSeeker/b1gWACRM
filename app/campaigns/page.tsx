'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import { Plus, Send, Trash2, Clock, CheckCircle, XCircle } from 'lucide-react'

interface Campaign {
  id: string
  name: string
  message: string
  status: string
  scheduledAt?: string
  completedAt?: string
  totalSent: number
  totalFailed: number
  createdAt: string
  useTemplate?: boolean
  templateName?: string | null
  templateLanguage?: string | null
  templateParams?: string | null
}

interface Contact {
  id: string
  name?: string
  phone: string
}

export default function CampaignsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [campaigns, setCampaigns] = useState<Campaign[]>([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [contacts, setContacts] = useState<Contact[]>([])

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchCampaigns()
      fetchContacts()
    }
  }, [session])

  const fetchCampaigns = async () => {
    try {
      const res = await fetch('/api/campaigns')
      const data = await res.json()
      setCampaigns(data)
    } catch (error) {
      console.error('Error fetching campaigns:', error)
    }
  }

  const fetchContacts = async () => {
    try {
      const res = await fetch('/api/contacts')
      const data = await res.json()
      setContacts(data)
    } catch (error) {
      console.error('Error fetching contacts:', error)
    }
  }

  const handleCreateCampaign = async (formData: any) => {
    try {
      console.log('Creating campaign with:', formData)
      const res = await fetch('/api/campaigns', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })
      
      const data = await res.json()
      
      if (!res.ok) {
        console.error('Campaign creation failed:', data)
        alert(`Failed to create campaign: ${data.error || data.details || 'Unknown error'}`)
        return
      }

      if (res.ok) {
        await fetchCampaigns()
        setShowCreateModal(false)
      }
    } catch (error) {
      console.error('Error creating campaign:', error)
    }
  }

  const getStatusBadge = (status: string) => {
    const badges: any = {
      draft: { color: 'bg-gray-100 text-gray-700', icon: <Clock className="h-4 w-4" /> },
      scheduled: { color: 'bg-blue-100 text-blue-700', icon: <Clock className="h-4 w-4" /> },
      sending: { color: 'bg-yellow-100 text-yellow-700', icon: <Send className="h-4 w-4" /> },
      completed: { color: 'bg-green-100 text-green-700', icon: <CheckCircle className="h-4 w-4" /> },
      failed: { color: 'bg-red-100 text-red-700', icon: <XCircle className="h-4 w-4" /> },
    }

    const badge = badges[status] || badges.draft

    return (
      <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-1 ${badge.color}`}>
        {badge.icon}
        <span>{status.toUpperCase()}</span>
      </span>
    )
  }

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Campaigns</h1>
            <p className="text-gray-600 mt-2">Create and manage bulk message campaigns</p>
          </div>
          <button
            onClick={() => setShowCreateModal(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Create Campaign</span>
          </button>
        </div>

        {/* Campaigns List */}
        <div className="space-y-4">
          {campaigns.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-gray-500">No campaigns yet. Create your first campaign to get started!</p>
            </div>
          ) : (
            campaigns.map((campaign) => (
              <div key={campaign.id} className="card">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-2">
                      <h3 className="text-xl font-semibold">{campaign.name}</h3>
                      {getStatusBadge(campaign.status)}
                      {campaign.useTemplate && (
                        <span className="px-2 py-1 bg-green-100 text-green-700 text-xs font-medium rounded">
                          📋 Template: {campaign.templateName}
                        </span>
                      )}
                    </div>
                    {campaign.useTemplate ? (
                      <div className="mb-4">
                        <p className="text-gray-600 mb-2">
                          <strong>Template:</strong> {campaign.templateName} ({campaign.templateLanguage})
                        </p>
                        {campaign.message && (
                          <p className="text-gray-500 text-sm italic">{campaign.message}</p>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-600 mb-4 whitespace-pre-wrap">{campaign.message}</p>
                    )}
                    <div className="flex items-center space-x-6 text-sm text-gray-500">
                      <span>Sent: {campaign.totalSent}</span>
                      <span>Failed: {campaign.totalFailed}</span>
                      <span>Created: {new Date(campaign.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                  <div className="flex space-x-2">
                    {campaign.status === 'draft' && (
                      <SendCampaignButton campaignId={campaign.id} contacts={contacts} onComplete={fetchCampaigns} />
                    )}
                    <button
                      className="p-2 text-red-600 hover:bg-red-50 rounded transition"
                      title="Delete"
                    >
                      <Trash2 className="h-5 w-5" />
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Create Campaign Modal */}
      {showCreateModal && (
        <CreateCampaignModal
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateCampaign}
        />
      )}
    </div>
  )
}

function CreateCampaignModal({ onClose, onSubmit }: any) {
  const [formData, setFormData] = useState({
    name: '',
    message: '',
    useTemplate: false,
    templateName: '',
    templateLanguage: 'en_US',
    templateParams: '', // Comma-separated parameter names for personalization
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      contactIds: [],
    })
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4">
        <h2 className="text-2xl font-bold mb-6">Create Campaign</h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Campaign Name *
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              className="input"
              placeholder="e.g., Summer Promotion"
            />
          </div>

          {/* Template Option */}
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="useTemplate"
              checked={formData.useTemplate}
              onChange={(e) => setFormData({ ...formData, useTemplate: e.target.checked })}
              className="h-4 w-4"
            />
            <label htmlFor="useTemplate" className="text-sm font-medium text-gray-700">
              Use WhatsApp Template (Required for new contacts)
            </label>
          </div>

          {formData.useTemplate ? (
            <>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Template Name *
                </label>
                <input
                  type="text"
                  required
                  value={formData.templateName}
                  onChange={(e) => setFormData({ ...formData, templateName: e.target.value })}
                  className="input"
                  placeholder="welcome_message (must match template name in Meta)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Template name as it appears in Meta Business Manager (e.g., welcome_message)
                </p>
                <p className="text-xs text-yellow-600 mt-1">
                  ⚠️ Must match exactly (case-sensitive). Check Meta Business Manager → WhatsApp → Message Templates
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Template Language
                </label>
                <select
                  value={formData.templateLanguage}
                  onChange={(e) => setFormData({ ...formData, templateLanguage: e.target.value })}
                  className="input"
                >
                  <option value="en_US">English (US)</option>
                  <option value="en">English</option>
                  <option value="en_GB">English (UK)</option>
                  <option value="hi">Hindi</option>
                  <option value="es">Spanish</option>
                  <option value="es_ES">Spanish (Spain)</option>
                  <option value="fr">French</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Select the exact language variant that matches your template in Meta. If template shows English (US), use en_US.
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Message (for preview/notes)
                </label>
                <textarea
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="input"
                  rows={3}
                  placeholder="Preview of template message (optional, for your reference)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  This is just for your reference. The actual template from Meta will be sent.
                </p>
              </div>
            </>
          ) : (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Message * (Free-form - only works if contact messaged you in last 24 hours)
              </label>
              <textarea
                required
                value={formData.message}
                onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                className="input"
                rows={5}
                placeholder="Type your message here..."
              />
              <p className="text-sm text-gray-500 mt-1">
                {formData.message.length} characters
              </p>
              <p className="text-xs text-yellow-600 mt-1">
                ⚠️ Free-form messages only work if contact messaged you in last 24 hours. For new contacts, use templates.
              </p>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 btn-primary"
            >
              Create Campaign
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

function SendCampaignButton({ campaignId, contacts, onComplete }: any) {
  const [showModal, setShowModal] = useState(false)
  const [selectedContacts, setSelectedContacts] = useState<string[]>([])
  const [isSending, setIsSending] = useState(false)

  const handleSend = async () => {
    if (selectedContacts.length === 0) {
      alert('Please select at least one contact')
      return
    }

    setIsSending(true)
    try {
      const res = await fetch(`/api/campaigns/${campaignId}/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contactIds: selectedContacts }),
      })

      const data = await res.json()
      
      if (res.ok && data.success) {
        let message = `Campaign sent!\n\n✅ ${data.totalSent} messages sent\n`
        
        if (data.totalFailed > 0) {
          message += `❌ ${data.totalFailed} messages failed\n\n`
          
          if (data.errors && data.errors.length > 0) {
            message += 'Error details:\n'
            data.errors.forEach((err: any, index: number) => {
              message += `\n${index + 1}. ${err.phone}: ${err.error}`
              if (err.error.includes('24 hour') || err.error.includes('messaging window')) {
                message += '\n   ⚠️ Use message templates for contacts outside 24-hour window'
              }
              if (err.error.includes('parameter mismatch') || err.error.includes('Number of parameters')) {
                message += '\n   ⚠️ Template parameter count mismatch - check template variables in Meta'
              }
            })
          }
        }
        
        alert(message)
        setShowModal(false)
        onComplete()
      } else {
        alert(`Failed to send campaign: ${data.error || 'Unknown error'}`)
      }
    } catch (error) {
      console.error('Error sending campaign:', error)
      alert('Failed to send campaign. Please check your server logs for details.')
    } finally {
      setIsSending(false)
    }
  }

  return (
    <>
      <button
        onClick={() => setShowModal(true)}
        className="btn-primary flex items-center space-x-2"
      >
        <Send className="h-4 w-4" />
        <span>Send</span>
      </button>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-8 max-w-2xl w-full mx-4 max-h-[80vh] overflow-y-auto">
            <h2 className="text-2xl font-bold mb-6">Select Contacts</h2>
            
            <div className="space-y-2 mb-6">
              <button
                onClick={() => setSelectedContacts(contacts.map((c: any) => c.id))}
                className="btn-secondary mr-2"
              >
                Select All
              </button>
              <button
                onClick={() => setSelectedContacts([])}
                className="btn-secondary"
              >
                Deselect All
              </button>
            </div>

            <div className="space-y-2 mb-6 max-h-96 overflow-y-auto">
              {contacts.map((contact: any) => (
                <label key={contact.id} className="flex items-center space-x-3 p-3 hover:bg-gray-50 rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedContacts.includes(contact.id)}
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedContacts([...selectedContacts, contact.id])
                      } else {
                        setSelectedContacts(selectedContacts.filter(id => id !== contact.id))
                      }
                    }}
                    className="h-4 w-4"
                  />
                  <div>
                    <p className="font-medium">{contact.name || 'No Name'}</p>
                    <p className="text-sm text-gray-500">{contact.phone}</p>
                  </div>
                </label>
              ))}
            </div>

            <p className="text-sm text-gray-600 mb-4">
              Selected: {selectedContacts.length} / {contacts.length} contacts
            </p>

            <div className="flex space-x-3">
              <button
                onClick={() => setShowModal(false)}
                className="flex-1 btn-secondary"
                disabled={isSending}
              >
                Cancel
              </button>
              <button
                onClick={handleSend}
                className="flex-1 btn-primary"
                disabled={isSending || selectedContacts.length === 0}
              >
                {isSending ? 'Sending...' : `Send to ${selectedContacts.length} contacts`}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

