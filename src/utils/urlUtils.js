/**
 * URL Utilities and Sanitization
 */

/**
 * Strips referral, tracking, and sharing parameters from Instagram URLs
 * (e.g. ?igsh=..., ?knvt=..., ?lqvp=..., ?dmpr=..., ?utm_source=...)
 * so opening them never triggers the "_<user> shared this with you" referral popup.
 *
 * @param {string} url - The URL to clean.
 * @returns {string} - Clean canonical URL.
 */
export function cleanInstagramUrl(url) {
  if (!url || typeof url !== 'string') return url;
  if (!url.includes('instagram.com')) return url;
  try {
    const parsed = new URL(url);
    parsed.search = '';
    parsed.hash = '';
    let pathname = parsed.pathname;
    if (!pathname.endsWith('/')) {
      pathname += '/';
    }
    return `https://${parsed.host}${pathname}`;
  } catch {
    return url.split('?')[0];
  }
}

/**
 * Validates and sanitizes external/link URLs to prevent javascript:/data: XSS injection.
 * Returns a safe href string or null if the URL protocol is unsafe.
 */
export function sanitizeHref(rawUrl, { allowDataMedia = false } = {}) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  if (allowDataMedia && trimmed.startsWith('blob:')) {
    return trimmed;
  }

  if (allowDataMedia && /^data:(image\/(png|jpeg|jpg|webp|gif)|video\/|application\/pdf);base64,/i.test(trimmed)) {
    return trimmed;
  }

  try {
    const candidate = /^[a-z][a-z0-9+.-]*:/i.test(trimmed) ? trimmed : `https://${trimmed}`;
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:' || parsed.protocol === 'mailto:' || parsed.protocol === 'tel:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

// Older event caches stored the shared placeholder form as an actual link.
export function registrationLink(value) {
  if (!value || value === 'https://docs.google.com/forms/d/e/1FAIpQLSfPzeFRunxDAwmcZNHQDBOziyT3qCQ327DA-4tWFjiGFsvDsg/viewform?usp=publish-editor') return null;
  try {
    const url = new URL(value);
    if (!['http:', 'https:'].includes(url.protocol) || /(^|\.)instagram\.com$/i.test(url.hostname)) return null;
    return value;
  } catch {
    return null;
  }
}
