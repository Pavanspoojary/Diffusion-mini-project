import React, { useState, useEffect, useRef } from 'react';
import { IconClose, IconMedia, IconMapPin, IconQR, IconExternal, IconCalendar, IconClock, IconPlus, IconLink } from './Icons';
import { registrationLink } from '../utils/urlUtils';
import { SMVITM_CAMPUS_LABEL, SMVITM_MAPS_URL } from '../utils/campusLocation';
import './CreateEventModal.css';

const formatDate = value => new Date(value + 'T12:00:00').toLocaleDateString('en-US', {
  month: 'short', day: 'numeric', year: 'numeric'
});
const formatTime = value => new Date('2000-01-01T' + value).toLocaleTimeString('en-US', {
  hour: 'numeric', minute: '2-digit'
});

export default function CreateEventModal({ onClose, currentUser, onCreateEvent }) {
  const dialogRef = useRef(null);
  const posterInputRef = useRef(null);
  const [type, setType] = useState('internal');
  const [date, setDate] = useState('');
  const [deadline, setDeadline] = useState('');
  const [endDate, setEndDate] = useState('');
  const [multi, setMulti] = useState(false);
  const [allDay, setAllDay] = useState(false);
  const [poster, setPoster] = useState('');
  const [banner, setBanner] = useState('');
  const [reading, setReading] = useState(false);
  const [error, setError] = useState('');
  const campus = type === 'internal';

  useEffect(() => { dialogRef.current.showModal(); }, []);

  function handleSubmit(e) {
    e.preventDefault();
    if (currentUser.roleKey === 'student' || reading) return;
    const data = new FormData(e.currentTarget);
    const field = name => String(data.get(name) || '').trim();
    const end = field('endDate');
    const startTime = field('startTime');
    const endTime = field('endTime');
    const cutoff = field('cutoff');
    const link = field('link');
    if (deadline === (end || date) && endTime && cutoff > endTime)
      return setError('Registration must close before the event ends.');
    if (!field('title')) return setError('Enter an event title.');
    if (link && !registrationLink(link)) return setError('Enter a valid registration website or form URL.');
    if ((!end || end === date) && endTime && endTime <= startTime)
      return setError('Choose a later end time or add an end date for an overnight event.');

    onCreateEvent({
      type, title: field('title'), organizer: field('organizer') || currentUser.name,
      date: end && end !== date ? formatDate(date) + ' – ' + formatDate(end) : formatDate(date),
      time: startTime ? [startTime, endTime].filter(Boolean).map(formatTime).join(' – ') : 'All day',
      venue: campus ? SMVITM_CAMPUS_LABEL : field('venue') || 'Venue TBA',
      locationUrl: campus ? SMVITM_MAPS_URL : null,
      deadline: deadline ? formatDate(deadline) + (cutoff ? ' ' + formatTime(cutoff) : '') : 'Registration open',
      description: field('description'), poster: poster || null, banner: banner || null,
      link: link || null
    });
    onClose();
  }

  return (
    <dialog ref={dialogRef} className="x-modal event-editor" aria-labelledby="event-heading" onClose={onClose}>
      <form onSubmit={handleSubmit} onInput={() => setError('')}>
        <header>
          <h2 id="event-heading"><IconCalendar />Create event</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog"><IconClose /></button>
        </header>
        <div className="event-fields">
          <div className="event-identity">
            <div>
              <input className="event-name" aria-label="Event title" required name="title" placeholder="Event title" />
              <label className="event-host">Hosted by
                <input name="organizer" defaultValue={currentUser.department || currentUser.name} />
              </label>
            </div>
            <div className="event-cover">
              <input
                type="file"
                ref={posterInputRef}
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    e.target.value = '';
                    setReading(true);
                    setError('');
                    const reader = new FileReader();
                    const failed = () => {
                      setReading(false);
                      setError('Could not read this poster. Choose another image.');
                    };
                    reader.onerror = failed;
                    reader.onload = (ev) => {
                      const dataUrl = ev.target.result;
                      const img = new Image();
                      img.onerror = failed;
                      img.onload = () => {
                        setPoster(dataUrl);
                        setReading(false);
                        try {
                          const canvas = document.createElement('canvas');
                          canvas.width = 1200;
                          canvas.height = 420;
                          const ctx = canvas.getContext('2d');
                          if (img.naturalHeight > img.naturalWidth) {
                            // Vertical poster: skip top logos (12%), slice the hero graphical title (32%)
                            const srcY = img.naturalHeight * 0.12;
                            const srcH = img.naturalHeight * 0.32;
                            ctx.drawImage(img, 0, srcY, img.naturalWidth, srcH, 0, 0, canvas.width, canvas.height);
                          } else {
                            // Already a landscape graphic
                            ctx.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight, 0, 0, canvas.width, canvas.height);
                          }
                          setBanner(canvas.toDataURL('image/jpeg', 0.92));
                        } catch {
                          setBanner(dataUrl);
                        }
                      };
                      img.src = dataUrl;
                    };
                    reader.readAsDataURL(file);
                  }
                }}
              />
              {poster ? (
                <div className="event-art">
                  <img src={poster} alt="Event poster" />
                  <button type="button" aria-label="Remove poster" onClick={() => { setPoster(''); setBanner(''); }}><IconClose /></button>
                </div>
              ) : (
                <button type="button" className="event-upload" disabled={reading} onClick={() => posterInputRef.current.click()}>
                  <IconMedia />{reading ? 'Reading image…' : 'Add poster'}
                </button>
              )}
            </div>
          </div>
          <div className="event-kind" role="group" aria-label="Event type">
            <button type="button" aria-pressed={campus} onClick={() => setType('internal')}><IconMapPin />On campus</button>
            <button type="button" aria-pressed={!campus} onClick={() => setType('external')}><IconExternal />External</button>
          </div>
          {campus ? <div className="event-location">
            <a href={SMVITM_MAPS_URL} target="_blank" rel="noopener noreferrer">{SMVITM_CAMPUS_LABEL} <IconExternal /></a>
            <small><IconQR />QR attendance</small>
          </div> : <label>Venue<input name="venue" placeholder="Location or online platform" /></label>}

          <div className="event-when">
            <strong><IconClock />Schedule <small>IST</small></strong>
            <label><input type="checkbox" checked={multi} onChange={e => { setMulti(e.target.checked); setEndDate(''); }} />Multi-day</label>
            <label><input type="checkbox" checked={allDay} onChange={e => setAllDay(e.target.checked)} />All day</label>
          </div>
          <div className="event-row">
            <label>{multi ? 'Start date' : 'Date'}<input required type="date" value={date} onChange={e => setDate(e.target.value)} /></label>
            {multi && <label>End date<input required name="endDate" type="date" min={date} value={endDate} onChange={e => setEndDate(e.target.value)} /></label>}
            {!multi && !allDay && <TimeFields />}
          </div>
          {multi && !allDay && <div className="event-row"><TimeFields /></div>}
          {campus && <small>Check-in opens at the start. Check-out stays open for 30 minutes after the event ends.</small>}
          <label className="event-registration">
            <strong><IconLink />Registration link <small>Optional</small></strong>
            <input name="link" type="url" placeholder="https://forms.gle/…" />
          </label>
          <details className="event-deadline">
            <summary><IconPlus />{deadline ? 'Registration closes ' + formatDate(deadline) : 'Set registration deadline'}</summary>
            <div className="event-row">
              <label>Registration deadline<input type="date" onInvalid={e => { e.target.closest('details').open = true; }} value={deadline} onChange={e => setDeadline(e.target.value)} max={endDate || date} /></label>
              <label>Closing time<input type="time" key={Boolean(deadline)} name="cutoff" disabled={!deadline} /></label>
            </div>
          </details>
          <label>Description<textarea name="description" rows={2} placeholder="Who can join, what to bring, and how to prepare" /></label>

        </div>
        <footer>
          {error ? <small role="alert">{error}</small> : <small>Posts to Events and Notices</small>}
          <button type="button" onClick={onClose}>Cancel</button>
          <button type="submit" disabled={reading}>Publish event</button>
        </footer>
      </form>
    </dialog>
  );
}

function TimeFields() {
  return <>
    <label>Starts<input required name="startTime" type="time" /></label>
    <label>Ends<input required name="endTime" type="time" /></label>
  </>;
}
