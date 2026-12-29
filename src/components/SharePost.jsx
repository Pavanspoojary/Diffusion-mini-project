import React, { useEffect, useRef, useState } from 'react';
import { sanitizeHref } from '../utils/urlUtils';
import { IconClose, IconWhatsApp } from './Icons';
import { bannerFile, shareUrlFor, whatsappMessage } from '../utils/noticeShare';

export default function SharePost({ item, onClose }) {
  const dialog = useRef(null);
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState('');
  const [manual, setManual] = useState(false);
  const [failed, setFailed] = useState(false);
  const image = ['video', 'document'].includes(item.mediaKind) ? null : sanitizeHref(item.media, { allowDataMedia: true });
  const url = shareUrlFor(item, window.location.origin);
  const message = whatsappMessage(item, url);
  const [headline, ...lines] = message.slice(0, -url.length).trimEnd().split('\n');
  const payload = file && { files: [file], text: message };
  const canAttach = !manual && payload && navigator.share && navigator.canShare?.(payload);
  const loading = image && !file && !failed;

  useEffect(() => {
    dialog.current.showModal();
    if (!image) return;
    const controller = new AbortController();
    bannerFile(image, controller.signal).then(setFile).catch(() => {
      if (!controller.signal.aborted) setFailed(true);
    });
    return () => controller.abort();
  }, [image]);

  async function copy(text, label) {
    try {
      await navigator.clipboard.writeText(text);
      setStatus(label + ' copied');
    } catch {
      setStatus('Could not copy. Select the message above to copy it manually.');
    }
  }

  async function share() {
    try {
      await navigator.share(canAttach ? payload : { text: message });
      if (!canAttach) onClose();
    } catch (error) {
      if (error.name === 'AbortError') return;
      if (canAttach) setManual(true);
      setStatus('Sharing failed. You can copy the message instead.');
    }
  }

  function download() {
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }

  return (
    <dialog ref={dialog} className="share-post" aria-labelledby="share-heading" onCancel={onClose}
      onClick={e => { if (e.target === dialog.current) onClose(); }}>
      <div className="share-post-content">
        <div className="share-post-row">
          <h2 id="share-heading">{item.isSavedEvent || item.category === 'Events' ? 'Share event' : 'Share notice'}</h2>
          <button className="modal-close-btn" onClick={onClose} aria-label="Close"><IconClose /></button>
        </div>
        <div className="share-post-preview">
          {image && <img src={image} alt="Attached banner" />}
          <strong>{headline.slice(1, -1)}</strong>
          {lines.slice(1).map((line, index) => {
            const label = item.event && line.match(/^\*([^*]+:)\* /);
            return <div key={index}>{label ? <><b>{label[1]}</b> {line.slice(label[0].length)}</> : line || <br />}</div>;
          })}
          <a href={url}>{url}</a>
        </div>
        {image && !loading && <p className="confirm-modal-desc">
          {canAttach ? 'Select WhatsApp next. If the caption is missing, use Copy message.'
            : failed ? 'Image unavailable for sharing. The link opens the original post.'
            : 'Download the image, then attach it to your WhatsApp message.'}
        </p>}
        {failed && <a href={image} target="_blank" rel="noopener noreferrer" className="btn-confirm-cancel">Open image to save</a>}
        {file && !canAttach && <button className="btn-confirm-cancel" onClick={download}>Download image</button>}
        {loading ? <button disabled className="li-post-btn">Preparing image…</button> : canAttach ? (
          <button className="li-post-btn" onClick={share}><IconWhatsApp /> Share with image</button>
        ) : (
          <a className="li-post-btn" href={`https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
            <IconWhatsApp /> Open WhatsApp{image && ' • text only'}
          </a>
        )}
        <div className="share-post-row">
          <button onClick={() => copy(url, 'Link')}>Copy link</button>
          <button onClick={() => copy(message, 'Message')}>Copy message</button>
          {navigator.share && !loading && !canAttach && <button onClick={share}>Other apps</button>}
        </div>
        {item.text && <button className="share-original" onClick={() => copy(item.text, 'Original text')}>Copy original text</button>}
        {status && <p role="status" className="confirm-modal-desc">{status}</p>}
      </div>
    </dialog>
  );
}
