import React, { useEffect, useRef, useState } from 'react';
import { SCHOOL_INFO } from '../data/schoolData';

const QUICK_TOPICS = [
  {
    label: 'Info Pendaftaran SPMB',
    message: 'Assalamu\'alaikum Ibu Susmiah, saya ingin menanyakan informasi pendaftaran SPMB di KB Ar-Rahman.',
  },
  {
    label: 'Jadwal & Kegiatan',
    message: 'Assalamu\'alaikum Ibu Susmiah, saya ingin menanyakan jadwal belajar dan kegiatan anak di KB Ar-Rahman.',
  },
  {
    label: 'Kunjungan ke Sekolah',
    message: 'Assalamu\'alaikum Ibu Susmiah, kapan waktu yang tepat untuk berkunjung ke KB Ar-Rahman?',
  },
];

export function WhatsAppWidget() {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(QUICK_TOPICS[0].message);
  const rootRef = useRef<HTMLDivElement>(null);
  const fabRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        fabRef.current?.focus();
      }
    };
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onPointerDown);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onPointerDown);
    };
  }, [open]);

  const trimmed = message.trim() || QUICK_TOPICS[0].message;
  const waHref = `${SCHOOL_INFO.kontakWaUrl}?text=${encodeURIComponent(trimmed)}`;

  return (
    <div ref={rootRef} className="ar-wa-widget no-print">
      <div
        id="wa-chat-popup"
        className={`ar-wa-popup ${open ? 'is-open' : ''}`}
        role="dialog"
        aria-modal="false"
        aria-hidden={!open}
        aria-labelledby="wa-popup-title"
      >
        <div className="ar-wa-popup-head">
          <div className="ar-wa-popup-avatar">
            <img
              src="/images/logo-kb-arrahman.png"
              alt="Logo KB Ar-Rahman"
              width={640}
              height={422}
            />
            <span className="ar-wa-online-dot" aria-hidden="true" />
          </div>
          <div className="ar-wa-popup-who">
            <strong id="wa-popup-title">Ibu {SCHOOL_INFO.kontakNama}</strong>
            <span className="num-tabular">
              Admin {SCHOOL_INFO.nama} ·{' '}
              <span className="nowrap">{SCHOOL_INFO.kontakTelepon}</span>
            </span>
          </div>
          <button
            type="button"
            className="ar-wa-popup-close"
            aria-label="Tutup jendela chat WhatsApp"
            tabIndex={open ? 0 : -1}
            onClick={() => {
              setOpen(false);
              fabRef.current?.focus();
            }}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M6 6L18 18M18 6L6 18"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="ar-wa-popup-body">
          <div className="ar-wa-bubble">
            <p>
              Assalamu&apos;alaikum! Ada yang bisa kami bantu seputar pendaftaran SPMB atau info{' '}
              {SCHOOL_INFO.nama}?
            </p>
            <span className="ar-wa-bubble-meta num-tabular">
              {SCHOOL_INFO.jadwalHari} · {SCHOOL_INFO.jadwalJam}
            </span>
          </div>

          <div className="ar-wa-topics" role="group" aria-label="Pilih topik pertanyaan cepat">
            {QUICK_TOPICS.map((topic) => (
              <button
                key={topic.label}
                type="button"
                className={`ar-wa-topic-chip ${message === topic.message ? 'is-selected' : ''}`}
                tabIndex={open ? 0 : -1}
                onClick={() => setMessage(topic.message)}
              >
                {topic.label}
              </button>
            ))}
          </div>

          <label htmlFor="wa-custom-msg" className="sr-only">
            Tulis pesan WhatsApp
          </label>
          <textarea
            id="wa-custom-msg"
            className="ar-wa-msg-input"
            rows={3}
            value={message}
            tabIndex={open ? 0 : -1}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Tulis pertanyaan Anda di sini..."
          />
        </div>

        <div className="ar-wa-popup-foot">
          <a
            href={waHref}
            target="_blank"
            rel="noopener noreferrer"
            className="ar-wa-send-btn"
            tabIndex={open ? 0 : -1}
          >
            <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path
                d="M12 2.5A9.5 9.5 0 0 0 3.7 16.7L2.5 21.5l4.9-1.2A9.5 9.5 0 1 0 12 2.5Z"
                fill="currentColor"
                opacity="0.22"
              />
              <path
                d="M20.5 11.8a8.6 8.6 0 0 1-12.7 7.6L3.5 20.5l1.2-4.1A8.6 8.6 0 1 1 20.5 11.8Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinejoin="round"
              />
              <path
                d="M9.4 8.7c-.2-.4-.4-.4-.6-.4h-.5c-.2 0-.5.1-.7.4-.2.2-.9.9-.9 2.2s.9 2.5 1 2.7c.1.2 1.8 2.8 4.4 3.8 2.1.8 2.6.7 3 .6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2-.1-.1-.2-.2-.5-.3l-1.5-.7c-.2-.1-.4-.1-.5.1-.1.2-.6.7-.7.9-.1.1-.3.2-.5.1-.3-.1-1.1-.4-2.1-1.3-.8-.7-1.3-1.6-1.4-1.8-.1-.2 0-.4.1-.5l.4-.4c.1-.2.2-.3.2-.5 0-.2 0-.3-.1-.4l-.6-1.5Z"
                fill="currentColor"
              />
            </svg>
            <span>Mulai Chat di WhatsApp</span>
          </a>
        </div>
      </div>

      <button
        ref={fabRef}
        type="button"
        className={`ar-wa-fab ${open ? 'is-open' : ''}`}
        aria-label={
          open
            ? 'Tutup popup WhatsApp'
            : `Chat WhatsApp dengan Ibu ${SCHOOL_INFO.kontakNama} (${SCHOOL_INFO.kontakTelepon})`
        }
        aria-expanded={open}
        aria-controls="wa-chat-popup"
        onClick={() => setOpen((prev) => !prev)}
      >
        <span className="ar-wa-fab-icon ar-wa-fab-icon--wa" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M16.01 4C9.4 4 4.02 9.37 4.02 15.98c0 2.11.55 4.17 1.6 5.99L4 28l6.21-1.63a11.95 11.95 0 0 0 5.8 1.49h.01c6.61 0 11.98-5.37 11.98-11.98A11.97 11.97 0 0 0 16.01 4Zm6.99 16.92c-.29.83-1.71 1.59-2.37 1.69-.61.09-1.38.13-2.22-.14-.51-.16-1.17-.38-2.01-.75-3.54-1.53-5.85-5.09-6.03-5.33-.18-.24-1.44-1.91-1.44-3.65 0-1.74.91-2.59 1.24-2.95.32-.35.71-.44.94-.44.24 0 .47 0 .68.01.22.01.51-.08.8.61.29.71 1.01 2.45 1.09 2.63.09.18.15.38.03.62-.12.24-.18.38-.35.59-.18.21-.37.46-.53.62-.18.18-.36.37-.15.72.21.35.92 1.52 1.98 2.46 1.36 1.21 2.51 1.59 2.86 1.77.35.18.56.15.77-.09.21-.24.89-1.03 1.12-1.39.24-.35.47-.29.8-.18.32.12 2.07.98 2.42 1.15.35.18.59.27.68.41.09.15.09.86-.21 1.69Z"
              fill="#ffffff"
            />
          </svg>
        </span>
        <span className="ar-wa-fab-icon ar-wa-fab-icon--close" aria-hidden="true">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
            <path
              d="M6 6L18 18M18 6L6 18"
              stroke="#ffffff"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="ar-wa-fab-badge" aria-hidden="true" />
      </button>
    </div>
  );
}
