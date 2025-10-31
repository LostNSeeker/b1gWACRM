import axios from 'axios'
import { prisma } from './prisma'

const WHATSAPP_API_URL = 'https://graph.facebook.com/v18.0'

interface SendMessageParams {
  to: string
  message: string
  phoneNumberId?: string
}

interface SendBulkParams {
  contacts: Array<{ phone: string; name?: string }>
  message: string
  onProgress?: (sent: number, total: number) => void
}

class WhatsAppBusinessAPI {
  private apiToken: string
  private phoneNumberId: string
  private businessAccountId: string

  constructor() {
    this.apiToken = process.env.WHATSAPP_API_TOKEN || ''
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID || ''
    this.businessAccountId = process.env.WHATSAPP_BUSINESS_ACCOUNT_ID || ''
  }

  /**
   * Check if API is configured
   */
  isConfigured(): boolean {
    return !!(this.apiToken && this.phoneNumberId)
  }

  /**
   * Get API configuration status
   */
  async getStatus() {
    if (!this.isConfigured()) {
      return {
        isConnected: false,
        error: 'WhatsApp Business API not configured'
      }
    }

    try {
      // Verify the phone number is valid
      const response = await axios.get(
        `${WHATSAPP_API_URL}/${this.phoneNumberId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiToken}`
          }
        }
      )

