import React from 'react';

export default function RouteLoadingSkeleton() {
  return (
    <div className="route-skeleton-wrap" aria-busy="true" aria-label="Loading view">
      <div className="route-skeleton-header">
        <div className="skeleton-pill skeleton-pill-lg" />
        <div className="skeleton-pill skeleton-pill-circle" />
      </div>
      <div className="route-skeleton-list">
        {[0, 1, 2].map((idx) => (
          <div key={idx} className="skeleton-card" style={{ animationDelay: `${idx * 70}ms` }}>
            <div className="skeleton-card-top">
              <div className="skeleton-avatar" />
              <div className="skeleton-meta">
                <div className="skeleton-line skeleton-line-title" />
                <div className="skeleton-line skeleton-line-sub" />
              </div>
            </div>
            <div className="skeleton-line skeleton-line-body" />
            <div className="skeleton-line skeleton-line-short" />
          </div>
        ))}
      </div>
    </div>
  );
}
