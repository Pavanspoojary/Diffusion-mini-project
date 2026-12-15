import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { parseCollegeEmail } from '../utils/collegeAuth';
import { XLogo, IconClose } from './Icons';

export default function AuthPage({
  initialMode = null,
  initialError = '',
  onClearError,
  onPasswordResetComplete
}) {
  const [modalMode, setModalMode] = useState(initialMode); // 'signin' | 'signup' | 'verify-otp' | 'forgot' | 'reset' | null
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [infoMessage, setInfoMessage] = useState('');

  // Sign In Form State
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState(initialError || '');
  const [needsVerificationEmail, setNeedsVerificationEmail] = useState('');

  // Sign Up Form State
  const [signupName, setSignupName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [signupError, setSignupError] = useState('');

  // Signup OTP Verification State
  const [otpEmail, setOtpEmail] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);

  // Forgot / Reset Password State
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [resetError, setResetError] = useState('');

  useEffect(() => {
    if (initialMode) {
      setModalMode(initialMode);
    }
  }, [initialMode]);

  useEffect(() => {
    if (initialError) {
      setLoginError(initialError);
      setModalMode((prev) => prev || 'signin');
    }
  }, [initialError]);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const resetMessages = () => {
    setLoginError('');
    setSignupError('');
    setOtpError('');
    setForgotError('');
    setResetError('');
    setInfoMessage('');
    setNeedsVerificationEmail('');
    if (onClearError) onClearError();
  };

  const openModal = (mode) => {
    resetMessages();
    setShowPassword(false);
    setModalMode(mode);
  };

  // Submit Sign In
  const handleSignInSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    const email = loginEmail.trim().toLowerCase();
    if (!email || !loginPassword) {
      setLoginError('Please enter both your college email and password.');
      return;
    }

    const collegeCheck = parseCollegeEmail(email);
    if (!collegeCheck.isAllowed) {
      setLoginError(collegeCheck.reason || 'Only valid @sode-edu.in accounts are permitted.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password: loginPassword
      });
      if (error) {
        if (error.message?.toLowerCase().includes('email not confirmed')) {
          setNeedsVerificationEmail(email);
          setLoginError('Please verify your email address before signing in.');
        } else {
          setLoginError(error.message || 'Unable to sign in.');
        }
      }
    } catch (err) {
      setLoginError(err?.message || 'Unexpected error during sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Submit Sign Up
  const handleSignUpSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    const name = signupName.trim();
    const email = signupEmail.trim().toLowerCase();

    if (!name || !email || !signupPassword) {
      setSignupError('All fields are required.');
      return;
    }

    const collegeCheck = parseCollegeEmail(email);
    if (!collegeCheck.isAllowed) {
      setSignupError(collegeCheck.reason || 'Only @sode-edu.in college email addresses are permitted.');
      return;
    }

    if (signupPassword.length < 6) {
      setSignupError('Password must be at least 6 characters.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password: signupPassword,
        options: {
          data: {
            full_name: name
          },
          emailRedirectTo: window.location.origin
        }
      });

      if (error) {
        setSignupError(error.message || 'Unable to create account.');
        return;
      }

      if (data?.user && !data?.session) {
        setOtpEmail(email);
        setOtpCode('');
        setOtpError('');
        setResendCooldown(60);
        setInfoMessage(`A 6-digit verification code has been sent to ${email}.`);
        setModalMode('verify-otp');
      }
    } catch (err) {
      setSignupError(err?.message || 'Unexpected error during registration.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Verify 6-digit Signup OTP
  const handleVerifyOtpSubmit = async (e) => {
    e.preventDefault();
    setOtpError('');
    setInfoMessage('');

    const token = otpCode.replace(/\D/g, '').slice(0, 6);
    if (token.length !== 6) {
      setOtpError('Please enter the 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: otpEmail,
        token,
        type: 'signup'
      });

      if (error) {
        const msg = error.message?.toLowerCase() || '';
        if (msg.includes('expired')) {
          setOtpError('This OTP has expired. Please request a new 6-digit code.');
        } else if (msg.includes('invalid') || msg.includes('token')) {
          setOtpError('Invalid 6-digit OTP. Please check your email and try again.');
        } else {
          setOtpError(error.message || 'Failed to verify OTP.');
        }
      }
    } catch (err) {
      setOtpError(err?.message || 'Unexpected error verifying OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Resend Signup OTP with Cooldown
  const handleResendOtp = async (overrideEmail) => {
    const targetEmail = (overrideEmail || otpEmail || needsVerificationEmail || loginEmail || signupEmail).trim().toLowerCase();
    if (!targetEmail || resendCooldown > 0) return;

    setOtpError('');
    setLoginError('');
    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: targetEmail
      });
      if (error) {
        setOtpError(error.message || 'Failed to resend OTP.');
      } else {
        setOtpEmail(targetEmail);
        setResendCooldown(60);
        setInfoMessage(`A new 6-digit code has been sent to ${targetEmail}.`);
      }
    } catch (err) {
      setOtpError(err?.message || 'Failed to resend OTP.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Forgot Password
  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    const email = forgotEmail.trim().toLowerCase();
    if (!email) {
      setForgotError('Please enter your @sode-edu.in email address.');
      return;
    }

    const collegeCheck = parseCollegeEmail(email);
    if (!collegeCheck.isAllowed) {
      setForgotError(collegeCheck.reason || 'Only @sode-edu.in college email addresses are permitted.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: window.location.origin
      });
      if (error) {
        setForgotError(error.message || 'Failed to send password reset email.');
      } else {
        setInfoMessage(`Password reset link sent to ${email}. Check your inbox.`);
      }
    } catch (err) {
      setForgotError(err?.message || 'Unexpected error requesting password reset.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset Password (after recovery link)
  const handleResetPasswordSubmit = async (e) => {
    e.preventDefault();
    resetMessages();

    if (!newPassword || newPassword.length < 6) {
      setResetError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setResetError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const { error } = await supabase.auth.updateUser({
        password: newPassword
      });
      if (error) {
        setResetError(error.message || 'Failed to update password.');
      } else if (onPasswordResetComplete) {
        onPasswordResetComplete();
      }
    } catch (err) {
      setResetError(err?.message || 'Unexpected error updating password.');
    } finally {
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
            {/* Create Account Button */}
            <button
              type="button"
              className="btn-auth-create"
              onClick={() => openModal('signup')}
            >
              Create campus account
            </button>

            <p className="auth-terms-disclaimer">
              By signing up, you agree to the <a href="#">Terms of Service</a> and <a href="#">Privacy Policy</a>, including <a href="#">Cookie Use</a>.
            </p>

            {/* Already have an account */}
            <div className="auth-signin-block">
              <h3 className="auth-signin-title">Already have an account?</h3>
              <button
                type="button"
                className="btn-auth-signin"
                onClick={() => openModal('signin')}
              >
                Sign in
              </button>
            </div>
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

      {/* AUTHENTICATION MODAL (SIGN IN / SIGN UP / FORGOT / RESET) */}
      {modalMode && (
        <div
          className="auth-modal-overlay"
          onClick={() => {
            if (modalMode !== 'reset') setModalMode(null);
          }}
        >
          <div className="auth-modal-card" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="auth-modal-header">
              {modalMode !== 'reset' ? (
                <button
                  type="button"
                  className="auth-modal-close"
                  onClick={() => setModalMode(null)}
                  aria-label="Close"
                >
                  <IconClose style={{ width: 20, height: 20 }} />
                </button>
              ) : (
                <div style={{ width: 32 }} />
              )}
              <XLogo style={{ width: 30, height: 30 }} />
              <div style={{ width: 32 }} />
            </div>

            <div className="auth-modal-body">
              {(modalMode === 'signin' || modalMode === 'signup') && (
                <div className="auth-modal-tabs" role="tablist" aria-label="Authentication mode">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalMode === 'signin'}
                    className={`auth-modal-tab ${modalMode === 'signin' ? 'active' : ''}`}
                    onClick={() => openModal('signin')}
                  >
                    Sign in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={modalMode === 'signup'}
                    className={`auth-modal-tab ${modalMode === 'signup' ? 'active' : ''}`}
                    onClick={() => openModal('signup')}
                  >
                    Create account
                  </button>
                </div>
              )}

              {modalMode === 'signin' && (
                <form onSubmit={handleSignInSubmit} className="auth-form">
                  <h2 className="auth-modal-title">Sign in to Campus Hub</h2>
                  <p className="auth-modal-subtitle">Use your @sode-edu.in campus account.</p>

                  {loginError && <div className="auth-error-banner">{loginError}</div>}
                  {infoMessage && <div className="auth-info-banner">{infoMessage}</div>}

                  <div className="auth-input-group">
                    <label className="auth-input-label" htmlFor="signin-email">College Email</label>
                    <input
                      id="signin-email"
                      type="email"
                      className="auth-text-input"
                      placeholder="name@sode-edu.in"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      autoFocus
                      required
                    />
                  </div>

                  <div className="auth-input-group">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="auth-input-label" htmlFor="signin-password">Password</label>
                      <button
                        type="button"
                        className="auth-switch-link"
                        onClick={() => openModal('forgot')}
                        style={{ fontSize: 12 }}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="signin-password"
                        type={showPassword ? 'text' : 'password'}
                        className="auth-text-input"
                        style={{ paddingRight: 56 }}
                        placeholder="Enter your password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="auth-show-pass-btn"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="btn-auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Signing in...' : 'Sign In'}
                  </button>

                  {needsVerificationEmail && (
                    <button
                      type="button"
                      className="btn-auth-signin"
                      style={{ width: '100%', marginTop: 10 }}
                      onClick={() => {
                        const target = needsVerificationEmail;
                        setOtpEmail(target);
                        setOtpCode('');
                        setOtpError('');
                        setModalMode('verify-otp');
                        if (resendCooldown === 0) {
                          handleResendOtp(target);
                        }
                      }}
                      disabled={isSubmitting}
                    >
                      Verify with 6-digit OTP
                    </button>
                  )}

                  <div className="auth-modal-bottom-links">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Don't have an account?{' '}
                      <button
                        type="button"
                        className="auth-switch-link"
                        onClick={() => openModal('signup')}
                      >
                        Sign up
                      </button>
                    </span>
                  </div>
                </form>
              )}

              {modalMode === 'signup' && (
                <form onSubmit={handleSignUpSubmit} className="auth-form">
                  <h2 className="auth-modal-title">Create your campus account</h2>
                  <p className="auth-modal-subtitle">Register with your @sode-edu.in email address.</p>

                  {signupError && <div className="auth-error-banner">{signupError}</div>}
                  {infoMessage && <div className="auth-info-banner">{infoMessage}</div>}

                  <div className="auth-input-group">
                    <label className="auth-input-label" htmlFor="signup-name">Full Name</label>
                    <input
                      id="signup-name"
                      type="text"
                      className="auth-text-input"
                      placeholder="Enter your full name"
                      value={signupName}
                      onChange={(e) => setSignupName(e.target.value)}
                      required
                      autoFocus
                    />
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-input-label" htmlFor="signup-email">College Email</label>
                    <input
                      id="signup-email"
                      type="email"
                      className="auth-text-input"
                      placeholder="name@sode-edu.in"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      required
                    />
                  </div>

                  <div className="auth-input-group">
                    <label className="auth-input-label" htmlFor="signup-password">Password</label>
                    <div style={{ position: 'relative' }}>
                      <input
                        id="signup-password"
                        type={showPassword ? 'text' : 'password'}
                        className="auth-text-input"
                        style={{ paddingRight: 56 }}
                        placeholder="Minimum 6 characters"
                        value={signupPassword}
                        onChange={(e) => setSignupPassword(e.target.value)}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="auth-show-pass-btn"
                      >
                        {showPassword ? 'Hide' : 'Show'}
                      </button>
                    </div>
                  </div>

                  <button type="submit" className="btn-auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Creating account...' : 'Complete Registration'}
                  </button>

                  <div className="auth-modal-bottom-links">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Already have an account?{' '}
                      <button
                        type="button"
                        className="auth-switch-link"
                        onClick={() => openModal('signin')}
                      >
                        Sign in
                      </button>
                    </span>
                  </div>
                </form>
              )}

              {modalMode === 'verify-otp' && (
                <form onSubmit={handleVerifyOtpSubmit} className="auth-form">
                  <h2 className="auth-modal-title">Verify your college email</h2>
                  <p className="auth-modal-subtitle">
                    Enter the 6-digit code sent to <strong>{otpEmail}</strong>.
                  </p>

                  {otpError && <div className="auth-error-banner">{otpError}</div>}
                  {infoMessage && <div className="auth-info-banner">{infoMessage}</div>}

                  <div className="auth-input-group">
                    <label className="auth-input-label" htmlFor="signup-otp">6-Digit Verification Code</label>
                    <input
                      id="signup-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      className="auth-text-input"
                      placeholder="••••••"
                      value={otpCode}
                      onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      style={{ textAlign: 'center', letterSpacing: 10, fontSize: 22, fontWeight: 700 }}
                      autoFocus
                      required
                    />
                  </div>

                  <button type="submit" className="btn-auth-submit" disabled={isSubmitting || otpCode.length !== 6}>
                    {isSubmitting ? 'Verifying...' : 'Verify & Enter Diffusion'}
                  </button>

                  <button
                    type="button"
                    className="btn-auth-signin"
                    style={{ width: '100%', marginTop: 10 }}
                    onClick={() => handleResendOtp()}
                    disabled={isSubmitting || resendCooldown > 0}
                  >
                    {resendCooldown > 0 ? `Resend OTP (${resendCooldown}s)` : 'Resend OTP'}
                  </button>

                  <div className="auth-modal-bottom-links">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Wrong email?{' '}
                      <button
                        type="button"
                        className="auth-switch-link"
                        onClick={() => openModal('signup')}
                      >
                        Back to Sign up
                      </button>
                    </span>
                  </div>
                </form>
              )}

              {modalMode === 'forgot' && (
                <form onSubmit={handleForgotSubmit} className="auth-form">
                  <h2 className="auth-modal-title">Reset your password</h2>

                  {forgotError && <div className="auth-error-banner">{forgotError}</div>}
                  {infoMessage && (
                    <div
                      className="auth-error-banner"
                      style={{ background: 'rgba(29, 155, 240, 0.14)', borderColor: 'rgba(29, 155, 240, 0.4)', color: 'var(--text-primary)' }}
                    >
                      {infoMessage}
                    </div>
                  )}

                  <div className="auth-input-group">
                    <input
                      type="email"
                      className="auth-text-input"
                      placeholder="College Email (@sode-edu.in)"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      autoFocus
                      required
                    />
                  </div>

                  <button type="submit" className="btn-auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Sending link...' : 'Send Reset Link'}
                  </button>

                  <div className="auth-modal-bottom-links">
                    <span style={{ color: 'var(--text-secondary)' }}>
                      Remembered your password?{' '}
                      <button
                        type="button"
                        className="auth-switch-link"
                        onClick={() => openModal('signin')}
                      >
                        Sign in
                      </button>
                    </span>
                  </div>
                </form>
              )}

              {modalMode === 'reset' && (
                <form onSubmit={handleResetPasswordSubmit} className="auth-form">
                  <h2 className="auth-modal-title">Set a new password</h2>

                  {resetError && <div className="auth-error-banner">{resetError}</div>}

                  <div className="auth-input-group" style={{ position: 'relative' }}>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="auth-text-input"
                      placeholder="New Password (min. 6 characters)"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="auth-show-pass-btn"
                    >
                      {showPassword ? 'Hide' : 'Show'}
                    </button>
                  </div>

                  <div className="auth-input-group">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      className="auth-text-input"
                      placeholder="Confirm New Password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                    />
                  </div>

                  <button type="submit" className="btn-auth-submit" disabled={isSubmitting}>
                    {isSubmitting ? 'Updating password...' : 'Update Password'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
