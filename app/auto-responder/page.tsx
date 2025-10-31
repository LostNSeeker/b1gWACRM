'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import { Plus, Trash2, Edit, ToggleLeft, ToggleRight, Save } from 'lucide-react'

interface AutoResponse {
  id: string
  trigger: string
  response: string
  isActive: boolean
  matchType: string
  priority: number
  createdAt: string
}

export default function AutoResponderPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [autoResponses, setAutoResponses] = useState<AutoResponse[]>([])
  const [showAddModal, setShowAddModal] = useState(false)
  const [editingResponse, setEditingResponse] = useState<AutoResponse | null>(null)

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  useEffect(() => {
    if (session) {
      fetchAutoResponses()
    }
  }, [session])

  const fetchAutoResponses = async () => {
    try {
      const res = await fetch('/api/auto-responses')
      const data = await res.json()
      setAutoResponses(data)
    } catch (error) {
      console.error('Error fetching auto-responses:', error)
    }
  }

  const handleAddAutoResponse = async (formData: any) => {
    try {
      const res = await fetch('/api/auto-responses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      })

      if (res.ok) {
        await fetchAutoResponses()
        setShowAddModal(false)
      }
    } catch (error) {
      console.error('Error adding auto-response:', error)
    }
  }

  const handleUpdateAutoResponse = async (id: string, updates: any) => {
    try {
      const res = await fetch(`/api/auto-responses/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      })

      if (res.ok) {
        await fetchAutoResponses()
        setEditingResponse(null)
      }
    } catch (error) {
      console.error('Error updating auto-response:', error)
    }
  }

  const handleDeleteAutoResponse = async (id: string) => {
    if (!confirm('Are you sure you want to delete this auto-response?')) return

    try {
      const res = await fetch(`/api/auto-responses/${id}`, {
        method: 'DELETE',
      })

      if (res.ok) {
        await fetchAutoResponses()
      }
    } catch (error) {
      console.error('Error deleting auto-response:', error)
    }
  }

  const handleToggleActive = async (response: AutoResponse) => {
    await handleUpdateAutoResponse(response.id, { isActive: !response.isActive })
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
            <h1 className="text-3xl font-bold text-gray-900">Auto-Responder</h1>
            <p className="text-gray-600 mt-2">Set up automatic responses to incoming messages</p>
          </div>
          <button
            onClick={() => setShowAddModal(true)}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="h-5 w-5" />
            <span>Add Auto-Response</span>
          </button>
        </div>

        {/* Info Card */}
        <div className="card mb-6 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-2">How It Works</h3>
          <p className="text-blue-800 text-sm">
            Auto-responder will automatically reply to incoming messages that match your triggers. 
            Responses are checked in order of priority (highest first). Once a match is found, that response is sent.
          </p>
        </div>

        {/* Auto-Responses List */}
        <div className="space-y-4">
          {autoResponses.length === 0 ? (
            <div className="card text-center py-12">
              <p className="text-gray-500">No auto-responses configured. Add your first one to get started!</p>
            </div>
          ) : (
            autoResponses.map((response) => (
              <div key={response.id} className={`card ${!response.isActive ? 'opacity-60' : ''}`}>
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <button
                        onClick={() => handleToggleActive(response)}
                        className="text-gray-500 hover:text-whatsapp transition"
                      >
                        {response.isActive ? (
                          <ToggleRight className="h-8 w-8 text-whatsapp" />
                        ) : (
                          <ToggleLeft className="h-8 w-8" />
                        )}
                      </button>
                      <div>
                        <div className="flex items-center space-x-2">
                          <span className="text-sm font-medium text-gray-500">Trigger:</span>
                          <span className="font-mono bg-gray-100 px-2 py-1 rounded text-sm">
                            {response.trigger}
                          </span>
                          <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                            {response.matchType.replace('_', ' ').toUpperCase()}
                          </span>
                          <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                            Priority: {response.priority}
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="ml-11">
                      <p className="text-sm text-gray-500 mb-1">Response:</p>
                      <p className="text-gray-800 bg-gray-50 p-3 rounded whitespace-pre-wrap">
                        {response.response}
                      </p>
                    </div>
                  </div>

                  <div className="flex space-x-2 ml-4">
                    <button
                      onClick={() => setEditingResponse(response)}
                      className="p-2 text-blue-600 hover:bg-blue-50 rounded transition"
                      title="Edit"
                    >
                      <Edit className="h-5 w-5" />
                    </button>
                    <button
                      onClick={() => handleDeleteAutoResponse(response.id)}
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

      {/* Add/Edit Modal */}
      {(showAddModal || editingResponse) && (
        <AutoResponseModal
          onClose={() => {
            setShowAddModal(false)
            setEditingResponse(null)
          }}
          onSubmit={(data) => {
            if (editingResponse) {
              handleUpdateAutoResponse(editingResponse.id, data)
            } else {
              handleAddAutoResponse(data)
            }
          }}
          initialData={editingResponse}
        />
      )}
    </div>
  )
}

function AutoResponseModal({ onClose, onSubmit, initialData }: any) {
  const [formData, setFormData] = useState({
    trigger: initialData?.trigger || '',
    response: initialData?.response || '',
    matchType: initialData?.matchType || 'contains',
    priority: initialData?.priority || 0,
    isActive: initialData?.isActive ?? true,
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit(formData)
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-8 max-w-lg w-full mx-4">
        <h2 className="text-2xl font-bold mb-6">
          {initialData ? 'Edit Auto-Response' : 'Add Auto-Response'}
        </h2>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Trigger Keyword/Phrase *
            </label>
            <input
              type="text"
              required
              value={formData.trigger}
              onChange={(e) => setFormData({ ...formData, trigger: e.target.value })}
              className="input"
              placeholder="e.g., hello, pricing, support"
            />
            <p className="text-xs text-gray-500 mt-1">
              The keyword or phrase that will trigger this response
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Match Type *
            </label>
            <select
              value={formData.matchType}
              onChange={(e) => setFormData({ ...formData, matchType: e.target.value })}
              className="input"
            >
              <option value="contains">Contains (anywhere in message)</option>
              <option value="exact">Exact match</option>
              <option value="starts_with">Starts with</option>
              <option value="ends_with">Ends with</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Auto-Response Message *
            </label>
            <textarea
              required
              value={formData.response}
              onChange={(e) => setFormData({ ...formData, response: e.target.value })}
              className="input"
              rows={5}
              placeholder="Type your automatic response here..."
            />
            <p className="text-xs text-gray-500 mt-1">
              {formData.response.length} characters
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Priority (higher = checked first)
            </label>
            <input
              type="number"
              value={formData.priority}
              onChange={(e) => setFormData({ ...formData, priority: parseInt(e.target.value) })}
              className="input"
              placeholder="0"
            />
            <p className="text-xs text-gray-500 mt-1">
              Higher priority responses are checked first. Default is 0.
            </p>
          </div>

          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="isActive"
              checked={formData.isActive}
              onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
              className="h-4 w-4"
            />
            <label htmlFor="isActive" className="text-sm font-medium text-gray-700">
              Active (start responding immediately)
            </label>
          </div>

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
              className="flex-1 btn-primary flex items-center justify-center space-x-2"
            >
              <Save className="h-4 w-4" />
              <span>{initialData ? 'Update' : 'Create'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

