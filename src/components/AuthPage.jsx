import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { parseCollegeEmail } from '../utils/collegeAuth';
import { CollegeLogo } from './Icons';

export default function AuthPage({
  initialError = '',
  onClearError
}) {
  const [pending, setPending] = useState('');
  const [signup, setSignup] = useState(false);
  const [confirmation, setConfirmation] = useState('');
  const [errorMessage, setError] = useState(initialError || '');

  useEffect(() => {
    if (initialError) {
      setError(initialError);
    }
  }, [initialError]);

  useEffect(() => {
    // Back navigation from Google can restore this page with the button disabled.
    const resetPending = () => setPending('');
    window.addEventListener('pageshow', resetPending);
    return () => window.removeEventListener('pageshow', resetPending);
  }, []);

  const clearMessages = () => {
    setConfirmation('');
    setError('');
    if (onClearError) onClearError();
  };

  const handleEmail = async (event) => {
    event.preventDefault();
    clearMessages();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const { email, isAllowed, reason } = parseCollegeEmail(fields.get('email'));
    if (!isAllowed) {
      setError(reason);
      return;
    }
    const credentials = { email, password: fields.get('password') };
    setPending('email');
    try {
      const { data, error } = signup
        ? await supabase.auth.signUp({
            ...credentials,
            options: { emailRedirectTo: window.location.origin + '/' }
          })
        : await supabase.auth.signInWithPassword(credentials);
      if (error) throw error;
      if (signup && !data.session) {
        form.reset();
        setSignup(false);
        setConfirmation('Check your college inbox for a confirmation link before signing in.');
      }
    } catch (error) {
      setError(error.code === 'email_address_not_authorized'
        ? 'Email registration is unavailable for this address. Continue with Google.'
        : error.message || 'Unable to connect. Please try again.');
    } finally {
      setPending('');
    }
  };

  const handleGoogleSignIn = async () => {
    clearMessages();
    setPending('google');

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
        setError(error.message || 'Unable to start Google sign-in.');
        setPending('');
      }
    } catch (err) {
      setError(err?.message || 'Unexpected error starting Google sign-in.');
      setPending('');
    }
  };

  return (
    <main className="campus-login">
      <section className="login-panel" aria-labelledby="login-title">
        <CollegeLogo className="login-crest" />
        <h1 id="login-title">{signup ? 'Sign up for' : 'Sign in to'}<br />Campus Hub</h1>

        <div className="login-actions">
          <form className="login-form" onSubmit={handleEmail}>
            <label className="auth-input-group">
              College email
              <input className="auth-text-input" type="email" name="email" required
                autoComplete="username" placeholder="name@sode-edu.in" />
            </label>
            <label className="auth-input-group">
              Password
              <input key={signup} className="auth-text-input" type="password" name="password" required
                minLength={signup ? 8 : undefined} placeholder={signup ? 'At least 8 characters' : 'Enter your password'}
                autoComplete={signup ? 'new-password' : 'current-password'} />
            </label>
            {confirmation && <p role="status">{confirmation}</p>}
            {errorMessage && <p className="login-error" role="alert">{errorMessage}</p>}
            <button className="login-submit" disabled={!!pending}>
              {pending === 'email' ? 'Please wait…' : signup ? 'Sign up' : 'Sign in'}
            </button>
          </form>
          <div className="auth-divider-line"><span>or</span></div>
          <button
            type="button"
            className="google-sign-in"
            onClick={handleGoogleSignIn}
            disabled={!!pending}
            aria-busy={pending === 'google'}
          >
            <svg viewBox="0 0 18 18" width="20" height="20" aria-hidden="true">
              <path fill="#4285F4" d="M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.13 4.13 0 0 1-1.8 2.71v2.26h2.91c1.7-1.57 2.69-3.88 2.69-6.61Z" />
              <path fill="#34A853" d="M9 18c2.43 0 4.47-.81 5.96-2.18l-2.91-2.26c-.81.54-1.84.86-3.05.86-2.34 0-4.33-1.58-5.04-3.71H.95v2.33A9 9 0 0 0 9 18Z" />
              <path fill="#FBBC05" d="M3.96 10.71a5.41 5.41 0 0 1 0-3.42V4.96H.95a9 9 0 0 0 0 8.08Z" />
              <path fill="#EA4335" d="M9 3.58c1.32 0 2.51.45 3.44 1.35l2.58-2.58A8.65 8.65 0 0 0 9 0 9 9 0 0 0 .95 4.96l3.01 2.33C4.67 5.16 6.66 3.58 9 3.58Z" />
            </svg>
            <span>{pending === 'google' ? 'Redirecting to Google…' : 'Continue with Google'}</span>
          </button>
          <p className="login-switch">
            {signup ? 'Already have an account?' : 'New to Campus Hub?'}{' '}
            <button type="button" disabled={!!pending} onClick={() => {
              clearMessages();
              setSignup(!signup);
            }}>
              {signup ? 'Sign in' : 'Sign up'}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}
