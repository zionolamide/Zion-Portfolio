'use client';

import { useState, type FormEvent } from 'react';
import { Icon } from '@/components/Icon';
import type { ContactStatus } from '@/lib/types';

interface ContactFormProps {
  initialStatus?: ContactStatus | null;
}

interface ApiReply {
  ok?: boolean;
  message?: string;
}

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
          message: payload.message || 'Thanks! Your message has been sent — I will get back to you soon.',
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
        message: 'Network error — please try again or email me directly.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      {status ? (
        <div
          className={`form-alert form-alert--${status.type}`}
          role={status.type === 'error' ? 'alert' : 'status'}
        >
          {status.message}
        </div>
      ) : null}

      <form
        method="post"
        action="/api/contact"
        className="contact-form"
        onSubmit={handleSubmit}
      >
        <div className="hp-field" aria-hidden="true">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="field-row">
          <label className="field">
            <span>Your name</span>
            <input
              type="text"
              name="name"
              required
              maxLength={100}
              autoComplete="name"
              placeholder="Your full name"
            />
          </label>
          <label className="field">
            <span>Email address</span>
            <input
              type="email"
              name="email"
              required
              maxLength={190}
              autoComplete="email"
              placeholder="you@company.com"
            />
          </label>
        </div>

        <label className="field">
          <span>Message</span>
          <textarea
            name="message"
            rows={5}
            required
            minLength={10}
            maxLength={5000}
            placeholder="Tell me a little about your project, timeline and goals..."
          />
        </label>

        <button
          type="submit"
          className="btn btn--primary btn--lg btn--block"
          disabled={submitting}
        >
          {submitting ? 'Sending…' : 'Send message'} <Icon name="arrow" size={18} />
        </button>
        <p className="form-note">
          Your details are only used to reply to your inquiry. No spam, ever.
        </p>
      </form>
    </>
  );
}
