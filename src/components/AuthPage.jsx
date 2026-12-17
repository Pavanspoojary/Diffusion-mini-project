import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { CollegeLogo } from './Icons';

export default function AuthPage({
  initialError = '',
  onClearError
}) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [oauthError, setOauthError] = useState(initialError || '');

  useEffect(() => {
    if (initialError) {
      setOauthError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    // Back navigation from Google can restore this page with the button disabled.
    const resetPending = () => setIsSubmitting(false);
    window.addEventListener('pageshow', resetPending);
    return () => window.removeEventListener('pageshow', resetPending);
  }, []);

  const handleGoogleSignIn = async () => {
    setOauthError('');
    if (onClearError) onClearError();
    setIsSubmitting(true);

    try {
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: window.location.origin,
          queryParams: {
            prompt: 'select_account'
          }
        }
      });

      if (error) {
        setOauthError(error.message || 'Unable to start Google sign-in.');
        setIsSubmitting(false);
      }
    } catch (err) {
      setOauthError(err?.message || 'Unexpected error starting Google sign-in.');
      setIsSubmitting(false);
    }
  };

  return (
    <main className="campus-login">
      <section className="login-panel" aria-labelledby="login-title">
        <CollegeLogo className="login-crest" />
        <h1 id="login-title">Sign in to<br />Campus Hub</h1>

        <div className="login-actions">
          <p id="login-account">Use your <strong>@sode-edu.in</strong> Google account.</p>
          {oauthError && <p className="login-error" role="alert">{oauthError}</p>}
          <button
            type="button"
            className="google-sign-in"
            onClick={handleGoogleSignIn}
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            aria-describedby="login-account"
          >
            <svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.13 4.13 0 0 1-1.8 2.71v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.61Z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.95v2.33A9 9 0 0 0 9 18Z" />
              <path fill="#FBBC05" d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.95a9 9 0 0 0 0 8.08Z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .95 4.96l3.01 2.33C4.67 5.16 6.66 3.58 9 3.58Z" />
            </svg>
            <span>{isSubmitting ? 'Redirecting to Google…' : 'Continue with Google'}</span>
          </button>
        </div>
      </section>
    </main>
  );
}
