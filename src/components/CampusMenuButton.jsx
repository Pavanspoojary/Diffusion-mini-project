import React from 'react';

export default function CampusMenuButton({ onOpen }) {
  if (!onOpen) return null;
  return (
    <button type="button" className="campus-header-brand mobile-only" aria-label="Open campus menu" onClick={() => onOpen(true)}>
      <span className="campus-header-crest">
        <img
          src="/smvitm-logo.png"
          alt=""
          width={28}
          height={28}
          loading="eager"
          decoding="async"
          fetchPriority="high"
          className="smvitm-brand-logo"
        />
      </span>
    </button>
  );
}
