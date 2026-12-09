import React from 'react';

export function BrandWordmark({
  compact = false,
  showText = false,
  scrollText = false,
}: {
  variant?: 'light' | 'dark';
  compact?: boolean;
  showText?: boolean;
  scrollText?: boolean;
}) {
  return (
    <span className={`ar-logo-mark ${compact ? 'ar-logo-mark--compact' : ''}`}>
      <img
        src="/images/logo-kb-arrahman.png"
        alt="Logo KB Ar-Rahman"
        width={640}
        height={422}
        className="ar-logo-img"
      />
      {(showText || scrollText) && (
        <span className={`ar-logo-text ${scrollText ? 'ar-logo-text--scroll' : ''}`}>
          {scrollText ? 'KB-Arrahman' : 'KB Ar-Rahman'}
        </span>
      )}
    </span>
  );
}

export function HamburgerIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M4 7H20M4 12H20M4 17H20"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CheckMiniIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path
        d="M3 8.5L6.3 11.8L13 4.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function WhatsAppIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true">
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
  );
}
