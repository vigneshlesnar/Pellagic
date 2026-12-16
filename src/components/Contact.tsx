import { AnimatePresence, motion, MotionConfig } from 'framer-motion'
import { ArrowRight } from 'lucide-react'
import { useRef, useState, type FormEvent, type InputHTMLAttributes } from 'react'
import { useReveal } from '../animations/scrollAnimations'
import { composeMessage, LIMITS, sendEnquiry, validate, type Enquiry, type EnquiryErrors } from '../lib/enquiry'
import { Button } from './Button'

type Props = { subject: string; onSubject: (subject: string) => void }
type Key = keyof Enquiry

const EMPTY = { name: '', email: '', phone: '', company: '', message: '' }

const FIELDS: { key: Exclude<Key, 'message'>; label: string; optional?: boolean; input: InputHTMLAttributes<HTMLInputElement> }[] = [
  { key: 'name', label: 'Name', input: { autoComplete: 'name', maxLength: LIMITS.name.max } },
  { key: 'email', label: 'Email', input: { type: 'email', autoComplete: 'email', maxLength: LIMITS.email.max } },
  { key: 'phone', label: 'Phone', input: { type: 'tel', autoComplete: 'tel', maxLength: LIMITS.phone.max } },
  { key: 'company', label: 'Company / Website', optional: true, input: { autoComplete: 'organization', maxLength: LIMITS.company.max } },
  { key: 'subject', label: 'Subject', optional: true, input: { maxLength: 40 } },
]

export function Contact({ subject, onSubject }: Props) {
  const ref = useRef<HTMLElement>(null)
  const form = useRef<HTMLFormElement>(null)
  useReveal(ref)
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<EnquiryErrors>({})
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'failed'>('idle')
  const enquiry: Enquiry = { ...values, subject }
  const remaining = LIMITS.message.max - composeMessage(enquiry).length

  const change = (key: Key, value: string) => {
    if (key === 'subject') onSubject(value)
    else setValues((v) => ({ ...v, [key]: value }))
    if (errors[key]) setErrors((e) => ({ ...e, [key]: undefined }))
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    if (status === 'sending') return
    const found = validate(enquiry)
    setErrors(found)
    const first = [...FIELDS.map((f) => f.key), 'message' as const].find((k) => found[k])
    if (first) {
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus()
      return
    }
    setStatus('sending')
    try {
      await sendEnquiry(enquiry)
      setStatus('sent')
      setValues(EMPTY)
      onSubject('')
    } catch {
      setStatus('failed')
    }
  }

  const describe = (key: Key, hint?: string) => ({
    'aria-invalid': !!errors[key],
    'aria-describedby': [errors[key] && `${key}-error`, hint].filter(Boolean).join(' ') || undefined,
  })
  const error = (key: Key) =>
    errors[key] && (
      <p id={`${key}-error`} className="mt-2 text-sm text-[#ffc4b5]">
        {errors[key]}
      </p>
    )

  return (
    <section ref={ref} id="contact" data-station="contact" className="grid min-h-svh items-center gap-14 px-gutter py-28 lg:grid-cols-12">
      <div className="lg:col-span-6">
        <h2 data-split className="text-title uppercase">
          Ready to explore what’s possible?
        </h2>
        <p data-reveal className="mt-8 max-w-[44ch] text-lead text-foam/90">
          Tell us where you are today and where you want to go. We’ll map the route, assemble the crew, and dive in with you.
        </p>
      </div>
      <div data-reveal className="glass rounded-sm p-6 md:p-10 lg:col-span-5 lg:col-start-8">
        <MotionConfig reducedMotion="user">
          <AnimatePresence mode="wait" initial={false}>
            {status === 'sent' ? (
              <motion.div key="sent" role="status" initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} className="py-16">
                <h3 className="text-heading">Message received.</h3>
                <p className="mt-5 max-w-[36ch] text-lead text-foam/90">Thank you. We’ll read it properly and get back to you.</p>
                <button type="button" onClick={() => setStatus('idle')} className="link mt-8 py-1 font-semibold text-glow">
                  Send another message
                </button>
              </motion.div>
            ) : (
              <motion.form key="form" ref={form} noValidate onSubmit={submit} exit={{ opacity: 0 }} className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {FIELDS.map(({ key, label, optional, input }) => (
                  <div key={key} className={`field ${key === 'name' || key === 'subject' ? 'sm:col-span-2' : ''} ${key === 'company' ? 'sm:col-span-2' : ''}`}>
                    <label htmlFor={`field-${key}`} className="text-sm font-medium text-foam/90">
                      {label}
                      {optional && <span className="font-normal text-mist"> (optional)</span>}
                    </label>
                    <input
                      id={`field-${key}`}
                      name={key}
                      value={enquiry[key]}
                      required={!optional}
                      onChange={(e) => change(key, e.target.value)}
                      {...describe(key)}
                      {...input}
                    />
                    {error(key)}
                  </div>
                ))}
                <div className="field sm:col-span-2">
                  <div className="flex justify-between gap-4 text-sm">
                    <label htmlFor="field-message" className="font-medium text-foam/90">
                      Message
                    </label>
                    <span id="message-count" className={remaining < 0 ? 'text-[#ffc4b5]' : 'text-mist'}>
                      {remaining < 0 ? `${-remaining} characters over` : `${remaining} characters left`}
                    </span>
                  </div>
                  <textarea
                    id="field-message"
                    name="message"
                    rows={2}
                    required
                    value={values.message}
                    onChange={(e) => change('message', e.target.value)}
                    className="resize-none"
                    {...describe('message', 'message-count')}
                  />
                  {error('message')}
                </div>
                <div className="sm:col-span-2">
                  <Button type="submit" disabled={status === 'sending'} className="w-full">
                    {status === 'sending' ? 'SENDING…' : 'START YOUR EXPEDITION'} <ArrowRight size={18} aria-hidden />
                  </Button>
                  <p role="alert" className="mt-4 text-sm text-[#ffc4b5] empty:hidden">
                    {status === 'failed' && 'Your message didn’t go through. Nothing you typed is lost, so please try again in a moment.'}
                  </p>
                </div>
              </motion.form>
            )}
          </AnimatePresence>
        </MotionConfig>
      </div>
    </section>
  )
}
