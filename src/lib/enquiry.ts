/**
 * Sends enquiries to the MetForm form that already runs on pellagic.com, so
 * they land in the same inbox and entries list as before.
 *
 * MetForm checks a short-lived token on every submission. We read a fresh one
 * from the form's own public page right before sending.
 */
const FORM_PAGE = '/metform-form/home-contact/'
const FORM_ENDPOINT = '/wp-json/metform/v1/entries/insert/501'

/** Length rules enforced by the live form. Change them in WordPress first, then here. */
export const LIMITS = {
  name: { min: 2, max: 25 },
  phone: { min: 5, max: 15 },
  email: { min: 5, max: 50 },
  company: { min: 2, max: 20 },
  /** Subject and message share this one field. */
  message: { max: 80 },
}

export type Enquiry = { name: string; email: string; phone: string; company: string; subject: string; message: string }
export type EnquiryErrors = Partial<Record<keyof Enquiry, string>>

/** The live form has no subject field, so the subject leads the message. */
export const composeMessage = ({ subject, message }: Pick<Enquiry, 'subject' | 'message'>) =>
  [subject.trim(), message.trim()].filter(Boolean).join(': ')

export function validate(e: Enquiry): EnquiryErrors {
  const errors: EnquiryErrors = {}
  const name = e.name.trim()
  const phone = e.phone.trim()
  const email = e.email.trim()
  const company = e.company.trim()
  const { name: n, phone: p, email: m, company: c } = LIMITS
  if (name.length < n.min) errors.name = 'Please enter your name.'
  else if (name.length > n.max) errors.name = `Please keep this to ${n.max} characters.`
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Please enter a valid email address.'
  else if (email.length > m.max) errors.email = `Please keep this to ${m.max} characters.`
  if (!/^[+\d][\d\s().-]*$/.test(phone) || phone.length < p.min) errors.phone = 'Please enter a phone number we can reach you on.'
  else if (phone.length > p.max) errors.phone = `Please keep this to ${p.max} characters.`
  if (company && company.length < c.min) errors.company = 'Please enter at least 2 characters.'
  else if (company.length > c.max) errors.company = `Please keep this to ${c.max} characters.`
  if (!e.message.trim()) errors.message = 'Tell us a little about what you need.'
  else if (composeMessage(e).length > LIMITS.message.max) errors.message = 'The subject and message are a little too long together.'
  return errors
}

export async function sendEnquiry(e: Enquiry): Promise<void> {
  const signal = AbortSignal.timeout(20_000)
  const page = await fetch(FORM_PAGE, { signal, cache: 'no-store' })
  const html = await page.text()
  const formNonce = html.match(/data-form-nonce="([^"]+)"/)?.[1]
  const wpNonce = html.match(/data-wp-nonce="([^"]+)"/)?.[1]
  if (!formNonce || !wpNonce) throw new Error('The contact form is unavailable.')

  const body = new FormData()
  body.set('form_nonce', formNonce)
  body.set('mf-name', e.name.trim())
  body.set('mf-phone', e.phone.trim())
  body.set('mf-email', e.email.trim())
  body.set('mf-company', e.company.trim())
  body.set('mf-message', composeMessage(e))

  const response = await fetch(FORM_ENDPOINT, { method: 'POST', headers: { 'X-WP-Nonce': wpNonce }, body, signal })
  const result = (await response.json()) as { status?: number | boolean; error?: string[] }
  if (!response.ok || !result.status) throw new Error(result.error?.[0] ?? 'The enquiry was not accepted.')
}
