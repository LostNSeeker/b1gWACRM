import { withAuth } from 'next-auth/middleware'

export default withAuth({
  pages: {
    signIn: '/login',
  },
})

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/contacts/:path*',
    '/campaigns/:path*',
    '/auto-responder/:path*',
    '/api/contacts/:path*',
    '/api/campaigns/:path*',
    '/api/auto-responses/:path*',
    '/api/whatsapp/:path*',
    '/api/messages/:path*',
  ],
}

