"use client"
import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useTranslation } from '@/components/I18nProvider';
import { authService } from '@/lib/services';
import { useToast } from '@/components/ToastProvider';
import { AuthShell, Field, PasswordInput, SubmitButton, TextInput } from '@/components/auth/AuthShell';

export default function LoginPage() {
  const { t } = useTranslation();
  const router = useRouter();
  const { showToast } = useToast();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Redirection depuis api-client après un jeton expiré (?expired=1&next=/dashboard/...)
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get('expired')) {
      showToast(t('auth.sessionExpired'), "error");
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authService.login({ identifier, password });
      showToast(t('auth.loginSuccess'), "success");
      // Retour à la page demandée, uniquement si c'est une page interne du tableau de bord
      const next = new URLSearchParams(window.location.search).get('next');
      router.push(next && next.startsWith('/dashboard') ? next : '/dashboard/feed');
    } catch (err: any) {
      showToast(err.message || t('auth.loginFailed'), "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={t('auth.welcomeBack')}
      subtitle={t('auth.loginMuted')}
      footer={<>{t('auth.noAccount')}{' '}<Link href="/auth/signup" className="font-bold text-primary-700 no-underline hover:underline">{t('auth.registerLink')}</Link></>}
    >
      <form onSubmit={handleLogin} className="flex flex-col gap-5" noValidate={false}>
        <Field label={t('auth.emailOrPhone')} htmlFor="identifier">
          <TextInput
            id="identifier"
            icon="far fa-envelope"
            autoComplete="username"
            value={identifier}
            onChange={(e) => setIdentifier(e.target.value)}
            required
            autoFocus
            placeholder={t('auth.identifierPlaceholder')}
          />
        </Field>

        <Field label={t('auth.password')} htmlFor="password">
          <PasswordInput
            id="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            placeholder="••••••••"
          />
        </Field>

        <div className="-mt-1 flex justify-end">
          <Link href="/auth/forgot-password" className="text-[0.85rem] font-semibold text-primary-700 no-underline hover:underline">
            {t('auth.forgotPassword')}
          </Link>
        </div>

        <SubmitButton loading={loading} loadingLabel={t('auth.loggingIn')}>
          {t('auth.loginButton')} <i className="fas fa-arrow-right text-[0.85rem]" aria-hidden="true" />
        </SubmitButton>
      </form>
    </AuthShell>
  );
}
