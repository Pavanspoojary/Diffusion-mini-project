import React from 'react';

export default function CampusMenuButton({ onOpen }) {
  if (!onOpen) return null;
  return (
    <button type="button" className="campus-header-brand mobile-only" aria-label="Open campus menu" onClick={() => onOpen(true)}>
      <span className="campus-header-crest">
        <img src="/smvitm-logo.png" alt="" className="smvitm-brand-logo" />
      </span>
    </button>
  );
}
