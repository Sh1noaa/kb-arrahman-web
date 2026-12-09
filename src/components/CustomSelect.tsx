import React, { useEffect, useRef, useState } from 'react';

export interface CustomSelectOption {
  value: string;
  label: string;
  note?: string;
  accentBg: string;
  accentColor: string;
  icon: React.ReactNode;
}

interface CustomSelectProps {
  id: string;
  labelId?: string;
  value: string;
  options: CustomSelectOption[];
  onChange: (value: string) => void;
  direction?: 'down' | 'up';
}

export function CustomSelect({
  id,
  labelId,
  value,
  options,
  onChange,
  direction = 'down',
}: CustomSelectProps) {
  const [open, setOpen] = useState(false);
  const [focusedIdx, setFocusedIdx] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const selected = options.find((o) => o.value === value) || options[0];

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  function handleTriggerKeyDown(e: React.KeyboardEvent<HTMLButtonElement>) {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        setFocusedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
        return;
      }
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setFocusedIdx((prev) => (prev + delta + options.length) % options.length);
    } else if ((e.key === 'Enter' || e.key === ' ') && open) {
      e.preventDefault();
      const picked = options[focusedIdx];
      if (picked) {
        onChange(picked.value);
        setOpen(false);
      }
    }
  }

  return (
    <div ref={rootRef} className={`kp-cselect ${open ? 'is-open' : ''} ${direction === 'up' ? 'is-up' : ''}`}>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className="kp-cselect-trigger"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId ? `${labelId} ${id}` : undefined}
        onClick={() => {
          setFocusedIdx(Math.max(0, options.findIndex((o) => o.value === value)));
          setOpen((prev) => !prev);
        }}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="kp-cselect-val">
          <span
            className="kp-cselect-badge"
            style={{ background: selected.accentBg, color: selected.accentColor }}
            aria-hidden="true"
          >
            {selected.icon}
          </span>
          <span className="kp-cselect-label">{selected.label}</span>
        </span>
        <svg
          className="kp-cselect-chevron"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 9L12 15L18 9"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <ul
          className="kp-cselect-menu"
          role="listbox"
          aria-labelledby={labelId}
        >
          {options.map((opt, idx) => {
            const isSelected = opt.value === value;
            const isFocused = idx === focusedIdx;
            return (
              <li
                key={opt.value}
                role="option"
                aria-selected={isSelected}
                className={`kp-cselect-opt ${isSelected ? 'is-selected' : ''} ${isFocused ? 'is-focused' : ''}`}
                onMouseEnter={() => setFocusedIdx(idx)}
                onClick={() => {
                  onChange(opt.value);
                  setOpen(false);
                  triggerRef.current?.focus();
                }}
              >
                <span
                  className="kp-cselect-badge"
                  style={{ background: opt.accentBg, color: opt.accentColor }}
                  aria-hidden="true"
                >
                  {opt.icon}
                </span>
                <span className="kp-cselect-opt-text">
                  <strong>{opt.label}</strong>
                  {opt.note && <small>{opt.note}</small>}
                </span>
                {isSelected && (
                  <span className="kp-cselect-check" aria-hidden="true">
                    <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                      <path
                        d="M3 8.5L6.5 12L13 4.5"
                        stroke="currentColor"
                        strokeWidth="2.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
