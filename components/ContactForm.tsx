'use client';

import { useState, type FormEvent } from 'react';
import type { ContactStatus } from '@/lib/types';

interface ContactFormProps {
  initialStatus?: ContactStatus | null;
}

interface ApiReply {
  ok?: boolean;
  message?: string;
}

const inputClass =
  'mt-2 w-full border-b border-neutral-300 bg-transparent px-0 py-2 text-sm text-[#111318] placeholder:text-neutral-400 transition-colors focus:border-[#111318] focus:outline-none';

export function ContactForm({ initialStatus = null }: ContactFormProps) {
  const [status, setStatus] = useState<ContactStatus | null>(initialStatus);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const formData = new FormData(form);

    setSubmitting(true);
    setStatus(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: formData,
      });
      const payload = (await response.json().catch(() => ({}))) as ApiReply;

      if (response.ok && payload.ok) {
        form.reset();
        setStatus({
          type: 'success',
          message:
            payload.message || 'Thanks! Your message has been sent. I will get back to you soon.',
        });
      } else {
        setStatus({
          type: 'error',
          message:
            payload.message ||
            'Something went wrong sending your message. Please email me directly instead.',
        });
      }
    } catch {
      setStatus({
        type: 'error',
        message: 'Network error. Please try again or email me directly.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {status ? (
        <p
          className={`mb-7 border-l-2 py-1 pl-4 text-sm ${
            status.type === 'error'
              ? 'border-red-700 text-red-800'
              : 'border-emerald-600 text-emerald-800'
          }`}
          role={status.type === 'error' ? 'alert' : 'status'}
        >
          {status.message}
        </p>
      ) : null}

      <form method="post" action="/api/contact" className="space-y-7" onSubmit={handleSubmit}>
        <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="grid gap-7 sm:grid-cols-2">
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-neutral-500">Your name</span>
            <input
              type="text"
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="Your full name"
              className={inputClass}
            />
          </label>
          <label className="block">
            <span className="text-xs uppercase tracking-[0.14em] text-neutral-500">
              Email address
            </span>
            <input
              type="email"
              name="email"
              required
              maxLength={190}
              autoComplete="email"
              placeholder="you@company.com"
              className={inputClass}
            />
          </label>
        </div>

        <label className="block">
          <span className="text-xs uppercase tracking-[0.14em] text-neutral-500">Message</span>
          <textarea
            name="message"
            rows={5}
            required
            minLength={10}
            maxLength={5000}
            placeholder="Tell me about your project, timeline and goals."
            className={`${inputClass} resize-y`}
          />
        </label>

        <div className="flex flex-wrap items-center gap-5">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center rounded-full bg-[#6D4AFF] px-6 py-3 text-sm font-medium text-white transition-colors hover:bg-[#5736E8] disabled:opacity-60"
          >
            {submitting ? 'Sending...' : 'Send message'}
          </button>
          <p className="text-xs leading-5 text-neutral-500">
            Your details are only used to reply to your inquiry. No spam, ever.
          </p>
        </div>
      </form>
    </>
  );
}
