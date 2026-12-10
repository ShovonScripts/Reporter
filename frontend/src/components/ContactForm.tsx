'use client';

import { FormEvent, useState } from 'react';
import { Send } from 'lucide-react';
import { api, getApiErrorMessage } from '@/lib/api';

type Status = 'idle' | 'sending' | 'success' | 'error';

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!name.trim() || !email.trim() || !message.trim()) {
      setStatus('error');
      setFeedback('Please fill in your name, email, and message.');
      return;
    }

    setStatus('sending');
    setFeedback('');

    try {
      const response = await api.sendContact({
        name: name.trim(),
        email: email.trim(),
        message: message.trim(),
        honeypot,
      });

      setStatus('success');
      setFeedback(response.data?.message || 'Message sent successfully.');
      setName('');
      setEmail('');
      setMessage('');
    } catch (error) {
      const axiosError = error as { response?: { data?: { errors?: Record<string, string[]> } } };
      const firstError = axiosError.response?.data?.errors
        ? Object.values(axiosError.response.data.errors)[0]?.[0]
        : undefined;

      setStatus('error');
      setFeedback(firstError || getApiErrorMessage(error, 'Message could not be sent. Please try again.'));
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <input
        type="text"
        name="honeypot"
        value={honeypot}
        onChange={(event) => setHoneypot(event.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="contact-name" className="label">Name</label>
          <input
            id="contact-name"
            type="text"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Your name"
            className="input"
            maxLength={255}
            required
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="label">Email</label>
          <input
            id="contact-email"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="input"
            maxLength={255}
            required
          />
        </div>
      </div>

      <div>
        <label htmlFor="contact-message" className="label">Message</label>
        <textarea
          id="contact-message"
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          rows={6}
          placeholder="Share your tip, correction, or inquiry..."
          className="input min-h-[150px] resize-y"
          maxLength={10000}
          required
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <button
          type="submit"
          disabled={status === 'sending'}
          className="btn btn-primary rounded-full px-6 disabled:opacity-60"
        >
          <Send className="w-4 h-4" />
          <span>{status === 'sending' ? 'Sending...' : 'Send message'}</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border px-4 py-3 text-sm ${
            status === 'success'
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          {feedback}
        </div>
      )}
    </form>
  );
}