      return {
        isConnected: true,
        phoneNumber: response.data.display_phone_number,
        verifiedName: response.data.verified_name,
        qualityRating: response.data.quality_rating
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.error?.message || 'Failed to connect to WhatsApp Business API'
      const errorCode = error.response?.data?.error?.code
      
      // Check for token expiration
      if (errorMessage.includes('expired') || errorMessage.includes('Session has expired') || errorCode === 190) {
        return {
          isConnected: false,
          error: 'Your WhatsApp API access token has expired. Please generate a new token from Meta Business Manager and update your .env file.',
          isTokenExpired: true
        }
      }
      
      return {
        isConnected: false,
        error: errorMessage
      }
    }
  }

  /**
   * Send a single message
   */
  async sendMessage({ to, message, phoneNumberId }: SendMessageParams) {
    const pid = phoneNumberId || this.phoneNumberId

    if (!this.apiToken || !pid) {
      throw new Error('WhatsApp Business API not configured')
    }

    // Format phone number (remove + and any non-digits)
    const formattedPhone = to.replace(/\D/g, '')
    
    // Validate phone number format
    if (formattedPhone.length < 10 || formattedPhone.length > 15) {
      return {
        success: false,
        error: `Invalid phone number length: ${formattedPhone}. Phone numbers should be 10-15 digits with country code (e.g., 918765335280 for India).`
      }
    }
    
    // Log the phone number being sent (for debugging)
    console.log(`[WhatsApp] Sending message to: ${formattedPhone} (original: ${to})`)

    try {
      const response = await axios.post(
        `${WHATSAPP_API_URL}/${pid}/messages`,
        {
          messaging_product: 'whatsapp',
          recipient_type: 'individual',
          to: formattedPhone,
          type: 'text',
          text: {
            preview_url: false,
            body: message
          }
        },
        {
          headers: {
            'Authorization': `Bearer ${this.apiToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      // Log the full response for debugging
      console.log('WhatsApp API Response:', JSON.stringify(response.data, null, 2))
      
      // Check for warnings in the response
      if (response.data.messages && response.data.messages[0]) {
        const messageData = response.data.messages[0]
        const messageId = messageData.id
        const status = messageData.status
        
        console.log(`[WhatsApp] Message ID: ${messageId}, Status: ${status}`)
        
        // IMPORTANT: "accepted" status doesn't guarantee delivery!
        // For first-time contacts, message may be accepted but not delivered
        if (status === 'accepted' || status === 'sent') {
          console.warn(`[WhatsApp] ⚠️ Message accepted but delivery not guaranteed!`)
          console.warn(`[WhatsApp] ⚠️ For first-time contacts, messages may be silently rejected even if API returns success.`)
          console.warn(`[WhatsApp] ⚠️ Check webhook for delivery status or use message templates for new contacts.`)
        }
        
        // Log if there are any warnings
        if (response.data.warnings) {
          console.warn('[WhatsApp] API Warnings:', JSON.stringify(response.data.warnings, null, 2))
        }
        
        // Check for contacts array which might indicate delivery issues
        if (response.data.contacts && response.data.contacts[0]) {
          const contactInfo = response.data.contacts[0]
          console.log(`[WhatsApp] Contact Info:`, JSON.stringify(contactInfo, null, 2))
          
          // If wa_id is different from what we sent, that's important
          if (contactInfo.wa_id && contactInfo.wa_id !== formattedPhone) {
            console.warn(`[WhatsApp] Phone number mismatch! Sent: ${formattedPhone}, WhatsApp ID: ${contactInfo.wa_id}`)
            return {
              success: true,
              messageId: messageId,
              status: status || 'sent',
              warning: `Phone number format may be incorrect. WhatsApp ID: ${contactInfo.wa_id}, Sent: ${formattedPhone}`,
              fullResponse: response.data
            }
          }
        }
      }

      return {
        success: true,
        messageId: response.data.messages[0].id,
        status: response.data.messages[0].status || 'sent',
        fullResponse: response.data // Include full response for debugging
      }
    } catch (error: any) {
      console.error('WhatsApp send error:', error.response?.data || error.message)
      
      const errorMessage = error.response?.data?.error?.message || 'Failed to send message'
      const errorCode = error.response?.data?.error?.code
      const errorSubCode = error.response?.data?.error?.error_subcode
      
      // Check for token expiration
      if (errorMessage.includes('expired') || errorMessage.includes('Session has expired') || errorCode === 190) {
        return {
          success: false,
          error: 'Your WhatsApp API access token has expired. Please generate a new token from Meta Business Manager and update your .env file.',
          errorCode: errorCode,
          isTokenExpired: true
        }
      }
      
      // Check for 24-hour window restriction (Error code 131047 or subcode 131047)
      if (errorCode === 131047 || errorSubCode === 131047 || errorMessage.includes('24 hour') || errorMessage.includes('messaging window')) {
        return {
          success: false,
          error: 'Cannot send free-form message: Recipient is outside the 24-hour messaging window. You must use a pre-approved message template. For first-time contacts, always use templates.',
          errorCode: errorCode,
          requiresTemplate: true
        }
      }
      
      // Check for invalid phone number
      if (errorCode === 131026 || errorMessage.includes('invalid phone number') || errorMessage.includes('phone number')) {
        return {
          success: false,
          error: `Invalid phone number format: ${formattedPhone}. Please ensure the number includes country code (e.g., 918765335280 for India).`,
          errorCode: errorCode,
          invalidPhone: true
        }
      }
      
      // Check for recipient not having WhatsApp
      if (errorCode === 131051 || errorMessage.includes('not registered')) {
        return {
          success: false,
          error: 'Recipient phone number is not registered on WhatsApp.',
          errorCode: errorCode,
          notRegistered: true
        }
      }
      
      return {
        success: false,
        error: errorMessage,
        errorCode: errorCode,
        errorSubCode: errorSubCode,
        fullError: error.response?.data // Include full error for debugging
      }
    }
  }

  /**
   * Send bulk template messages with rate limiting
   */
  async sendBulkTemplateMessages({ 
    contacts, 
    templateName, 
    templateLanguage = 'en_US',
    templateParams,
    onProgress 
  }: {
    contacts: Array<{ phone: string; name?: string; id?: string }>
    templateName: string
    templateLanguage?: string
    templateParams?: ((contact: { phone: string; name?: string }) => any[]) | undefined // Function to generate params per contact, or undefined if no params needed
    onProgress?: (sent: number, total: number) => void
  }) {
    if (!this.isConfigured()) {
      throw new Error('WhatsApp Business API not configured')
    }

    const results = {
      total: contacts.length,
      sent: 0,
      failed: 0,
      errors: [] as Array<{ phone: string; error: string }>
    }

    const BATCH_SIZE = 50
    const DELAY_BETWEEN_BATCHES = 1000

    for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
      const batch = contacts.slice(i, i + BATCH_SIZE)
      
      const promises = batch.map(contact => {
        // Generate template parameters for this contact (only if function is provided)
        let components: any = undefined
        
        if (templateParams) {
          const params = templateParams(contact)
          // Only create components if we have parameters
          if (params.length > 0) {
            components = [{ 
              type: 'body', 
              parameters: params.map(p => ({ type: 'text', text: String(p) })) 
            }]
          }
          // If params.length is 0, components stays undefined (template has no variables)
        }
        // If templateParams is undefined, components stays undefined (template has no variables)
        
        return this.sendTemplateMessage(
          contact.phone,
          templateName,
          templateLanguage,
          components
        )
          .then(result => {
            if (result.success) {
              results.sent++
            } else {
              results.failed++
              results.errors.push({
                phone: contact.phone,
                error: result.error || 'Unknown error'
              })
            }
            return result
          })
          .catch(error => {
            results.failed++
            results.errors.push({
              phone: contact.phone,
              error: error.message
            })
            return { success: false, error: error.message }
          })
      })

      await Promise.all(promises)

      if (onProgress) {
        onProgress(results.sent, results.total)
      }

      if (i + BATCH_SIZE < contacts.length) {
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES))
      }
    }

    return results
  }

  /**
   * Send bulk messages with rate limiting and progress tracking
   */
  async sendBulkMessages({ contacts, message, onProgress }: SendBulkParams) {
    if (!this.isConfigured()) {
      throw new Error('WhatsApp Business API not configured')
    }

    const results = {
      total: contacts.length,
      sent: 0,
      failed: 0,
      errors: [] as Array<{ phone: string; error: string }>
    }

    // WhatsApp Business API allows 80 messages per second
    // We'll be conservative and do 50 per second to avoid rate limits
    const BATCH_SIZE = 50
    const DELAY_BETWEEN_BATCHES = 1000 // 1 second

    for (let i = 0; i < contacts.length; i += BATCH_SIZE) {
      const batch = contacts.slice(i, i + BATCH_SIZE)
      
      // Send batch in parallel
      const promises = batch.map(contact =>
        this.sendMessage({ to: contact.phone, message })
          .then(result => {
            if (result.success) {
              results.sent++
            } else {
              results.failed++
              results.errors.push({
                phone: contact.phone,
                error: result.error || 'Unknown error'
              })
            }
            return result
          })
          .catch(error => {
            results.failed++
            results.errors.push({
              phone: contact.phone,
              error: error.message
            })
            return { success: false, error: error.message }
          })
      )

      await Promise.all(promises)

      // Report progress
      if (onProgress) {
        onProgress(results.sent, results.total)
      }

      // Delay between batches (except for the last batch)
      if (i + BATCH_SIZE < contacts.length) {
        await new Promise(resolve => setTimeout(resolve, DELAY_BETWEEN_BATCHES))
      }
    }

    return results
  }

  /**
   * Send a template message (for pre-approved templates)
   */
  async sendTemplateMessage(to: string, templateName: string, languageCode: string = 'en_US', components?: any[]) {
    if (!this.isConfigured()) {
      throw new Error('WhatsApp Business API not configured')
    }

    // Normalize language code: WhatsApp expects underscore format (en_US), not hyphen (en-us)
    const normalizedLanguage = languageCode ? languageCode.replace(/-/g, '_') : 'en_US'

    const formattedPhone = to.replace(/\D/g, '')
    
    // Validate phone number format
    if (formattedPhone.length < 10 || formattedPhone.length > 15) {
      return {
        success: false,
        error: `Invalid phone number length: ${formattedPhone}`
      }
    }
    
    console.log(`[WhatsApp] Sending template "${templateName}" to: ${formattedPhone}`)

    try {
      const templatePayload: any = {
        messaging_product: 'whatsapp',
        to: formattedPhone,
        type: 'template',
        template: {
          name: templateName,
          language: {
            code: normalizedLanguage
          }
        }
      }
      
      // Add components if provided
      if (components && components.length > 0) {
        templatePayload.template.components = components
      }

      const response = await axios.post(
        `${WHATSAPP_API_URL}/${this.phoneNumberId}/messages`,
        templatePayload,
        {
          headers: {
            'Authorization': `Bearer ${this.apiToken}`,
            'Content-Type': 'application/json'
          }
        }
      )

      console.log(`[WhatsApp] Template message sent successfully: ${response.data.messages[0].id}`)

      return {
        success: true,
        messageId: response.data.messages[0].id,
        status: 'sent'
      }
    } catch (error: any) {
      console.error('Template send error:', error.response?.data || error.message)
      
      const errorMessage = error.response?.data?.error?.message || 'Failed to send template'
      const errorCode = error.response?.data?.error?.code
      
      // Check for parameter mismatch (MUST check this before other 132000 errors)
      if (errorCode === 132000 && 
          (errorMessage.includes('Number of parameters') || 
           errorMessage.includes('does not match the expected number') ||
           errorMessage.includes('localizable_params'))) {
        const details = error.response?.data?.error?.error_data?.details || ''
        const sentMatch = details.match(/localizable_params \((\d+)\)/)
        const expectedMatch = details.match(/expected number of params \((\d+)\)/)
        const sentParams = sentMatch ? sentMatch[1] : 'unknown'
        const expectedParams = expectedMatch ? expectedMatch[1] : 'unknown'
        
        return {
          success: false,
          error: `Template parameter mismatch!\n\nSending: ${sentParams} parameters\nTemplate expects: ${expectedParams} parameters\n\nSolution:\n${expectedParams === '0' 
            ? '- Your template has NO variables (static message)\n- Do not send any parameters\n- Remove all {{1}}, {{2}} from template usage'
            : `- Your template has ${expectedParams} variable(s)\n- Send exactly ${expectedParams} parameter(s)\n- Check template variables in Meta: {{1}}, {{2}}, etc.`}\n\nCheck your template in Meta Business Manager to see if it has variables.`,
          parameterMismatch: true,
          errorCode: errorCode,
          sentParams: parseInt(sentParams),
          expectedParams: parseInt(expectedParams)
        }
      }
      
      // Check for template name does not exist in translation
      if (errorCode === 132000 || 
          errorMessage.includes('template name does not exist') ||
          errorMessage.includes('does not exist in translation') ||
          (errorMessage.includes('translation') && errorMessage.includes('not exist')) ||
          errorMessage.includes('not found for language')) {
        // Normalize language code for display (show what was sent)
        const displayLanguage = languageCode || 'unknown'
        
        return {
          success: false,
          error: `Template "${templateName}" not found for language "${displayLanguage}".\n\nPlease check:\n1. Template name matches EXACTLY (case-sensitive) in Meta Business Manager\n2. Template has a translation for language "${displayLanguage}"\n3. Language code format: Use underscore (en_US) not hyphen (en-us)\n4. Common language codes:\n   - English (US): en_US\n   - English (UK): en_GB\n   - English: en\n   - Spanish: es_ES or es\n5. Template is approved (green checkmark, not pending)\n6. Template name format: lowercase with underscores (e.g., "welcome_message")\n\nCheck Meta Business Manager → WhatsApp → Message Templates → View your template to see:\n- Exact template name\n- Available languages (must match exactly)\n- Approval status`,
          templateNotFound: true,
          errorCode: errorCode,
          errorSubCode: error.response?.data?.error?.error_subcode,
          languageCode: displayLanguage
        }
      }
      
      // Check for template not found (general)
      if (errorMessage.includes('template') && (errorMessage.includes('not found') || errorMessage.includes('invalid'))) {
        return {
          success: false,
          error: `Template "${templateName}" not found or invalid.\n\nPlease verify:\n1. Template name in Meta Business Manager (must match exactly)\n2. Template is approved and active\n3. You have permission to use this template`,
          templateNotFound: true,
          errorCode: errorCode
        }
      }
      
      // Check for template not approved
      if (errorMessage.includes('pending') || errorMessage.includes('approval') || errorMessage.includes('review') || errorMessage.includes('not approved')) {
        return {
          success: false,
          error: `Template "${templateName}" is not approved yet. Please wait 24-48 hours for Meta to approve it, or check template status in Meta Business Manager.`,
          templatePending: true,
          errorCode: errorCode
        }
      }
      
      return {
        success: false,
        error: errorMessage,
        errorCode: errorCode,
        errorSubCode: error.response?.data?.error?.error_subcode,
        fullError: error.response?.data
      }
    }
  }

  /**
   * Handle incoming webhook messages (for auto-responder)
   */
  async handleWebhook(webhookData: any) {
    try {
      const entry = webhookData.entry?.[0]
      const changes = entry?.changes?.[0]
      const value = changes?.value

      if (!value?.messages) {
        return { processed: false }
      }

      const message = value.messages[0]
      const from = message.from
      const messageText = message.text?.body?.toLowerCase().trim()

      if (!messageText) {
        return { processed: false }
      }

      // Get active auto-responses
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
          // Send auto-response
          await this.sendMessage({
            to: from,
            message: autoResponse.response
          })

          console.log(`Auto-response sent for trigger: ${trigger}`)
          return { processed: true, trigger: trigger }
        }
      }

      return { processed: false }
    } catch (error) {
      console.error('Webhook processing error:', error)
      return { processed: false, error }
    }
  }

  /**
   * Get message delivery status
   */
  async getMessageStatus(messageId: string) {
    try {
      const response = await axios.get(
        `${WHATSAPP_API_URL}/${messageId}`,
        {
          headers: {
            'Authorization': `Bearer ${this.apiToken}`
          }
        }
      )

      return response.data
    } catch (error: any) {
      console.error('Status check error:', error.response?.data || error.message)
      return null
    }
  }
}

// Export singleton instance
export const whatsappAPI = new WhatsAppBusinessAPI()

// Export class for testing
export { WhatsAppBusinessAPI }

