'use client'

import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import Navbar from '@/components/Navbar'
import { Save, Key, Phone, Shield } from 'lucide-react'

export default function SettingsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [config, setConfig] = useState({
    apiToken: '',
    phoneNumberId: '',
    businessAccountId: '',
    verifyToken: '',
  })
  const [isSaving, setIsSaving] = useState(false)
  const [message, setMessage] = useState({ type: '', text: '' })

  useEffect(() => {
    if (status === 'unauthenticated') {
      router.push('/login')
    }
  }, [status, router])

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsSaving(true)
    setMessage({ type: '', text: '' })

    try {
      // Test/validate the credentials from .env
      const res = await fetch('/api/settings/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          apiToken: config.apiToken,
          phoneNumberId: config.phoneNumberId
        })
      })
      
      const data = await res.json()
      
      if (data.valid && data.isConnected) {
        setMessage({
          type: 'success',
          text: `Credentials are valid! WhatsApp is connected. ${data.phoneNumber ? `Phone: ${data.phoneNumber}` : ''}`
        })
      } else if (data.error) {
        const errorText = data.error || 'Invalid credentials. Please check your .env file and ensure you have restarted the server after updating it.'
        const isExpired = data.isTokenExpired || errorText.includes('expired')
        
        setMessage({
          type: 'error',
          text: isExpired 
            ? `${errorText}\n\nTo fix: Go to Meta Business Manager → WhatsApp → API Setup → Generate new token → Update WHATSAPP_API_TOKEN in .env → Restart server`
            : errorText
        })
      } else {
        setMessage({
          type: 'error',
          text: 'Credentials not configured. Please add WHATSAPP_API_TOKEN and WHATSAPP_PHONE_NUMBER_ID to your .env file and restart the server.'
        })
      }
    } catch (error) {
      console.error('Error validating credentials:', error)
      setMessage({
        type: 'error',
        text: 'Failed to validate credentials. Make sure your server is running and you have restarted it after updating .env file.'
      })
    } finally {
      setIsSaving(false)
    }
  }

  if (status === 'loading') {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">WhatsApp Business API Settings</h1>
          <p className="text-gray-600 mt-2">Configure your Meta Business API credentials</p>
        </div>

        {/* Instructions Card */}
        <div className="card mb-8 bg-blue-50 border-blue-200">
          <h3 className="font-semibold text-blue-900 mb-3 flex items-center">
            <Shield className="h-5 w-5 mr-2" />
            How to Get Your API Credentials
          </h3>
          <ol className="text-blue-800 text-sm space-y-2 list-decimal list-inside">
            <li>Go to <a href="https://business.facebook.com" target="_blank" className="underline">Meta Business Manager</a></li>
            <li>Create or select your WhatsApp Business Account</li>
            <li>Go to <strong>API Setup</strong> section</li>
            <li>Copy your <strong>Access Token</strong> and <strong>Phone Number ID</strong></li>
            <li>Set up a webhook with your <strong>Verify Token</strong></li>
            <li>Add these values to your <code className="bg-blue-200 px-1 rounded">.env</code> file</li>
          </ol>
        </div>

        {/* Environment Variables Info */}
        <div className="card mb-8">
          <h3 className="font-semibold text-gray-900 mb-4">Add to .env file:</h3>
          <div className="bg-gray-900 text-gray-100 p-4 rounded-lg font-mono text-sm overflow-x-auto">
            <div>WHATSAPP_API_TOKEN="{config.apiToken || 'your-token-here'}"</div>
            <div>WHATSAPP_PHONE_NUMBER_ID="{config.phoneNumberId || 'your-phone-id-here'}"</div>
            <div>WHATSAPP_BUSINESS_ACCOUNT_ID="{config.businessAccountId || 'your-business-id-here'}"</div>
            <div>WHATSAPP_VERIFY_TOKEN="{config.verifyToken || 'your-verify-token-here'}"</div>
          </div>
          <p className="text-sm text-gray-600 mt-3">
            After updating your .env file, restart the development server:
          </p>
          <code className="block bg-gray-100 p-2 rounded mt-2 text-sm">npm run dev</code>
        </div>

        {/* Configuration Form */}
        <div className="card">
          <h2 className="text-xl font-semibold mb-6">API Configuration</h2>
          
          {message.text && (
            <div className={`mb-6 p-4 rounded ${
              message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
            }`}>
              {message.text}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Key className="h-4 w-4 mr-2" />
                WhatsApp API Access Token *
              </label>
              <input
                type="text"
                required
                value={config.apiToken}
                onChange={(e) => setConfig({ ...config, apiToken: e.target.value })}
                className="input font-mono text-sm"
                placeholder="EAAG... (your Meta Business API token)"
              />
              <p className="text-xs text-gray-500 mt-1">
                Get this from Meta Business Manager → WhatsApp → API Setup
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2 flex items-center">
                <Phone className="h-4 w-4 mr-2" />
                Phone Number ID *
              </label>
              <input
                type="text"
                required
                value={config.phoneNumberId}
                onChange={(e) => setConfig({ ...config, phoneNumberId: e.target.value })}
                className="input font-mono text-sm"
                placeholder="123456789012345"
              />
              <p className="text-xs text-gray-500 mt-1">
                The ID of your registered WhatsApp phone number
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                WhatsApp Business Account ID
              </label>
              <input
                type="text"
                value={config.businessAccountId}
                onChange={(e) => setConfig({ ...config, businessAccountId: e.target.value })}
                className="input font-mono text-sm"
                placeholder="123456789012345"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Webhook Verify Token
              </label>
              <input
                type="text"
                value={config.verifyToken}
                onChange={(e) => setConfig({ ...config, verifyToken: e.target.value })}
                className="input font-mono text-sm"
                placeholder="your-secret-verify-token"
              />
              <p className="text-xs text-gray-500 mt-1">
                Create a secure random string for webhook verification
              </p>
            </div>

            <div className="pt-4">
              <button
                type="submit"
                disabled={isSaving}
                className="btn-primary flex items-center space-x-2"
              >
                <Save className="h-5 w-5" />
                <span>{isSaving ? 'Saving...' : 'Save Configuration'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Webhook Setup Card */}
        <div className="card mt-8">
          <h3 className="font-semibold text-gray-900 mb-4">Webhook Setup</h3>
          <p className="text-gray-700 mb-4">
            Configure your webhook in Meta Business Manager to receive incoming messages:
          </p>
          <div className="bg-gray-50 p-4 rounded-lg">
            <div className="text-sm space-y-2">
              <div>
                <span className="font-medium">Callback URL:</span>
                <code className="ml-2 bg-white px-2 py-1 rounded">
                  {typeof window !== 'undefined' ? window.location.origin : 'https://your-domain.com'}/api/whatsapp/webhook
                </code>
              </div>
              <div>
                <span className="font-medium">Verify Token:</span>
                <code className="ml-2 bg-white px-2 py-1 rounded">
                  {config.verifyToken || 'your-verify-token'}
                </code>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

