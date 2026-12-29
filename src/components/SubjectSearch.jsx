import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import subjects from '../data/vtuSubjects.json';

// VTU engineering 2022/2025 and MBA 2022/2024/2026. Only SMVITM programmes and shared courses.
// https://vtu.ac.in/en/b-e-scheme-syllabus/ and https://vtu.ac.in/pg-scheme-syllabus/
const catalogue = Object.entries(subjects).map(([code, name]) => ({
  code, name,
  semester: Number(code.match(/[A-Z](\d)/)[1]),
  scheme: code.startsWith('1B') ? 2025 : code.startsWith('3MBA') ? 2026 : code.startsWith('MBA') ? 2024 : 2022
}));

export default function SubjectSearch({ subject, onChange }) {
  const id = useId();
  const [field, setField] = useState(null);
  const [active, setActive] = useState(-1);
  const query = field && subject[field].trim().toLowerCase();
  const results = useRef(null);
  const matches = query ? catalogue
    .filter(item => item[field].toLowerCase().includes(query))
    .sort((a, b) => a[field].toLowerCase().indexOf(query) - b[field].toLowerCase().indexOf(query)) : [];

  useLayoutEffect(() => {
    results.current?.scrollIntoView({ block: 'nearest' });
  }, [query, field]);

  const choose = item => {
    onChange({ code: item.code, name: item.name, semester: item.semester });
    setField(null);
  };

  function navigate(e) {
    if (!matches.length) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      setField(null);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(matches[Math.max(active, 0)]);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = e.key === 'ArrowDown' ? (active + 1) % matches.length : active <= 0 ? matches.length - 1 : active - 1;
      setActive(next);
      document.getElementById(id + next)?.scrollIntoView({ block: 'nearest' });
    }
  }

  return (
    <div onBlur={() => setField(null)}>
      <div className="li-edit-grid-2">
        {['code', 'name'].map(key => (
          <input
            key={key}
            role="combobox"
            aria-label={key === 'code' ? 'Subject code' : 'Subject name'}
            placeholder={key === 'code' ? 'Code, e.g. BAD601' : 'Subject name'}
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={field === key && !!matches.length}
            aria-controls={field === key && matches.length ? id : undefined}
            aria-activedescendant={field === key && matches[active] ? id + active : undefined}
            value={subject[key]}
            onKeyDown={navigate}
            onChange={e => {
              setField(key);
              setActive(-1);
              onChange({ [key]: e.target.value });
            }}
          />
        ))}
      </div>
      {query && (
        <div ref={results} key={query} className="subject-results" role="listbox" id={id} aria-label="VTU subjects">
          {matches.length === 0 && <small>No VTU match. You can enter the subject manually.</small>}
          {matches.map((item, i) => (
            <div key={item.code} id={id + i} role="option" aria-selected={active === i}
              onMouseDown={e => e.preventDefault()} onClick={() => choose(item)}>
              <strong>{item.code}</strong> {item.name}
              <small>VTU {item.scheme} · Semester {item.semester}</small>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
