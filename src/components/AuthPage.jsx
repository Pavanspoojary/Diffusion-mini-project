import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { XLogo } from './Icons';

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
    <div className="auth-page-container">
      {/* SPLIT SCREEN LANDING */}
      <div className="auth-main-grid">
        {/* Left Giant X Logo Section */}
        <div className="auth-hero-logo-col">
          <XLogo className="auth-hero-x-logo" />
        </div>

        {/* Right Content Section */}
        <div className="auth-content-col">
          {/* Top Mobile Logo */}
          <div className="auth-mobile-logo-bar">
            <XLogo style={{ width: 40, height: 40 }} />
          </div>

          <h1 className="auth-main-heading">Happening now</h1>
          <h2 className="auth-sub-heading">Join your campus community today.</h2>

          <div className="auth-actions-group">
            {oauthError && (
              <div className="auth-error-banner" style={{ marginBottom: 12 }}>
                {oauthError}
              </div>
            )}

            <button
              type="button"
              className="btn-auth-sso"
              onClick={handleGoogleSignIn}
              disabled={isSubmitting}
              style={{ width: '100%', padding: '12px 16px', fontSize: 15 }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" style={{ width: 18, height: 18, flexShrink: 0 }}>
                <path fill="#EA4335" d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.9-5.4 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.8 9.1-9.2 0-.6-.1-1.1-.2-1.6H12z" />
                <path fill="#34A853" d="M3.6 7.5l3.2 2.3C7.7 7.7 9.7 6.3 12 6.3c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.5 14.6 2.5 12 2.5c-3.7 0-6.9 2.1-8.4 5z" />
                <path fill="#FBBC05" d="M12 21.5c2.5 0 4.7-.8 6.3-2.3l-3-2.4c-.8.6-1.9 1-3.3 1-2.5 0-4.7-1.7-5.5-4l-3.2 2.5c1.5 3.1 4.7 5.2 8.7 5.2z" />
                <path fill="#4285F4" d="M21.1 12.3c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.1 2.5-2.1 3.2l3 2.4c1.8-1.6 2.8-4 2.8-7.9z" />
              </svg>
              <span>{isSubmitting ? 'Redirecting to Google...' : 'Continue with Google'}</span>
            </button>

            <p className="auth-terms-disclaimer" style={{ marginTop: 12 }}>
              Sign in with your <strong>@sode-edu.in</strong> Google account. By continuing, you agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>.
            </p>
          </div>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="auth-footer">
        <a href="#">About</a>
        <a href="#">SMVITM Portal</a>
        <a href="#">Terms of Service</a>
        <a href="#">Privacy Policy</a>
        <a href="#">Cookie Policy</a>
        <a href="#">Accessibility</a>
        <a href="#">Notices</a>
        <a href="#">Events</a>
        <span>© 2026 SMVITM Campus Hub</span>
      </footer>
    </div>
  );
}
