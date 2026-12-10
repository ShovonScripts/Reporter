'use client';

import { FormEvent, useState } from 'react';
import { api } from '@/lib/api';

type Status = 'idle' | 'sending' | 'success' | 'error';

export default function NewsletterForm({ buttonLabel = 'Subscribe' }: { buttonLabel?: string }) {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [message, setMessage] = useState('');

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!email.trim()) {
      setStatus('error');
      setMessage('Enter your email address.');
      return;
    }

    setStatus('sending');
    setMessage('');

    try {
      await api.subscribeNewsletter(email.trim(), 'website');
      setStatus('success');
      setMessage('Check your inbox to confirm your subscription.');
      setEmail('');
    } catch (error) {
      const axiosError = error as { response?: { data?: { message?: string; errors?: Record<string, string[]> } } };
      const firstError = axiosError.response?.data?.errors
        ? Object.values(axiosError.response.data.errors)[0]?.[0]
        : undefined;

      setStatus('error');
      setMessage(firstError || axiosError.response?.data?.message || 'Subscription failed. Please try again.');
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-2">
      <div className="flex flex-col sm:flex-row gap-2">
        <input
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="your@email.com"
          className="input flex-1 bg-white rounded-full px-4"
          disabled={status === 'sending'}
          required
        />
        <button
          type="submit"
          disabled={status === 'sending'}
          className="btn btn-primary rounded-full px-5 disabled:opacity-60"
        >
          {status === 'sending' ? 'Sending...' : buttonLabel}
        </button>
      </div>
      {message && (
        <p
          className={`text-sm ${
            status === 'success'
              ? 'text-emerald-700 dark:text-emerald-300'
              : 'text-red-700 dark:text-red-300'
          }`}
          role="status"
        >
          {message}
        </p>
      )}
    </form>
  );
}
