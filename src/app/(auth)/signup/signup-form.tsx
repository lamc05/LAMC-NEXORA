'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/feedback';
import { Field, Input } from '@/components/ui/form';
import { apiRequest, errorMessage } from '@/lib/client-api';

export function SignupForm() {
  const router = useRouter();
  const [displayName, setDisplayName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [needsConfirmation, setNeedsConfirmation] = useState(false);
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await apiRequest<{ ok: boolean; needsConfirmation: boolean }>('/api/auth/signup', {
        body: { displayName, username: username.trim().toLowerCase(), email, password },
      });
      if (result.needsConfirmation) {
        setNeedsConfirmation(true);
        setLoading(false);
        return;
      }
      router.replace('/dashboard');
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setLoading(false);
    }
  }

  if (needsConfirmation) {
    return (
      <div className="mt-6 space-y-4">
        <Alert tone="success">
          <p className="font-medium">Check your email to confirm your account.</p>
          <p className="mt-1 text-sm opacity-90">
            We sent a confirmation link to <span className="font-medium">{email}</span>. Open it, then
            sign in.
          </p>
        </Alert>
        <Button className="w-full" size="lg" onClick={() => router.push('/login')}>
          Go to sign in
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-4" noValidate>
      {error ? <Alert tone="error">{error}</Alert> : null}

      <Field label="Display name" htmlFor="displayName">
        <Input
          id="displayName"
          name="displayName"
          autoComplete="name"
          required
          maxLength={60}
          value={displayName}
          onChange={(e) => setDisplayName(e.target.value)}
          placeholder="Ada Lovelace"
        />
      </Field>

      <Field
        label="Username"
        htmlFor="username"
        hint="3-20 characters: lowercase letters, numbers and underscores."
      >
        <Input
          id="username"
          name="username"
          autoComplete="username"
          required
          maxLength={20}
          value={username}
          onChange={(e) => setUsername(e.target.value.toLowerCase())}
          placeholder="ada"
        />
      </Field>

      <Field label="Email" htmlFor="email">
        <Input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
        />
      </Field>

      <Field label="Password" htmlFor="password" hint="At least 8 characters.">
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Choose a strong password"
        />
      </Field>

      <Button type="submit" className="w-full" size="lg" loading={loading}>
        {!loading ? <UserPlus className="h-4 w-4" aria-hidden /> : null}
        Create account
      </Button>
    </form>
  );
}
