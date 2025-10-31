'use client'

import Link from 'next/link'
import { useSession, signOut } from 'next-auth/react'
import { MessageCircle, LogOut, User } from 'lucide-react'

export default function Navbar() {
  const { data: session } = useSession()

  return (
    <nav className="bg-white border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex items-center">
            <Link href="/dashboard" className="flex items-center space-x-2">
              <MessageCircle className="h-8 w-8 text-whatsapp" />
              <span className="text-xl font-bold text-gray-900">WhatsApp CRM</span>
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            {session ? (
              <>
                <Link href="/dashboard" className="text-gray-700 hover:text-whatsapp transition">
                  Dashboard
                </Link>
                <Link href="/contacts" className="text-gray-700 hover:text-whatsapp transition">
                  Contacts
                </Link>
                <Link href="/campaigns" className="text-gray-700 hover:text-whatsapp transition">
                  Campaigns
                </Link>
                <Link href="/auto-responder" className="text-gray-700 hover:text-whatsapp transition">
                  Auto-Responder
                </Link>
                <Link href="/settings" className="text-gray-700 hover:text-whatsapp transition">
                  Settings
                </Link>
                <div className="flex items-center space-x-2 text-gray-700">
                  <User className="h-5 w-5" />
                  <span className="text-sm">{session.user.email}</span>
                </div>
                <button
                  onClick={() => signOut()}
                  className="flex items-center space-x-1 text-gray-700 hover:text-red-600 transition"
                >
                  <LogOut className="h-5 w-5" />
                  <span>Logout</span>
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="text-gray-700 hover:text-whatsapp transition">
                  Login
                </Link>
                <Link href="/signup" className="btn-primary">
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}

