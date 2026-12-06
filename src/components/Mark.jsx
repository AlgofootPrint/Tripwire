import React from "react";

/** Tripwire mark: a price wick striking the red wire. */
export function Mark({ size = 28, className = "" }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect width="32" height="32" rx="8" fill="#101216" />
      <path d="M3.5 19.5h25" stroke="#ff5a36" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M5 9.5l5.5 3 4-4.5 4.2 11.5 3-6 5.3 1.5" fill="none" stroke="#eceef1" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="18.7" cy="19.5" r="2.6" fill="#ff5a36" stroke="#101216" strokeWidth="1.2" />
    </svg>
  );
}
