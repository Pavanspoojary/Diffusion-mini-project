import React, { useEffect, useState } from 'react';
import { checkoutSchedule } from '../utils/eventTimeline';
import { IconClock, IconClose } from './Icons';

const clock = new Intl.DateTimeFormat('en-US', {
  hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata'
});

export default function CheckoutReminder({ events, student, onCheckout }) {
  const [now, setNow] = useState(Date.now);
  const [dismissed, setDismissed] = useState({});
  const { due, next } = checkoutSchedule(events, student.usn, Math.max(now, Date.now()));

  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = Number.isFinite(next)
      ? setTimeout(refresh, Math.min(next - Date.now(), 2147483647)) : null;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [next, now]);

  const keyFor = item => `checkout:${student.id}:${item.event.id}:${item.until}`;
  const reminder = due.find(item => {
    const key = keyFor(item);
    if (dismissed[key] === item.stage) return false;
    try { return localStorage.getItem(key) !== String(item.stage); }
    catch { return true; }
  });
  if (!reminder) return null;

  const { event, until, stage } = reminder;
  function dismiss() {
    const key = keyFor(reminder);
    setDismissed(prev => ({ ...prev, [key]: stage }));
    try { localStorage.setItem(key, String(stage)); } catch {}
  }

  return (
    <aside className="checkout-reminder" aria-label="Checkout reminder">
      <div className="checkout-summary" aria-live="polite" aria-atomic="true">
        <IconClock className="checkout-clock" />
        <div>
          <h2>Don’t forget to check out</h2>
          <p>{event.title} · Check out by {clock.format(until)} IST</p>
        </div>
        <button aria-label="Dismiss reminder" onClick={dismiss}><IconClose /></button>
      </div>
      <div className="checkout-actions">
        <button onClick={dismiss}>Later</button>
        <button onClick={() => { dismiss(); onCheckout(event); }}>Check out</button>
      </div>
    </aside>
  );
}
