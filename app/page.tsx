import Link from 'next/link'
import { MessageCircle, Send, Bot, Users, BarChart3, Shield } from 'lucide-react'

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-whatsapp-dark via-whatsapp to-whatsapp-light">
      <div className="container mx-auto px-4 py-16">
        <div className="text-center text-white mb-16">
          <MessageCircle className="h-20 w-20 mx-auto mb-6" />
          <h1 className="text-5xl font-bold mb-4">WhatsApp CRM</h1>
          <p className="text-xl mb-8">
            Manage contacts, broadcast messages, and automate responses - all in one place
          </p>
          <div className="space-x-4">
            <Link href="/signup" className="bg-white text-whatsapp px-8 py-3 rounded-lg font-semibold hover:bg-gray-100 transition inline-block">
              Get Started
            </Link>
            <Link href="/login" className="bg-transparent border-2 border-white text-white px-8 py-3 rounded-lg font-semibold hover:bg-white hover:text-whatsapp transition inline-block">
              Login
            </Link>
          </div>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 max-w-6xl mx-auto">
          <FeatureCard
            icon={<Send className="h-10 w-10" />}
            title="Bulk Messaging"
            description="Send personalized messages to multiple contacts at once with our powerful broadcast feature"
          />
          <FeatureCard
            icon={<Bot className="h-10 w-10" />}
            title="Auto-Responder"
            description="Set up intelligent auto-responses with custom keywords and triggers to handle inquiries 24/7"
          />
          <FeatureCard
            icon={<Users className="h-10 w-10" />}
            title="Contact Management"
            description="Organize and manage your contacts with tags, notes, and custom fields"
          />
          <FeatureCard
            icon={<BarChart3 className="h-10 w-10" />}
            title="Analytics"
            description="Track message delivery, read rates, and campaign performance with detailed analytics"
          />
          <FeatureCard
            icon={<Shield className="h-10 w-10" />}
            title="Secure & Private"
            description="Your data is encrypted and secure. We never share your information with third parties"
          />
          <FeatureCard
            icon={<MessageCircle className="h-10 w-10" />}
            title="WhatsApp Integration"
            description="Seamlessly connect your WhatsApp account with QR code authentication"
          />
        </div>
      </div>
    </div>
  )
}

function FeatureCard({ icon, title, description }: { icon: React.ReactNode; title: string; description: string }) {
  return (
    <div className="bg-white rounded-lg p-6 shadow-lg hover:shadow-xl transition">
      <div className="text-whatsapp mb-4">{icon}</div>
      <h3 className="text-xl font-semibold mb-2 text-gray-900">{title}</h3>
      <p className="text-gray-600">{description}</p>
    </div>
  )
}

