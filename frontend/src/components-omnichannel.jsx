import React, { useState, useRef, useCallback, useMemo, useEffect } from "react";

/* ============================================================================
   SHARED ICONS (inline SVG helpers to avoid external icon deps)
   ============================================================================ */

const Icon = ({ d, size = 20, className = "" }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
  >
    <path d={d} />
  </svg>
);

const ICONS = {
  email: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6",
  sms: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  whatsapp: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
  phone: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z",
  search: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z",
  send: "M22 2L11 13 M22 2l-7 20-4-9-9-4 20-7z",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2 M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  tag: "M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z M7 7h.01",
  clock: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z M12 6v6l4 2",
  check: "M20 6L9 17l-5-5",
  x: "M18 6L6 18 M6 6l12 12",
  chevronDown: "M6 9l6 6 6-6",
  chevronRight: "M9 18l6-6-6-6",
  menu: "M3 12h18 M3 6h18 M3 18h18",
  plus: "M12 5v14 M5 12h14",
  trash: "M3 6h18 M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6 M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2",
  edit: "M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7 M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z",
  calendar: "M19 4H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2z M16 2v4 M8 2v4 M3 10h18",
  file: "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z M14 2v6h6",
  link: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  mic: "M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z M19 10v2a7 7 0 0 1-14 0v-2 M12 19v4 M8 23h8",
  volumeX: "M11 5L6 9H2v6h4l5 4V5z M23 9l-6 6 M17 9l6 6",
  phoneOff: "M10.68 13.31a16 16 0 0 0 3.41 2.6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.42 19.42 0 0 1-3.33-2.67m-2.67-3.34a19.79 19.79 0 0 1-3.07-8.63A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.8.37 1.58.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91 M23 1l-7 7",
  message: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  clipboard: "M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2 M15 2H9a1 1 0 0 0-1 1v2a1 1 0 0 0 1 1h6a1 1 0 0 0 1-1V3a1 1 0 0 0-1-1z",
  play: "M5 3l14 9-14 9V3z",
  pause: "M6 4h4v16H6zM14 4h4v16h-4z",
  eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  eyeOff: "M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24 M1 1l22 22",
  star: "M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z",
  settings: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z",
  arrowLeft: "M19 12H5 M12 19l-7-7 7-7",
  arrowRight: "M5 12h14 M12 5l7 7-7 7",
  moreHorizontal: "M6 12h.01 M12 12h.01 M18 12h.01",
  filter: "M22 3H2l8.09 9.61L2 21h4l4.5-5L16 21h6l-8-9.61z",
  dollar: "M12 1v22 M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6",
  activity: "M22 12h-4l-3 9L9 3l-3 9H2",
  users: "M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2 M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M23 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
  briefcase: "M20 7H4a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2z M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M14 14h7v7h-7z M3 14h7v7H3z",
  list: "M8 6h13 M8 12h13 M8 18h13 M3 6h.01 M3 12h.01 M3 18h.01",
  home: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",
  target: "M12 22s-8-4.5-8-11.8A8 8 0 0 1 12 2a8 8 0 0 1 8 8.2c0 7.3-8 11.8-8 11.8z M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0 8z",
  zap: "M13 2L3 14h9l-1 8 10-12h-9l1-8z",
  heart: "M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z",
  smile: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M8 14s1.5 2 4 2 4-2 4-2 M9 9h.01 M15 9h.01",
  frown: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M16 16s-1.5 2-4 2-4-2-4-2 M9 9h.01 M15 9h.01",
  meh: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M9 15h.01 M15 15h.01 M8 9h.01 M12 9h.01 M16 9h.01",
  copy: "M20 9h-9a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2z M5 15H2a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1",
  download: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M7 10l5 5 5-5 M12 15V3",
  upload: "M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4 M17 8l-5-5-5 5 M12 3v12",
  share: "M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6z M8.59 13.51l6.83 3.98 M15.41 6.51l-6.82 3.98",
  lock: "M19 11H5a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7a2 2 0 0 0-2-2z M7 11V7a5 5 0 0 1 10 0v4",
  globe: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M2 12h20 M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z",
  mail: "M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z M22 6l-10 7L2 6",
  phoneIn: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.8.37 1.58.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.43.33.93.57 1.81.7a2 2 0 0 1 1.73 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72",
  phoneOut: "M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.8.37 1.58.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.43.33.93.57 1.81.7a2 2 0 0 1 1.73 2v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72",
  info: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M12 16v-4 M12 8h.01",
  alertTriangle: "M10.29 3.86L1.82 18a2 2 0 0 1 1.71 3h16.94a2 2 0 0 1 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z M12 9v4 M12 17h.01",
  checkCircle: "M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4L12 14.01l-3-3",
  alertCircle: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M12 8v4 M12 16h.01",
  xCircle: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M15 9l-6 6 M9 9l6 6",
  paperclip: "M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
  bold: "M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z",
  italic: "M19 4h-9 M14 20H5 M15 4L9 20",
  link2: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  headphones: "M3 18v-6a9 9 0 0 1 18 0v6 M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z",
  video: "M23 7l-7 5 7 5V7z M1 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H1a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z",
  mapPin: "M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z M12 13a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  package: "M16.5 9.5l-9-5L3 7v10l4.5 2.5 9-5V7l-4.5-2.5z M16.5 9.5L21 7 M3 7l4.5 2.5 M21 17l-4.5-2.5 M16.5 14.5L21 17 M3 17l4.5-2.5",
  Bell: "M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9 M13.73 21a2 2 0 0 1-3.46 0",
  barChart: "M18 20V10 M12 20V4 M6 20v-6",
  pieChart: "M21.21 15.89A10 10 0 1 1 8 2.83 M22 12A10 10 0 0 0 12 2v10z",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  logout: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9",
  refreshCw: "M23 4v6h-6 M1 20v-6h6 M3.51 9a9 9 0 0 1 14.85-3.36L23 10 M1 14l4.64 4.36A9 9 0 0 0 20.49 15",
  moreVertical: "M12 12h.01 M12 6h.01 M12 18h.01",
  building: "M3 21h18 M5 21V7l8-4v18 M19 21V11l-6-4",
  helpCircle: "M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3 M12 17h.01",
  flag: "M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z M4 22v-7",
  archive: "M21 8v13H3V8 M1 3h22v5H1z M10 12h4",
  externalLink: "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6 M15 3h6v6 M10 14L21 3",
  command: "M18 3a3 3 0 0 0-3 3v12a3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3H6a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3V6a3 3 0 0 0-3-3 3 3 0 0 0-3 3 3 3 0 0 0 3 3h12a3 3 0 0 0 3-3 3 3 0 0 0-3-3z",
  in: "M11 17l-5-5 5-5 M18 17l-5-5 5-5",
  out: "M13 17l5-5-5-5 M6 17l5-5-5-5",
  social: "M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z",
  store: "M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M9 22V12h6v10",
  bold: "M6 4h8a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z M6 12h9a4 4 0 0 1 4 4 4 4 0 0 1-4 4H6z",
  italic: "M19 4h-9 M14 20H5 M15 4L9 20",
  link2: "M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71 M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71",
  paperclip: "M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
  arrowUp: "M12 19V5 M5 12l7-7 7 7",
  arrowDown: "M12 5v14 M5 12l7 7 7-7",
  attach: "M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48",
  save: "M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z M17 21v-8H7v8 M7 3v5h8",
};

/* ============================================================================
   SHARED PRIMITIVES
   ============================================================================ */

const ChannelIcon = ({ channel, size = 18 }) => {
  const iconMap = { email: ICONS.email, sms: ICONS.sms, whatsapp: ICONS.whatsapp, voice: ICONS.phone, social: ICONS.social };
  const colorMap = { email: "text-blue-500", sms: "text-green-500", whatsapp: "text-emerald-500", voice: "text-purple-500", social: "text-pink-500" };
  const icon = iconMap[channel] || ICONS.message;
  return (
    <span className={`inline-flex items-center justify-center ${colorMap[channel] || "text-gray-500"}`}>
      <Icon d={icon} size={size} />
    </span>
  );
};

const Avatar = ({ initials, size = 40, color = "bg-blue-500" }) => (
  <div
    className={`${color} rounded-full flex items-center justify-center text-white font-semibold text-sm flex-shrink-0`}
    style={{ width: size, height: size }}
  >
    {initials}
  </div>
);

const Badge = ({ children, variant = "default", className = "" }) => {
  const styles = {
    default: "bg-gray-100 text-gray-700",
    primary: "bg-blue-100 text-blue-700",
    success: "bg-green-100 text-green-700",
    warning: "bg-yellow-100 text-yellow-700",
    danger: "bg-red-100 text-red-700",
    info: "bg-sky-100 text-sky-700",
    purple: "bg-purple-100 text-purple-700",
    pink: "bg-pink-100 text-pink-700",
  };
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${styles[variant]} ${className}`}>
      {children}
    </span>
  );
};

const Tab = ({ active, onClick, children, className = "" }) => (
  <button
    onClick={onClick}
    className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
      active ? "tab-active bg-white shadow-sm text-gray-900" : "text-gray-500 hover:text-gray-700 hover:bg-gray-100"
    } ${className}`}
  >
    {children}
  </button>
);

const Input = React.forwardRef(({ label, error, className = "", ...props }, ref) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="label text-sm font-medium text-gray-700">{label}</label>}
    <input
      ref={ref}
      {...props}
      className={`input w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 ${error ? "border-red-400" : ""}`}
    />
    {error && <span className="text-xs text-red-500">{error}</span>}
  </div>
));

const TextArea = React.forwardRef(({ label, error, className = "", ...props }, ref) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="label text-sm font-medium text-gray-700">{label}</label>}
    <textarea
      ref={ref}
      {...props}
      className={`input w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200 ${error ? "border-red-400" : ""}`}
    />
    {error && <span className="text-xs text-red-500">{error}</span>}
  </div>
));

const Select = React.forwardRef(({ label, options = [], placeholder = "Select...", className = "", ...props }, ref) => (
  <div className={`flex flex-col gap-1 ${className}`}>
    {label && <label className="label text-sm font-medium text-gray-700">{label}</label>}
    <select ref={ref} {...props} className="input w-full rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200">
      {placeholder && <option value="">{placeholder}</option>}
      {options.map((opt) => <option key={opt.value ?? opt} value={opt.value ?? opt}>{opt.label ?? opt}</option>)}
    </select>
  </div>
));

const Button = ({ variant = "primary", size = "md", className = "", children, ...props }) => {
  const base = "inline-flex items-center justify-center gap-1.5 font-medium rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed";
  const variants = {
    primary: "btn-primary bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500",
    secondary: "btn-secondary bg-gray-100 text-gray-700 hover:bg-gray-200 focus:ring-gray-500",
    danger: "bg-red-600 text-white hover:bg-red-700 focus:ring-red-500",
    ghost: "bg-transparent text-gray-600 hover:bg-gray-100 focus:ring-gray-500",
    outline: "border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 focus:ring-gray-500",
  };
  const sizes = { sm: "px-2.5 py-1.5 text-xs", md: "px-4 py-2 text-sm", lg: "px-5 py-2.5 text-base" };
  return (
    <button className={`${base} ${variants[variant]} ${sizes[size]} ${className}`} {...props}>
      {children}
    </button>
  );
};

const Card = ({ children, className = "", padding = true, ...props }) => (
  <div className={`card rounded-xl border border-gray-200 bg-white shadow-sm ${padding ? "p-5" : ""} ${className}`} {...props}>
    {children}
  </div>
);

const Toggle = ({ checked, onChange, label }) => (
  <label className="relative inline-flex items-center cursor-pointer">
    <input type="checkbox" checked={checked} onChange={onChange} className="sr-only peer" />
    <div className="w-11 h-6 bg-gray-200 peer-focus:ring-2 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600" />
    {label && <span className="ml-2 text-sm text-gray-700">{label}</span>}
  </label>
);

/* ============================================================================
   MOCK DATA
   ============================================================================ */

const mockConversations = [
  { id: 1, name: "Alice Johnson", email: "alice@example.com", phone: "+1-555-0101", channel: "email", preview: "Hi, I need help with my booking...", time: "2 min ago", unread: 3, priority: "high", status: "open", tags: ["enterprise", "vip"] },
  { id: 2, name: "Bob Smith", email: "bob@example.com", phone: "+1-555-0102", channel: "sms", preview: "Can I reschedule my appointment?", time: "15 min ago", unread: 1, priority: "medium", status: "open", tags: ["follow-up"] },
  { id: 3, name: "Carol White", email: "carol@example.com", phone: "+1-555-0103", channel: "whatsapp", preview: "Thanks for the quick response!", time: "1 hr ago", unread: 0, priority: "low", status: "closed", tags: ["resolved"] },
  { id: 4, name: "David Lee", email: "david@example.com", phone: "+1-555-0104", channel: "voice", preview: "Called about billing inquiry", time: "3 hrs ago", unread: 0, priority: "medium", status: "open", tags: ["billing"] },
  { id: 5, name: "Emma Davis", email: "emma@example.com", phone: "+1-555-0105", channel: "social", preview: "DM about product availability", time: "5 hrs ago", unread: 2, priority: "high", status: "open", tags: ["social", "product"] },
  { id: 6, name: "Frank Brown", email: "frank@example.com", phone: "+1-555-0106", channel: "email", preview: "Re: Meeting confirmation", time: "1 day ago", unread: 0, priority: "low", status: "closed", tags: ["meeting"] },
];

const mockMessages = [
  { id: 1, direction: "inbound", channel: "email", sender: "Alice Johnson", content: "Hi, I need help with my booking for next week. Can we reschedule?", time: "10:32 AM", read: true },
  { id: 2, direction: "outbound", channel: "email", sender: "Agent (You)", content: "Of course! What day and time works better for you?", time: "10:35 AM", read: true },
  { id: 3, direction: "inbound", channel: "email", sender: "Alice Johnson", content: "Would Thursday at 2 PM be okay?", time: "10:38 AM", read: true },
  { id: 4, direction: "outbound", channel: "email", sender: "Agent (You)", content: "Thursday at 2 PM works perfectly. I'll send you a confirmation shortly.", time: "10:40 AM", read: true },
  { id: 5, direction: "inbound", channel: "email", sender: "Alice Johnson", content: "Great, thank you so much!", time: "10:42 AM", read: false },
];

const mockDeals = [
  { id: 1, title: "Enterprise License - Acme Corp", value: 15000, stage: "qualification", customer: "Acme Corp", contact: "Alice Johnson", probability: 25, tags: ["enterprise", "new-business"], dueDate: "2026-04-15", activity: 3 },
  { id: 2, title: "Consulting Package - Beta Inc", value: 8000, stage: "proposal", customer: "Beta Inc", contact: "Bob Smith", probability: 60, tags: ["consulting"], dueDate: "2026-04-10", activity: 7 },
  { id: 3, title: "SaaS Subscription - Gamma LLC", value: 5000, stage: "negotiation", customer: "Gamma LLC", contact: "Carol White", probability: 80, tags: ["saas", "renewal"], dueDate: "2026-04-05", activity: 12 },
  { id: 4, title: "Custom Integration - Delta Co", value: 25000, stage: "closed-won", customer: "Delta Co", contact: "David Lee", probability: 100, tags: ["integration", "enterprise"], dueDate: "2026-03-28", activity: 15 },
  { id: 5, title: "Training Package - Epsilon", value: 3000, stage: "prospect", customer: "Epsilon Ltd", contact: "Emma Davis", probability: 10, tags: ["training"], dueDate: "2026-05-01", activity: 1 },
];

const pipelineStages = [
  { id: "prospect", label: "Prospect", color: "bg-gray-100" },
  { id: "qualification", label: "Qualification", color: "bg-blue-50" },
  { id: "proposal", label: "Proposal", color: "bg-yellow-50" },
  { id: "negotiation", label: "Negotiation", color: "bg-orange-50" },
  { id: "closed-won", label: "Closed Won", color: "bg-green-50" },
  { id: "closed-lost", label: "Closed Lost", color: "bg-red-50" },
];

const mockCannedResponses = [
  { id: 1, label: "Out of Office", shortcut: "/oo", category: "Availability", content: "Thank you for reaching out. I'm currently out of office and will respond when I return on Monday." },
  { id: 2, label: "Schedule Confirmation", shortcut: "/sc", category: "Booking", content: "Your appointment has been confirmed. You'll receive a reminder 24 hours before your scheduled time." },
  { id: 3, label: "Escalation Notice", shortcut: "/esc", category: "Support", content: "Your request requires escalation to our specialist team. A senior agent will contact you within 2 hours." },
  { id: 4, label: "Payment Received", shortcut: "/paid", category: "Billing", content: "We've received your payment. Thank you! Your account has been updated." },
  { id: 5, label: "Follow-up Request", shortcut: "/fu", category: "General", content: "I wanted to follow up on our previous conversation. Is there anything else I can help with?" },
];

const mockCallLogs = [
  { id: 1, direction: "inbound", contact: "Alice Johnson", phone: "+1-555-0101", duration: "4:32", status: "completed", time: "Today, 10:15 AM", recording: true, transcription: "Caller inquired about rescheduling..." },
  { id: 2, direction: "outbound", contact: "Bob Smith", phone: "+1-555-0102", duration: "2:18", status: "completed", time: "Today, 09:45 AM", recording: false, transcription: "Discussed proposal details..." },
  { id: 3, direction: "inbound", contact: "Unknown", phone: "+1-555-0199", duration: "0:00", status: "missed", time: "Yesterday, 5:30 PM", recording: false, transcription: null },
  { id: 4, direction: "inbound", contact: "Carol White", phone: "+1-555-0103", duration: "8:45", status: "completed", time: "Yesterday, 3:22 PM", recording: true, transcription: "Reviewed booking options..." },
];

const mockTimeline = [
  { id: 1, type: "call", title: "Phone Call", description: "Inbound call - discussed rescheduling", time: "Today, 10:15 AM", icon: "phone", color: "text-purple-500" },
  { id: 2, type: "email", title: "Email Exchange", description: "Responded to booking inquiry", time: "Today, 10:40 AM", icon: "email", color: "text-blue-500" },
  { id: 3, type: "booking", title: "New Booking", description: "Appointment scheduled for Apr 10", time: "Yesterday, 2:00 PM", icon: "calendar", color: "text-green-500" },
  { id: 4, type: "message", title: "SMS Sent", description: "Confirmation message sent", time: "Yesterday, 1:55 PM", icon: "sms", color: "text-emerald-500" },
  { id: 5, type: "payment", title: "Payment Received", description: "$150.00 payment processed", time: "Mar 25, 11:30 AM", icon: "dollar", color: "text-yellow-500" },
  { id: 6, type: "note", title: "Internal Note", description: "Customer requested afternoon slots only", time: "Mar 24, 4:00 PM", icon: "clipboard", color: "text-gray-500" },
  { id: 7, type: "call", title: "Follow-up Call", description: "Outbound call - confirmed preferences", time: "Mar 23, 10:00 AM", icon: "phone", color: "text-purple-500" },
];

/* ============================================================================
   1. UNIFIED INBOX
   ============================================================================ */

/**
 * Master inbox showing all conversations across all channels.
 * @param {Object} props
 * @param {Array} props.conversations - Array of conversation objects
 * @param {Function} props.onSelectConversation - Callback when conversation is clicked
 * @param {string} props.activeChannel - Currently selected channel filter
 * @param {Function} props.onChannelChange - Callback when channel filter changes
 */
export const UnifiedInbox = ({
  conversations = mockConversations,
  onSelectConversation,
  activeChannel = "all",
  onChannelChange,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState("newest");
  const [activeTab, setActiveTab] = useState("all");
  const channelFilters = ["all", "email", "sms", "whatsapp", "voice", "social"];

  const filtered = useMemo(() => {
    let result = [...conversations];
    if (activeTab !== "all") result = result.filter((c) => c.channel === activeTab);
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      result = result.filter((c) => c.name.toLowerCase().includes(q) || c.preview.toLowerCase().includes(q) || c.email?.toLowerCase().includes(q));
    }
    if (sortBy === "newest") result.sort((a, b) => a.id - b.id);
    else if (sortBy === "oldest") result.sort((a, b) => b.id - a.id);
    else if (sortBy === "unread") result.sort((a, b) => (b.unread > 0 ? 1 : 0) - (a.unread > 0 ? 1 : 0));
    else if (sortBy === "priority") { const p = { high: 0, medium: 1, low: 2 }; result.sort((a, b) => (p[a.priority] ?? 1) - (p[b.priority] ?? 1)); }
    return result;
  }, [conversations, activeTab, searchQuery, sortBy]);

  const priorityDot = (p) => {
    const m = { high: "bg-red-500", medium: "bg-yellow-500", low: "bg-gray-400" };
    return <span className={`w-2.5 h-2.5 rounded-full ${m[p] || "bg-gray-400"} flex-shrink-0`} />;
  };
  const statusDot = (s) => (s === "open" ? "bg-green-400" : "bg-gray-300");

  return (
    <div className="flex h-full flex-col">
      <div className="p-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900">Inbox</h2>
        <p className="text-sm text-gray-500">{conversations.length} conversations</p>
      </div>
      <div className="p-4 space-y-3 border-b border-gray-100">
        <div className="relative">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Icon d={ICONS.search} size={16} /></span>
          <input
            type="text"
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input w-full rounded-lg border border-gray-300 pl-9 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
          />
        </div>
        <div className="flex items-center justify-between">
          <div className="flex gap-1 overflow-x-auto flex-1 mr-2">
            {channelFilters.map((ch) => (
              <Tab key={ch} active={activeTab === ch} onClick={() => { setActiveTab(ch); onChannelChange?.(ch); }}>
                {ch === "all" ? "All" : ch.charAt(0).toUpperCase() + ch.slice(1)}
              </Tab>
            ))}
          </div>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="text-xs border border-gray-300 rounded-md px-2 py-1.5 text-gray-600 focus:outline-none focus:ring-2 focus:ring-blue-200"
          >
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="priority">Priority</option>
            <option value="unread">Unread</option>
          </select>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Icon d={ICONS.message} size={32} className="mx-auto mb-2 text-gray-300" />
            <p>No conversations found</p>
          </div>
        ) : (
          filtered.map((conv) => (
            <button
              key={conv.id}
              onClick={() => onSelectConversation?.(conv)}
              className="w-full flex items-start gap-3 p-4 hover:bg-gray-50 border-b border-gray-100 text-left transition-colors"
            >
              <Avatar initials={conv.name.split(" ").map((n) => n[0]).join("")} size={40} color={conv.unread > 0 ? "bg-blue-600" : "bg-gray-400"} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-gray-900 truncate">{conv.name}</span>
                  {priorityDot(conv.priority)}
                  <span className={`w-2 h-2 rounded-full ${statusDot(conv.status)} ml-auto flex-shrink-0`} />
                </div>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <ChannelIcon channel={conv.channel} size={14} />
                  <span className="text-xs text-gray-500 truncate">{conv.preview}</span>
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs text-gray-400">{conv.time}</span>
                  {conv.unread > 0 && <Badge variant="primary">{conv.unread}</Badge>}
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   2. CONVERSATION DETAIL
   ============================================================================ */

/**
 * Full conversation view with replies, notes, and actions.
 */
export const ConversationDetail = ({ conversation, onClose }) => {
  const [messages, setMessages] = useState(mockMessages);
  const [replyText, setReplyText] = useState("");
  const [showCanned, setShowCanned] = useState(false);
  const [showInternalNote, setShowInternalNote] = useState(false);
  const [internalNote, setInternalNote] = useState("");
  const [status, setStatus] = useState(conversation?.status || "open");
  const [assignee, setAssignee] = useState("");
  const [newTag, setNewTag] = useState("");
  const [tags, setTags] = useState(conversation?.tags || []);
  const messagesEndRef = useRef(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages]);

  const sendReply = () => {
    if (!replyText.trim()) return;
    setMessages([...messages, {
      id: messages.length + 1, direction: "outbound", channel: conversation?.channel || "email", sender: "Agent (You)",
      content: replyText, time: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), read: false,
    }]);
    setReplyText("");
  };

  if (!conversation) {
    return (
      <div className="h-full flex items-center justify-center text-gray-400">
        <div className="text-center">
          <Icon d={ICONS.message} size={48} className="mx-auto mb-3 text-gray-300" />
          <p className="text-sm">Select a conversation to view details</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex">
      <div className="flex-1 flex flex-col min-w-0">
        <div className="p-4 border-b border-gray-200 flex items-center gap-3">
          <Avatar initials={conversation.name.split(" ").map((n) => n[0]).join("")} size={36} />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-gray-900 truncate">{conversation.name}</h3>
              <ChannelIcon channel={conversation.channel} size={16} />
              <Badge variant={conversation.status === "open" ? "success" : "gray"}>{conversation.status}</Badge>
            </div>
            <p className="text-xs text-gray-500 truncate">{conversation.email}</p>
          </div>
          <div className="flex items-center gap-1">
            <Select value={status} onChange={(e) => setStatus(e.target.value)} className="!w-auto" options={[{ value: "open", label: "Open" }, { value: "pending", label: "Pending" }, { value: "closed", label: "Closed" }]} />
            <Select value={assignee} onChange={(e) => setAssignee(e.target.value)} className="!w-auto" placeholder="Assign to..." options={[{ value: "agent1", label: "Sarah M." }, { value: "agent2", label: "James K." }, { value: "agent3", label: "Lisa T." }]} />
            <Button variant="ghost" size="sm" onClick={onClose}><Icon d={ICONS.x} size={18} /></Button>
          </div>
        </div>
        <div className="px-4 py-2 border-b border-gray-100 flex items-center gap-2">
          <ChannelIcon channel={conversation.channel} size={16} />
          <div className="flex gap-1 flex-wrap">
            {tags.map((tag) => <Badge key={tag} variant="info">{tag}</Badge>)}
          </div>
          <input
            type="text"
            value={newTag}
            onChange={(e) => setNewTag(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && (() => { if (newTag.trim() && !tags.includes(newTag.trim())) setTags([...tags, newTag.trim()]); setNewTag(""); })()}
            placeholder="+ Add tag"
            className="text-xs border-0 border-b border-dashed border-gray-300 focus:border-blue-500 focus:outline-none px-1 py-0.5 w-20"
          />
        </div>
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((msg) => (
            <div key={msg.id} className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[70%] rounded-lg px-4 py-2.5 ${msg.direction === "outbound" ? "bg-blue-600 text-white rounded-br-none" : "bg-gray-100 text-gray-900 rounded-bl-none"}`}>
                <div className="flex items-center gap-1.5 mb-1">
                  <ChannelIcon channel={msg.channel} size={14} />
                  <span className="text-xs font-medium opacity-80">{msg.sender}</span>
                  <span className="text-xs opacity-60">{msg.time}</span>
                </div>
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                {msg.direction === "outbound" && <span className="text-xs opacity-60 mt-1 block text-right">{msg.read ? "Read" : "Sent"}</span>}
              </div>
            </div>
          ))}
          <div ref={messagesEndRef} />
        </div>
        <div className="p-3 border-t border-gray-100 flex items-center gap-2 flex-wrap">
          <Button variant="secondary" size="sm" onClick={() => setShowCanned(!showCanned)}><Icon d={ICONS.clipboard} size={14} /> Canned</Button>
          <Button variant="secondary" size="sm" onClick={() => setShowInternalNote(!showInternalNote)}><Icon d={ICONS.edit} size={14} /> Note</Button>
          <Button variant="secondary" size="sm"><Icon d={ICONS.phone} size={14} /> Call</Button>
          <Button variant="secondary" size="sm"><Icon d={ICONS.share} size={14} /> Transfer</Button>
          <Button variant="danger" size="sm" onClick={onClose}><Icon d={ICONS.archive} size={14} /> Close</Button>
        </div>
        {showCanned && (
          <div className="px-4 pb-2">
            <div className="bg-white border border-gray-200 rounded-lg shadow-lg max-h-48 overflow-y-auto">
              {mockCannedResponses.map((r) => (
                <button key={r.id} onClick={() => { setReplyText(r.content); setShowCanned(false); }} className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-100 last:border-0">
                  <div className="flex items-center gap-2">
                    <Badge variant="purple">{r.shortcut}</Badge>
                    <span className="text-sm font-medium">{r.label}</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate">{r.content}</p>
                </button>
              ))}
            </div>
          </div>
        )}
        {showInternalNote && (
          <div className="px-4 pb-3">
            <TextArea value={internalNote} onChange={(e) => setInternalNote(e.target.value)} placeholder="Internal note..." rows={2} className="!mb-0" />
            <div className="flex justify-end mt-2"><Button size="sm" onClick={() => { setShowInternalNote(false); setInternalNote(""); }}>Save Note</Button></div>
          </div>
        )}
        <div className="p-4 border-t border-gray-200">
          <div className="bg-gray-50 rounded-lg border border-gray-200">
            <div className="flex items-center gap-1 px-2 py-1.5 border-b border-gray-200">
              <Button variant="ghost" size="sm" className="!p-1"><Icon d={ICONS.bold} size={14} /></Button>
              <Button variant="ghost" size="sm" className="!p-1"><Icon d={ICONS.italic} size={14} /></Button>
              <Button variant="ghost" size="sm" className="!p-1"><Icon d={ICONS.link2} size={14} /></Button>
            </div>
            <textarea
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendReply(); } }}
              placeholder="Type your reply..."
              rows={3}
              className="w-full bg-transparent px-3 py-2 text-sm resize-none focus:outline-none"
            />
            <div className="flex items-center justify-between px-3 py-2">
              <span className="text-xs text-gray-400">Press Enter to send</span>
              <Button size="sm" onClick={sendReply} disabled={!replyText.trim()}><Icon d={ICONS.send} size={14} /> Send</Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. SMS VIEW
   ============================================================================ */

/**
 * SMS-specific conversation view with character counting.
 */
export const SMSView = ({ conversation }) => {
  const [message, setMessage] = useState("");
  const segments = Math.ceil((message || "").length / 160) || 1;
  const charsLeft = segments * 160 - message.length;

  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200 flex items-center gap-2">
        <ChannelIcon channel="sms" />
        <span className="font-medium text-sm">SMS Conversation</span>
        <span className="text-xs text-gray-500 ml-auto">{segments} segment{segments > 1 ? "s" : ""} · {charsLeft} chars left</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {mockMessages.filter((m) => m.channel === "sms").map((msg) => (
          <div key={msg.id} className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[75%] rounded-lg px-3 py-2 text-sm ${msg.direction === "outbound" ? "bg-green-600 text-white" : "bg-gray-100 text-gray-900"}`}>
              <p>{msg.content}</p>
              <span className="text-xs opacity-60 mt-1 block text-right">{msg.time}</span>
            </div>
          </div>
        ))}
      </div>
      <div className="p-3 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <textarea
            value={message}
            onChange={(e) => setMessage(e.target.value.slice(0, 320))}
            placeholder="Type SMS..."
            rows={2}
            className="flex-1 input rounded-lg border border-gray-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none resize-none"
          />
          <Button onClick={() => setMessage("")} disabled={!message.trim()}><Icon d={ICONS.send} size={16} /></Button>
        </div>
        <div className="flex items-center justify-between mt-1.5">
          <div className="flex items-center gap-1">
            {[...Array(Math.min(segments, 3))].map((_, i) => (
              <div key={i} className={`h-1.5 rounded-full ${i === 0 ? "bg-green-500" : "bg-green-300"}`} style={{ width: 40 }} />
            ))}
          </div>
          <Badge variant={charsLeft < 0 ? "danger" : "default"}>{message.length}/160 per segment</Badge>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. WHATSAPP VIEW
   ============================================================================ */

/**
 * WhatsApp-specific conversation view with read receipts and typing indicator.
 */
export const WhatsAppView = ({ conversation }) => {
  const [isTyping, setIsTyping] = useState(false);
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200 flex items-center gap-2">
        <ChannelIcon channel="whatsapp" />
        <span className="font-medium text-sm">WhatsApp</span>
        <span className="text-xs text-gray-500">End-to-end encrypted</span>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3">
        {mockMessages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.direction === "outbound" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[70%] rounded-lg px-3 py-2 text-sm ${msg.direction === "outbound" ? "bg-emerald-600 text-white rounded-br-none" : "bg-gray-100 text-gray-900 rounded-bl-none"}`}>
              <p>{msg.content}</p>
              <div className="flex items-center justify-end gap-1 mt-1">
                <span className="text-xs opacity-60">{msg.time}</span>
                {msg.direction === "outbound" && (msg.read
                  ? <span className="text-blue-300"><Icon d="M18 6L7 17l-5-5" size={12} /></span>
                  : <span className="opacity-60"><Icon d="M18 6L7 17l-5-5" size={12} /></span>
                )}
              </div>
            </div>
          </div>
        ))}
        {isTyping && (
          <div className="flex justify-start">
            <div className="bg-gray-100 rounded-lg rounded-bl-none px-4 py-3">
              <div className="flex gap-1">
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
            </div>
          </div>
        )}
      </div>
      <div className="p-3 border-t border-gray-200">
        <div className="flex items-center gap-2">
          <Button variant="ghost" size="sm"><Icon d={ICONS.paperclip} size={16} /></Button>
          <input type="text" placeholder="Type a message..." className="flex-1 input rounded-full border border-gray-300 px-4 py-2 text-sm focus:border-emerald-500 focus:outline-none" />
          <Button size="sm" className="!bg-emerald-600 hover:!bg-emerald-700"><Icon d={ICONS.send} size={16} /></Button>
        </div>
        <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
          {["Book Now", "Hours", "Pricing", "Contact"].map((qr) => (
            <button key={qr} className="px-3 py-1.5 bg-emerald-50 text-emerald-700 text-xs rounded-full border border-emerald-200 whitespace-nowrap hover:bg-emerald-100">{qr}</button>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   5. EMAIL VIEW
   ============================================================================ */

/**
 * Email thread view with reply options and attachments.
 */
export const EmailView = ({ conversation }) => {
  const [viewMode, setViewMode] = useState("thread");
  return (
    <div className="flex flex-col h-full">
      <div className="p-3 border-b border-gray-200 flex items-center gap-2">
        <ChannelIcon channel="email" />
        <span className="font-medium text-sm">Email Thread</span>
        <div className="flex items-center gap-1 ml-auto">
          <Button variant="secondary" size="sm" onClick={() => setViewMode("reply")}>Reply</Button>
          <Button variant="secondary" size="sm">Reply All</Button>
          <Button variant="secondary" size="sm">Forward</Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        {viewMode === "thread" ? (
          <div className="divide-y divide-gray-100">
            {mockMessages.map((msg) => (
              <div key={msg.id} className="p-4">
                <div className="flex items-center gap-3 mb-2">
                  <Avatar initials={msg.sender.split(" ").slice(0, 2).map(n => n[0]).join("")} size={36} />
                  <div>
                    <span className="text-sm font-medium">{msg.sender}</span>
                    <span className="text-xs text-gray-500 ml-2">&lt;{msg.sender.toLowerCase().replace(" ", ".")}@example.com&gt;</span>
                  </div>
                  <span className="text-xs text-gray-400 ml-auto">{msg.time}</span>
                </div>
                <div className="ml-12 text-sm text-gray-700 leading-relaxed">
                  <p>{msg.content}</p>
                  {msg.id === 4 && (
                    <div className="mt-3 p-3 bg-blue-50 rounded-lg border border-blue-100">
                      <p className="text-sm">Your appointment has been confirmed for:</p>
                      <p className="font-medium text-blue-900 mt-1">Thursday, April 10 at 2:00 PM</p>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-4 space-y-3">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-xs text-gray-500 mb-1">To: {conversation?.email || "alice@example.com"}</p>
              <p className="text-xs text-gray-500">Subject: Re: Booking Reschedule Request</p>
            </div>
            <TextArea placeholder="Write your reply..." rows={8} className="!mb-0" />
            <div className="flex items-center gap-2">
              <Button><Icon d={ICONS.send} size={14} /> Send</Button>
              <Button variant="secondary"><Icon d={ICONS.paperclip} size={14} /> Attach</Button>
            </div>
          </div>
        )}
      </div>
      {viewMode === "thread" && (
        <div className="p-3 border-t border-gray-200">
          <div className="flex items-center gap-2">
            <span className="text-xs text-gray-500 font-medium">Attachments:</span>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded flex items-center gap-1"><Icon d={ICONS.file} size={12} /> confirmation.pdf</span>
            <span className="text-xs bg-gray-100 px-2 py-1 rounded flex items-center gap-1"><Icon d={ICONS.file} size={12} /> invoice_march.pdf</span>
          </div>
        </div>
      )}
    </div>
  );
};

/* ============================================================================
   6. VOICE CALL VIEW
   ============================================================================ */

/**
 * Voice call interface with incoming, active, and post-call states.
 * @param {"idle"|"incoming"|"active"|"post-call"} callState - Current call state
 * @param {Function} onEndCall - Callback to end or transition call
 */
export const VoiceCallView = ({ callState = "idle", onEndCall }) => {
  const [isMuted, setIsMuted] = useState(false);
  const [isOnHold, setIsOnHold] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [postCallNotes, setPostCallNotes] = useState("");
  const [callOutcome, setCallOutcome] = useState("");
  const timerRef = useRef(null);

  useEffect(() => {
    if (callState === "active") { timerRef.current = setInterval(() => setCallDuration((d) => d + 1), 1000); }
    return () => clearInterval(timerRef.current);
  }, [callState]);

  const formatTime = (s) => { const m = Math.floor(s / 60); return `${m}:${(s % 60).toString().padStart(2, "0")}`; };

  if (callState === "incoming") {
    return (
      <div className="h-full flex flex-col items-center justify-center bg-gradient-to-b from-blue-600 to-blue-800 text-white">
        <div className="w-24 h-24 rounded-full bg-white/20 flex items-center justify-center mb-4">
          <Avatar initials="AW" size={96} color="bg-white/30" />
        </div>
        <h3 className="text-2xl font-semibold">Alice White</h3>
        <p className="text-blue-200 mt-1">Incoming call...</p>
        <div className="flex gap-8 mt-10">
          <button onClick={onEndCall} className="w-16 h-16 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"><Icon d={ICONS.phoneOff} size={28} /></button>
          <button onClick={() => onEndCall?.("active")} className="w-16 h-16 rounded-full bg-green-500 hover:bg-green-600 flex items-center justify-center transition-colors"><Icon d={ICONS.phone} size={28} /></button>
        </div>
        <p className="mt-4 text-sm text-blue-200">Decline / Answer</p>
      </div>
    );
  }

  if (callState === "post-call") {
    return (
      <div className="h-full flex flex-col p-6 overflow-y-auto">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Post-Call Summary</h3>
        <div className="space-y-4">
          <Select label="Call Outcome" value={callOutcome} onChange={(e) => setCallOutcome(e.target.value)} options={[{ value: "resolved", label: "Resolved" }, { value: "callback", label: "Needs Callback" }, { value: "transferred", label: "Transferred" }, { value: "voicemail", label: "Went to Voicemail" }]} />
          <TextArea label="Notes" value={postCallNotes} onChange={(e) => setPostCallNotes(e.target.value)} placeholder="Add call notes..." rows={4} />
          <label className="flex items-center gap-2"><input type="checkbox" className="rounded" /><span className="text-sm text-gray-700">Schedule follow-up</span></label>
          <div className="flex gap-2">
            <Button onClick={onEndCall}>Save & Close</Button>
            <Button variant="secondary" onClick={onEndCall}>Skip</Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col items-center justify-center bg-gradient-to-b from-gray-800 to-gray-900 text-white">
      <Avatar initials="AW" size={80} color="bg-white/20" />
      <h3 className="text-xl font-semibold mt-4">Alice White</h3>
      <p className="text-gray-400 text-sm mt-1">{formatTime(callDuration)}</p>
      <div className="flex items-center gap-3 mt-4 mb-8">
        <span className="text-xs text-gray-400">+1-555-0101</span>
        <Badge variant={isOnHold ? "warning" : "success"}>{isOnHold ? "On Hold" : "Connected"}</Badge>
      </div>
      <Card className="w-full max-w-md bg-white/10 border-white/20 text-white">
        <h4 className="text-sm font-medium mb-3 text-blue-300">Call Script</h4>
        <div className="space-y-2">
          {["Greeting & Verification", "Discuss Rescheduling", "Confirm New Time", "Close & Log"].map((step, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs">{i + 1}</span>
              {step}
            </div>
          ))}
        </div>
      </Card>
      <div className="flex items-center gap-4 mt-8">
        <button onClick={() => setIsMuted(!isMuted)} className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${isMuted ? "bg-red-500" : "bg-white/20 hover:bg-white/30"}`}><Icon d={ICONS.mic} size={24} /></button>
        <button onClick={() => setIsOnHold(!isOnHold)} className={`w-14 h-14 rounded-full flex items-center justify-center transition-colors ${isOnHold ? "bg-yellow-500" : "bg-white/20 hover:bg-white/30"}`}><Icon d={ICONS.pause} size={24} /></button>
        <button onClick={onEndCall} className="w-14 h-14 rounded-full bg-red-500 hover:bg-red-600 flex items-center justify-center transition-colors"><Icon d={ICONS.phoneOff} size={24} /></button>
        <button onClick={onEndCall} className="w-14 h-14 rounded-full bg-white/20 hover:bg-white/30 flex items-center justify-center transition-colors"><Icon d={ICONS.users} size={24} /></button>
      </div>
      <p className="text-xs text-gray-500 mt-3">Mute / Hold / End / Transfer</p>
    </div>
  );
};

/* ============================================================================
   7. SMART SCHEDULER
   ============================================================================ */

/**
 * Intelligent booking page with AI-powered slot suggestions.
 */
export const SmartScheduler = ({ onBook }) => {
  const [serviceType, setServiceType] = useState("consultation");
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [resource, setResource] = useState("auto");
  const [groupBooking, setGroupBooking] = useState(false);
  const [groupSize, setGroupSize] = useState(2);
  const [packageType, setPackageType] = useState("none");

  const services = [
    { id: "consultation", name: "Consultation", duration: 30 },
    { id: "followup", name: "Follow-up", duration: 15 },
    { id: "session", name: "Full Session", duration: 60 },
    { id: "workshop", name: "Workshop", duration: 120 },
  ];
  const resources = [
    { id: "auto", name: "Auto-assign", available: true },
    { id: "room1", name: "Room A - Main", available: true },
    { id: "room2", name: "Room B - Secondary", available: false },
    { id: "room3", name: "Room C - Virtual", available: true },
  ];
  const timeSlots = ["9:00 AM","9:30 AM","10:00 AM","10:30 AM","11:00 AM","11:30 AM","1:00 PM","1:30 PM","2:00 PM","2:30 PM","3:00 PM","3:30 PM","4:00 PM"];
  const conflicts = ["2:30 PM - Maintenance block", "4:00 PM - Double booking"];
  const aiSuggestions = [
    { time: "10:00 AM", reason: "Most requested time slot", score: 95 },
    { time: "1:30 PM", reason: "Customer preference match", score: 88 },
    { time: "3:00 PM", reason: "Best buffer time before next", score: 82 },
  ];

  return (
    <div className="h-full overflow-y-auto">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-6">
        <div className="space-y-5">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Service Type</h3>
            <div className="space-y-2">
              {services.map((s) => (
                <label key={s.id} className={`flex items-center justify-between p-3 rounded-lg border cursor-pointer transition-colors ${serviceType === s.id ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:bg-gray-50"}`}>
                  <input type="radio" name="service" checked={serviceType === s.id} onChange={() => setServiceType(s.id)} className="hidden" />
                  <span className="text-sm font-medium">{s.name}</span>
                  <span className="text-xs text-gray-500">{s.duration} min</span>
                </label>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Options</h3>
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Resource / Room</label>
                <Select value={resource} onChange={(e) => setResource(e.target.value)} options={resources} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium text-gray-700">Group Booking</span>
                <Toggle checked={groupBooking} onChange={setGroupBooking} />
              </div>
              {groupBooking && (
                <div>
                  <label className="text-sm font-medium text-gray-700 mb-1 block">Group Size</label>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setGroupSize(Math.max(1, groupSize - 1))}>-</Button>
                    <span className="text-sm font-medium w-8 text-center">{groupSize}</span>
                    <Button variant="secondary" size="sm" onClick={() => setGroupSize(Math.min(10, groupSize + 1))}>+</Button>
                  </div>
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-gray-700 mb-1 block">Package</label>
                <Select value={packageType} onChange={(e) => setPackageType(e.target.value)} options={[{ value: "none", label: "No Package" }, { value: "basic", label: "Basic Pack - 5 sessions" }, { value: "premium", label: "Premium Pack - 10 sessions" }, { value: "vip", label: "VIP Pack - 20 sessions" }]} />
              </div>
            </div>
          </Card>
        </div>

        <div>
          <Card>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-semibold text-gray-900">April 2026</h3>
              <div className="flex gap-1">
                <button className="p-1 hover:bg-gray-100 rounded"><Icon d={ICONS.arrowLeft} size={18} /></button>
                <button className="p-1 hover:bg-gray-100 rounded"><Icon d={ICONS.arrowRight} size={18} /></button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 mb-3">
              {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map((d) => <div key={d} className="text-center text-xs text-gray-500 py-1">{d}</div>)}
              {Array.from({ length: 35 }, (_, i) => {
                const day = i - 2;
                const inMonth = day > 0 && day <= 30;
                const isSelected = day === 10;
                const conflictDay = [12, 15, 22].includes(day);
                return (
                  <button key={i} onClick={() => inMonth && setSelectedSlot(null)} className={`aspect-square flex items-center justify-center rounded-lg text-sm relative ${!inMonth ? "text-gray-300 cursor-default" : isSelected ? "bg-blue-600 text-white" : conflictDay ? "bg-red-50 text-red-600" : "hover:bg-gray-100 text-gray-700"}`}>
                    {inMonth ? day : ""}
                    {conflictDay && inMonth && !isSelected && <span className="absolute bottom-0.5 w-1 h-1 bg-red-400 rounded-full" />}
                  </button>
                );
              })}
            </div>
            {conflicts.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                <div className="flex items-center gap-2 text-yellow-700 mb-1">
                  <Icon d={ICONS.alertTriangle} size={16} />
                  <span className="text-sm font-medium">Conflicts Detected</span>
                </div>
                {conflicts.map((c, i) => <p key={i} className="text-xs text-yellow-600 ml-6">{c}</p>)}
              </div>
            )}
          </Card>
          <Card className="mt-4">
            <h3 className="font-semibold text-gray-900 mb-3">Available Slots - April 10</h3>
            <div className="grid grid-cols-4 gap-2">
              {timeSlots.map((slot) => {
                const isConflicted = slot === "2:30 PM" || slot === "4:00 PM";
                const isSuggested = ["10:00 AM", "1:30 PM", "3:00 PM"].includes(slot);
                return (
                  <button key={slot} onClick={() => !isConflicted && setSelectedSlot(slot)} disabled={isConflicted} className={`py-2 px-2 rounded-lg text-xs font-medium transition-colors ${selectedSlot === slot ? "bg-blue-600 text-white" : isConflicted ? "bg-gray-100 text-gray-400 line-through cursor-not-allowed" : isSuggested ? "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100" : "bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200"}`}>
                    {slot}
                    {isSuggested && <span className="block text-[10px] opacity-70">AI Pick</span>}
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Icon d={ICONS.zap} size={18} className="text-yellow-500" /> AI Suggestions
            </h3>
            <div className="space-y-2">
              {aiSuggestions.map((sug, i) => (
                <button key={i} onClick={() => setSelectedSlot(sug.time)} className={`w-full text-left p-3 rounded-lg border transition-colors ${selectedSlot === sug.time ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:bg-gray-50"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-sm">{sug.time}</span>
                    <span className="text-xs text-green-600 font-medium">{sug.score}% match</span>
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5">{sug.reason}</p>
                </button>
              ))}
            </div>
          </Card>
          <Card>
            <h3 className="font-semibold text-gray-900 mb-3">Booking Summary</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-gray-500">Service</span><span className="font-medium">{services.find(s => s.id === serviceType)?.name}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Time</span><span className="font-medium">{selectedSlot || "Not selected"}</span></div>
              <div className="flex justify-between"><span className="text-gray-500">Resource</span><span className="font-medium">{resources.find(r => r.id === resource)?.name}</span></div>
              {groupBooking && <div className="flex justify-between"><span className="text-gray-500">Group Size</span><span className="font-medium">{groupSize} people</span></div>}
            </div>
            <Button className="w-full mt-4" onClick={onBook} disabled={!selectedSlot}>Confirm Booking</Button>
          </Card>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   8. RESOURCE CALENDAR
   ============================================================================ */

/**
 * Resource booking calendar with availability indicators.
 */
export const ResourceCalendar = () => {
  const resources = [
    { id: "room1", name: "Room A", type: "Meeting Room", available: true, bookedToday: 3 },
    { id: "room2", name: "Room B", type: "Meeting Room", available: false, bookedToday: 5 },
    { id: "room3", name: "Room C", type: "Virtual", available: true, bookedToday: 2 },
    { id: "desk1", name: "Desk 1", type: "Hot Desk", available: true, bookedToday: 1 },
    { id: "desk2", name: "Desk 2", type: "Hot Desk", available: true, bookedToday: 0 },
  ];
  const bookings = [
    { resource: "Room A", time: "9:00 - 10:30", title: "Team Standup" },
    { resource: "Room A", time: "2:00 - 3:30", title: "Client Meeting" },
    { resource: "Room B", time: "10:00 - 12:00", title: "Workshop" },
    { resource: "Room B", time: "1:00 - 2:00", title: "Interview" },
    { resource: "Room C", time: "11:00 - 11:30", title: "Remote Check-in" },
  ];
  return (
    <div className="h-full flex">
      <div className="w-64 border-r border-gray-200 overflow-y-auto">
        <div className="p-3 border-b border-gray-200"><h3 className="font-semibold text-sm text-gray-900">Resources</h3></div>
        {resources.map((r) => (
          <div key={r.id} className="p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer">
            <div className="flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${r.available ? "bg-green-400" : "bg-red-400"}`} />
              <div>
                <p className="text-sm font-medium">{r.name}</p>
                <p className="text-xs text-gray-500">{r.type} · {r.bookedToday} booked today</p>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-8 gap-2">
          <div className="text-center text-xs text-gray-500 py-2">Time</div>
          {["9AM","10AM","11AM","12PM","1PM","2PM","3PM","4PM"].map((h) => <div key={h} className="text-center text-xs text-gray-500 py-2">{h}</div>)}
          {resources.map((r) => (
            <React.Fragment key={r.id}>
              <div className="text-xs font-medium text-gray-700 flex items-center">{r.name}</div>
              {Array.from({ length: 8 }, (_, i) => {
                const hour = i + 9;
                const booking = bookings.find((b) => b.resource === r.name && parseInt(b.time) === hour);
                const isNow = hour === new Date().getHours();
                return (
                  <button key={i} onClick={() => !booking && alert(`Book ${r.name} at ${hour}:00`)} className={`relative rounded-lg border text-xs py-4 transition-colors ${booking ? "border-blue-300 bg-blue-50" : !r.available ? "border-gray-200 bg-gray-50 opacity-50" : isNow ? "border-blue-400 bg-blue-50/50 hover:bg-blue-100" : "border-gray-200 hover:bg-gray-50"}`}>
                    {booking && <div className="p-1"><p className="font-medium text-blue-800 truncate">{booking.title}</p><p className="text-blue-600 text-[10px]">{booking.time}</p></div>}
                    {!booking && !isNow && <span className="text-gray-300">Available</span>}
                  </button>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   9. GROUP BOOKING WIDGET
   ============================================================================ */

/**
 * Group booking interface with waitlist support.
 */
export const GroupBookingWidget = ({ capacity = 10 }) => {
  const [spots, setSpots] = useState(4);
  const [participants, setParticipants] = useState([
    { id: 1, name: "Alice Johnson", email: "alice@example.com", confirmed: true },
    { id: 2, name: "Bob Smith", email: "bob@example.com", confirmed: true },
    { id: 3, name: "Carol White", email: "carol@example.com", confirmed: false },
    { id: 4, name: "David Lee", email: "david@example.com", confirmed: true },
  ]);
  const [waitlist, setWaitlist] = useState([
    { id: 101, name: "Emma Davis", email: "emma@example.com" },
    { id: 102, name: "Frank Brown", email: "frank@example.com" },
  ]);
  const [showWaitlist, setShowWaitlist] = useState(false);
  const availableSpots = capacity - participants.length;

  return (
    <Card>
      <h3 className="font-semibold text-gray-900 mb-4">Group Booking</h3>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="bg-blue-50 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold text-blue-600">{capacity}</p>
          <p className="text-xs text-blue-700">Total Capacity</p>
        </div>
        <div className="bg-green-50 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold text-green-600">{availableSpots}</p>
          <p className="text-xs text-green-700">Available Spots</p>
        </div>
        <div className="bg-yellow-50 rounded-lg p-3 text-center">
          <p className="text-2xl font-bold text-yellow-600">{waitlist.length}</p>
          <p className="text-xs text-yellow-700">On Waitlist</p>
        </div>
      </div>
      <div className="mb-5">
        <label className="text-sm font-medium text-gray-700 mb-2 block">Reserve Spots</label>
        <div className="flex items-center gap-3">
          <Button variant="secondary" size="sm" onClick={() => setSpots(Math.max(1, spots - 1))}>-</Button>
          <span className="text-xl font-bold w-8 text-center">{spots}</span>
          <Button variant="secondary" size="sm" onClick={() => setSpots(Math.min(availableSpots, spots + 1))}>+</Button>
        </div>
      </div>
      <div className="mb-4">
        <h4 className="text-sm font-medium text-gray-700 mb-2">Participants ({participants.length}/{capacity})</h4>
        <div className="space-y-2">
          {participants.map((p) => (
            <div key={p.id} className="flex items-center gap-3 p-2 bg-gray-50 rounded-lg">
              <Avatar initials={p.name.split(" ").map(n => n[0]).join("")} size={28} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{p.name}</p>
                <p className="text-xs text-gray-500">{p.email}</p>
              </div>
              <Badge variant={p.confirmed ? "success" : "warning"}>{p.confirmed ? "Confirmed" : "Pending"}</Badge>
            </div>
          ))}
        </div>
      </div>
      <div className="mb-4">
        <button onClick={() => setShowWaitlist(!showWaitlist)} className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-900">
          <Icon d={showWaitlist ? ICONS.chevronDown : ICONS.chevronRight} size={16} /> Waitlist ({waitlist.length})
        </button>
        {showWaitlist && (
          <div className="mt-2 space-y-2">
            {waitlist.map((w) => (
              <div key={w.id} className="flex items-center gap-3 p-2 bg-yellow-50 rounded-lg">
                <Avatar initials={w.name.split(" ").map(n => n[0]).join("")} size={28} color="bg-yellow-500" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{w.name}</p>
                  <p className="text-xs text-gray-500">{w.email}</p>
                </div>
                <div className="flex gap-1">
                  <Button variant="ghost" size="sm" className="!p-1 text-green-600" onClick={() => { if (participants.length < capacity) { setParticipants([...participants, { ...w, confirmed: true }]); setWaitlist(waitlist.filter((wl) => wl.id !== w.id)); } }}><Icon d={ICONS.check} size={16} /></Button>
                  <Button variant="ghost" size="sm" className="!p-1 text-red-600" onClick={() => setWaitlist(waitlist.filter((wl) => wl.id !== w.id))}><Icon d={ICONS.x} size={16} /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="flex gap-2">
        <Button className="flex-1" disabled={availableSpots < 1}>Join Booking</Button>
        <Button variant="secondary" onClick={() => setShowWaitlist(true)}>Join Waitlist</Button>
      </div>
    </Card>
  );
};

/* ============================================================================
   10. REMINDER SETTINGS
   ============================================================================ */

/**
 * Configure per-booking and per-channel reminders.
 */
export const ReminderSettings = () => {
  const [timings, setTimings] = useState({ "1-week": true, "1-day": true, "1-hour": true, "15-min": false });
  const [channels, setChannels] = useState({ email: true, sms: true, whatsapp: false, voice: false, push: true });
  const [customTemplates, setCustomTemplates] = useState({ email: "Hi {name}, your appointment is in {time}.", sms: "Reminder: {service} on {date} at {time}" });
  const [testRecipient, setTestRecipient] = useState("");
  const toggle = (obj, setObj, key) => setObj({ ...obj, [key]: !obj[key] });

  return (
    <div className="space-y-6">
      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Timing</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {Object.entries(timings).map(([key, val]) => (
            <label key={key} className="flex items-center gap-2 p-3 border border-gray-200 rounded-lg cursor-pointer hover:bg-gray-50">
              <input type="checkbox" checked={val} onChange={() => toggle(timings, setTimings, key)} className="rounded" />
              <span className="text-sm">{key.replace("-", " ")}</span>
            </label>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Channels</h3>
        <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Object.entries(channels).map(([ch, val]) => (
            <label key={ch} className={`flex flex-col items-center gap-2 p-4 border rounded-lg cursor-pointer transition-colors ${val ? "border-blue-500 bg-blue-50" : "border-gray-200 hover:bg-gray-50"}`}>
              <input type="checkbox" checked={val} onChange={() => toggle(channels, setChannels, ch)} className="rounded" />
              <ChannelIcon channel={ch} size={24} />
              <span className="text-xs font-medium capitalize">{ch}</span>
            </label>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Message Templates</h3>
        <div className="space-y-4">
          {Object.entries(customTemplates).map(([ch, template]) => (
            <div key={ch}>
              <label className="text-sm font-medium text-gray-700 mb-1 block">{ch.charAt(0).toUpperCase() + ch.slice(1)}</label>
              <TextArea value={template} onChange={(e) => setCustomTemplates({ ...customTemplates, [ch]: e.target.value })} rows={3} className="!mb-0" />
              <p className="text-xs text-gray-400 mt-1">Variables: {"{name}"}, {"{date}"}, {"{time}"}, {"{service}"}</p>
            </div>
          ))}
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-gray-900 mb-3">Test Reminder</h3>
        <div className="flex items-end gap-3">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 mb-1 block">Send test to</label>
            <Input value={testRecipient} onChange={(e) => setTestRecipient(e.target.value)} placeholder="email or phone" />
          </div>
          <Button variant="secondary">Send Test</Button>
        </div>
      </Card>
    </div>
  );
};

/* ============================================================================
   11. CALL LOG
   ============================================================================ */

/**
 * Table of all calls with details and actions.
 */
export const CallLog = () => {
  return (
    <Card padding={false}>
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Call History</h3>
        <Button variant="secondary" size="sm"><Icon d={ICONS.filter} size={14} /> Filter</Button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Direction</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Contact</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Duration</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Status</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Time</th>
              <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Recording</th>
              <th className="text-right py-3 px-4 text-xs font-medium text-gray-500 uppercase">Actions</th>
            </tr>
          </thead>
          <tbody>
            {mockCallLogs.map((call) => (
              <tr key={call.id} className="border-b border-gray-50 hover:bg-gray-50">
                <td className="py-3 px-4">
                  <span className={`inline-flex items-center gap-1 ${call.direction === "inbound" ? "text-green-600" : "text-blue-600"}`}>
                    <Icon d={call.direction === "inbound" ? ICONS.phoneIn : ICONS.phoneOut} size={16} />
                    <span className="capitalize">{call.direction}</span>
                  </span>
                </td>
                <td className="py-3 px-4">
                  <div>
                    <p className="font-medium">{call.contact}</p>
                    <p className="text-xs text-gray-500">{call.phone}</p>
                  </div>
                </td>
                <td className="py-3 px-4">{call.duration}</td>
                <td className="py-3 px-4">
                  <Badge variant={call.status === "completed" ? "success" : call.status === "missed" ? "danger" : "default"}>{call.status}</Badge>
                </td>
                <td className="py-3 px-4 text-gray-600">{call.time}</td>
                <td className="py-3 px-4">
                  {call.recording ? <button className="text-blue-600 hover:text-blue-800 text-xs flex items-center gap-1"><Icon d={ICONS.play} size={14} /> Listen</button> : <span className="text-gray-400 text-xs">-</span>}
                </td>
                <td className="py-3 px-4 text-right">
                  <div className="flex items-center justify-end gap-1">
                    <Button variant="ghost" size="sm" className="!p-1.5"><Icon d={ICONS.phone} size={14} /></Button>
                    <Button variant="ghost" size="sm" className="!p-1.5"><Icon d={ICONS.eye} size={14} /></Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
};

/* ============================================================================
   12. CALL SCRIPT EDITOR
   ============================================================================ */

/**
 * Create and edit call scripts with a step builder.
 */
export const CallScriptEditor = ({ script }) => {
  const [steps, setSteps] = useState([
    { id: 1, type: "talk", content: "Hello! Thank you for calling BookMe. How can I help you today?" },
    { id: 2, type: "prompt", content: "Are you calling about a new booking or existing appointment?", options: ["New Booking", "Existing Appointment"] },
    { id: 3, type: "talk", content: "I can help you with that. Let me look up your account." },
    { id: 4, type: "transfer", content: "Transferring you to the billing department." },
    { id: 5, type: "note", content: "Log: Customer needed help with billing inquiry. Issue resolved." },
  ]);
  const [previewMode, setPreviewMode] = useState(false);

  const addStep = (type) => { setSteps([...steps, { id: Date.now(), type, content: "", options: type === "prompt" ? ["Option 1", "Option 2"] : undefined }]); };
  const removeStep = (id) => setSteps(steps.filter((s) => s.id !== id));
  const updateStep = (id, field, value) => setSteps(steps.map((s) => s.id === id ? { ...s, [field]: value } : s));
  const moveStep = (id, direction) => {
    const idx = steps.findIndex((s) => s.id === id);
    if (idx + direction < 0 || idx + direction >= steps.length) return;
    const ns = [...steps]; [ns[idx], ns[idx + direction]] = [ns[idx + direction], ns[idx]]; setSteps(ns);
  };
  const stepTypeColor = (type) => ({ talk: "primary", prompt: "success", transfer: "purple", note: "gray" }[type] || "gray");

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-gray-900">{script?.name || "Untitled Script"}</h3>
          <p className="text-sm text-gray-500">{steps.length} steps</p>
        </div>
        <div className="flex gap-2">
          <Button variant={previewMode ? "primary" : "secondary"} size="sm" onClick={() => setPreviewMode(!previewMode)}>
            <Icon d={previewMode ? ICONS.edit : ICONS.play} size={14} /> {previewMode ? "Edit" : "Preview"}
          </Button>
          <Button variant="secondary" size="sm"><Icon d={ICONS.save} size={14} /> Save</Button>
        </div>
      </div>
      {!previewMode && (
        <div className="flex gap-2 flex-wrap">
          <span className="text-sm text-gray-500 mr-1">Add step:</span>
          {["talk", "prompt", "transfer", "note"].map((type) => (
            <Button key={type} variant="secondary" size="sm" onClick={() => addStep(type)}>{type.charAt(0).toUpperCase() + type.slice(1)}</Button>
          ))}
        </div>
      )}
      <div className="space-y-3">
        {steps.map((step, idx) => (
          <Card key={step.id} className={previewMode ? "opacity-80" : ""}>
            <div className="flex items-start gap-3">
              <div className="flex flex-col items-center gap-1">
                <span className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold bg-${stepTypeColor(step.type)}-100 text-${stepTypeColor(step.type)}-700`}>{idx + 1}</span>
                {!previewMode && (
                  <div className="flex flex-col gap-0.5">
                    <button onClick={() => moveStep(step.id, -1)} disabled={idx === 0} className="text-gray-400 hover:text-gray-600 disabled:opacity-30"><Icon d={ICONS.arrowUp} size={12} /></button>
                    <button onClick={() => moveStep(step.id, 1)} disabled={idx === steps.length - 1} className="text-gray-400 hover:text-gray-600 disabled:opacity-30"><Icon d={ICONS.arrowDown} size={12} /></button>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <Badge variant={stepTypeColor(step.type)}>{step.type}</Badge>
                  {!previewMode && <Button variant="ghost" size="sm" className="!p-1 text-red-500 ml-auto" onClick={() => removeStep(step.id)}><Icon d={ICONS.trash} size={14} /></Button>}
                </div>
                {previewMode ? <p className="text-sm text-gray-700">{step.content}</p> : <TextArea value={step.content} onChange={(e) => updateStep(step.id, "content", e.target.value)} rows={2} className="!mb-0" />}
                {step.type === "prompt" && step.options && (
                  <div className="flex gap-2 mt-2 flex-wrap">
                    {step.options.map((opt, i) => (
                      <span key={i} className={`px-3 py-1 rounded-full text-xs ${previewMode ? "bg-blue-100 text-blue-700" : "border border-dashed border-gray-300 text-gray-400"}`}>{opt}</span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   13. BROADCAST COMPOSER
   ============================================================================ */

/**
 * Send broadcast messages across multiple channels.
 */
export const BroadcastComposer = () => {
  const [channels, setChannels] = useState({ email: true, sms: false, whatsapp: false, push: false });
  const [audience, setAudience] = useState("segment");
  const [scheduleMode, setScheduleMode] = useState("now");
  const [message, setMessage] = useState("");
  const [subject, setSubject] = useState("");
  const [selectedSegment, setSelectedSegment] = useState("vip");
  const [template, setTemplate] = useState("none");

  const segments = [
    { id: "vip", name: "VIP Customers", count: 245 },
    { id: "new", name: "New Customers (30d)", count: 512 },
    { id: "active", name: "Active Users", count: 1890 },
    { id: "churn", name: "At Risk", count: 87 },
  ];
  const templates = [
    { id: "none", name: "Custom Message" },
    { id: "promo", name: "Promotional Offer" },
    { id: "reminder", name: "Appointment Reminder" },
    { id: "welcome", name: "Welcome Series" },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Compose Broadcast</h3>
        <div className="mb-5">
          <label className="text-sm font-medium text-gray-700 mb-2 block">Channels</label>
          <div className="flex gap-3">
            {Object.entries(channels).map(([ch, active]) => (
              <button key={ch} onClick={() => setChannels({ ...channels, [ch]: !active })} className={`flex items-center gap-2 px-4 py-2.5 rounded-lg border transition-colors ${active ? "border-blue-500 bg-blue-50 text-blue-700" : "border-gray-200 text-gray-500 hover:bg-gray-50"}`}>
                <ChannelIcon channel={ch} size={18} />
                <span className="text-sm capitalize">{ch}</span>
              </button>
            ))}
          </div>
        </div>
        <div className="mb-5">
          <label className="text-sm font-medium text-gray-700 mb-1 block">Template</label>
          <Select value={template} onChange={(e) => setTemplate(e.target.value)} options={templates} />
        </div>
        {channels.email && <div className="mb-4"><Input label="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Email subject line" /></div>}
        <div className="mb-4">
          <TextArea label="Message" value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Write your broadcast message..." rows={6} />
          <p className="text-xs text-gray-400 mt-1">{message.length} characters</p>
        </div>
      </Card>
      <Card>
        <h3 className="font-semibold text-gray-900 mb-4">Audience</h3>
        <Select value={audience} onChange={(e) => setAudience(e.target.value)} options={[{ value: "all", label: "All Customers" }, { value: "segment", label: "By Segment" }, { value: "tag", label: "By Tag" }, { value: "custom", label: "Custom List" }]} className="mb-3" />
        {audience === "segment" && (
          <div className="space-y-2">
            {segments.map((seg) => (
              <label key={seg.id} className={`flex items-center justify-between p-3 border rounded-lg cursor-pointer ${selectedSegment === seg.id ? "border-blue-500 bg-blue-50" : "border-gray-200"}`}>
                <input type="radio" name="segment" checked={selectedSegment === seg.id} onChange={() => setSelectedSegment(seg.id)} className="hidden" />
                <span className="text-sm font-medium">{seg.name}</span>
                <Badge variant="info">{seg.count.toLocaleString()}</Badge>
              </label>
            ))}
          </div>
        )}
      </Card>
      <Card>
        <h3 className="font-semibold text-gray-900 mb-3">Schedule</h3>
        <div className="flex gap-2 mb-3">
          <Button variant={scheduleMode === "now" ? "primary" : "secondary"} size="sm" onClick={() => setScheduleMode("now")}>Send Now</Button>
          <Button variant={scheduleMode === "later" ? "primary" : "secondary"} size="sm" onClick={() => setScheduleMode("later")}>Schedule</Button>
        </div>
        {scheduleMode === "later" && <div className="flex gap-3"><Input type="date" className="flex-1" /><Input type="time" className="w-32" /></div>}
      </Card>
      <div className="flex gap-3">
        <Button variant="secondary" className="flex-1"><Icon d={ICONS.eye} size={16} /> Preview</Button>
        <Button className="flex-1" disabled={!message.trim()}><Icon d={ICONS.send} size={16} /> Send Broadcast</Button>
      </div>
    </div>
  );
};

/* ============================================================================
   14. QUICK REPLIES MANAGER
   ============================================================================ */

/**
 * Manage quick reply buttons per channel.
 */
export const QuickRepliesManager = () => {
  const [quickReplies, setQuickReplies] = useState([
    { id: 1, label: "Book Now", shortcut: "/book", channels: ["whatsapp", "web"], order: 1 },
    { id: 2, label: "Check Hours", shortcut: "/hours", channels: ["sms", "whatsapp"], order: 2 },
    { id: 3, label: "Pricing Info", shortcut: "/price", channels: ["email", "sms"], order: 3 },
    { id: 4, label: "Talk to Agent", shortcut: "/agent", channels: ["whatsapp"], order: 4 },
  ]);
  const [editing, setEditing] = useState(null);
  const [newLabel, setNewLabel] = useState("");
  const channelList = ["email", "sms", "whatsapp", "web"];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Quick Replies</h3>
        <Button size="sm" onClick={() => { setEditing("new"); setNewLabel(""); }}><Icon d={ICONS.plus} size={14} /> Add</Button>
      </div>
      {editing === "new" && (
        <Card className="border-blue-200 bg-blue-50/50">
          <h4 className="font-medium text-sm mb-3">New Quick Reply</h4>
          <div className="space-y-3">
            <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Button label" />
            <Input placeholder="Shortcut (e.g. /book)" />
            <div className="flex gap-2 flex-wrap">
              {channelList.map((ch) => <label key={ch} className="flex items-center gap-1.5 text-sm"><input type="checkbox" className="rounded" /><span className="capitalize">{ch}</span></label>)}
            </div>
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { setQuickReplies([...quickReplies, { id: Date.now(), label: newLabel || "New Reply", shortcut: "/new", channels: ["web"], order: quickReplies.length + 1 }]); setEditing(null); setNewLabel(""); }}>Save</Button>
              <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}
      <div className="space-y-2">
        {quickReplies.map((qr) => (
          <Card key={qr.id} className="!py-3">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-1">
                {[...Array(2)].map((_, i) => <button key={i} className="text-gray-400 hover:text-gray-600 p-0.5"><Icon d={ICONS.moreVertical} size={14} /></button>)}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium">{qr.label}</p>
                <p className="text-xs text-gray-500">Shortcut: {qr.shortcut}</p>
              </div>
              <div className="flex gap-1">
                {channelList.map((ch) => <Badge key={ch} variant={qr.channels.includes(ch) ? "primary" : "gray"} className="capitalize text-[10px]">{ch}</Badge>)}
              </div>
              <Button variant="ghost" size="sm" className="!p-1.5" onClick={() => setEditing(qr.id)}><Icon d={ICONS.edit} size={14} /></Button>
              <Button variant="ghost" size="sm" className="!p-1.5 text-red-500" onClick={() => setQuickReplies(quickReplies.filter((q) => q.id !== qr.id))}><Icon d={ICONS.trash} size={14} /></Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   15. CANNED RESPONSES MANAGER
   ============================================================================ */

/**
 * Manage canned responses with search and categories.
 */
export const CannedResponsesManager = () => {
  const [responses, setResponses] = useState(mockCannedResponses);
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [editing, setEditing] = useState(null);
  const [newLabel, setNewLabel] = useState("");
  const [newContent, setNewContent] = useState("");
  const categories = ["all", ...new Set(mockCannedResponses.map((r) => r.category))];

  const filtered = responses.filter((r) => {
    if (categoryFilter !== "all" && r.category !== categoryFilter) return false;
    if (search && !r.label.toLowerCase().includes(search.toLowerCase()) && !r.content.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Canned Responses</h3>
        <Button size="sm" onClick={() => { setEditing("new"); setNewLabel(""); setNewContent(""); }}><Icon d={ICONS.plus} size={14} /> New Response</Button>
      </div>
      <div className="flex gap-3">
        <div className="relative flex-1">
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Icon d={ICONS.search} size={16} /></span>
          <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search responses..." className="input w-full rounded-lg border border-gray-300 pl-9 pr-4 py-2 text-sm focus:border-blue-500 focus:outline-none" />
        </div>
        <Select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} options={categories} className="!w-auto" />
      </div>
      {editing && (
        <Card className="border-blue-200 bg-blue-50/50">
          <h4 className="font-medium text-sm mb-3">{editing === "new" ? "New Response" : "Edit Response"}</h4>
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <Input value={newLabel} onChange={(e) => setNewLabel(e.target.value)} placeholder="Label" />
              <Input placeholder="Shortcut (e.g. /oo)" />
            </div>
            <Input placeholder="Category" />
            <TextArea value={newContent} onChange={(e) => setNewContent(e.target.value)} placeholder="Response content..." rows={4} className="!mb-0" />
            <div className="flex gap-2">
              <Button size="sm" onClick={() => { if (editing === "new") setResponses([...responses, { id: Date.now(), label: newLabel || "New", shortcut: "/new", category: "General", content: newContent }]); setEditing(null); setNewLabel(""); setNewContent(""); }}>Save</Button>
              <Button variant="secondary" size="sm" onClick={() => setEditing(null)}>Cancel</Button>
            </div>
          </div>
        </Card>
      )}
      <div className="space-y-2">
        {filtered.map((r) => (
          <Card key={r.id} className="!py-3">
            <div className="flex items-center gap-3">
              <Badge variant="purple">{r.shortcut}</Badge>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{r.label}</p>
                <p className="text-xs text-gray-500 truncate">{r.content}</p>
              </div>
              <Badge variant="info">{r.category}</Badge>
              <span className="text-xs text-gray-400">0 uses</span>
              <Button variant="ghost" size="sm" className="!p-1.5" onClick={() => setEditing(r.id)}><Icon d={ICONS.edit} size={14} /></Button>
              <Button variant="ghost" size="sm" className="!p-1.5 text-red-500" onClick={() => setResponses(responses.filter((x) => x.id !== r.id))}><Icon d={ICONS.trash} size={14} /></Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

/* ============================================================================
   16. PIPELINE KANBAN
   ============================================================================ */

/**
 * Kanban board for customer pipeline with drag-and-drop.
 * Supports native HTML5 drag-and-drop API.
 */
export const PipelineKanban = ({ deals = mockDeals, stages = pipelineStages, onMoveDeal }) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [draggedDeal, setDraggedDeal] = useState(null);

  const stageDeals = useMemo(() => {
    const result = {};
    stages.forEach((s) => { result[s.id] = []; });
    deals.forEach((d) => { if (result[d.stage]) result[d.stage].push(d); });
    return result;
  }, [deals, stages]);

  const filteredIds = useMemo(() => {
    if (!searchQuery) return null;
    const q = searchQuery.toLowerCase();
    return new Set(deals.filter((d) => d.title.toLowerCase().includes(q) || d.customer.toLowerCase().includes(q) || d.tags.some((t) => t.toLowerCase().includes(q))).map((d) => d.id));
  }, [deals, searchQuery]);

  const onDragStart = (deal) => (e) => { e.dataTransfer.setData("text/plain", JSON.stringify(deal)); setDraggedDeal(deal); };
  const onDragOver = (e) => { e.preventDefault(); };
  const onDrop = (stageId) => (e) => {
    e.preventDefault();
    try {
      const deal = JSON.parse(e.dataTransfer.getData("text/plain"));
      onMoveDeal?.(deal.id, stageId);
    } catch (err) { /* noop */ }
    setDraggedDeal(null);
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Pipeline</h2>
        <span className="text-sm text-gray-500">{deals.length} deals · ${deals.reduce((s, d) => s + d.value, 0).toLocaleString()} total</span>
        <div className="flex-1 max-w-xs ml-auto">
          <div className="relative">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"><Icon d={ICONS.search} size={16} /></span>
            <input type="text" placeholder="Search deals..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="input w-full rounded-lg border border-gray-300 pl-9 pr-4 py-1.5 text-sm focus:border-blue-500 focus:outline-none" />
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-x-auto overflow-y-hidden">
        <div className="flex h-full gap-4 p-4 min-w-max">
          {stages.map((stage) => (
            <div key={stage.id} onDragOver={onDragOver} onDrop={onDrop(stage.id)} className={`w-72 flex flex-col rounded-xl border ${draggedDeal ? "border-blue-300 bg-blue-50/30" : "border-gray-200 bg-gray-50/50"}`}>
              <div className={`p-3 rounded-t-xl ${stage.color}`}>
                <div className="flex items-center justify-between">
                  <h3 className="font-semibold text-sm text-gray-800">{stage.label}</h3>
                  <span className="text-xs text-gray-500 bg-white/60 px-2 py-0.5 rounded-full">{stageDeals[stage.id]?.length || 0}</span>
                </div>
              </div>
              <div className="flex-1 overflow-y-auto p-2 space-y-2 min-h-[100px]">
                {stageDeals[stage.id]?.filter((d) => !filteredIds || filteredIds.has(d.id)).map((deal) => (
                  <div key={deal.id} draggable onDragStart={onDragStart(deal)} className="card !p-3 rounded-lg border border-gray-200 bg-white shadow-sm cursor-grab hover:shadow-md transition-all hover:border-blue-300">
                    <div className="flex items-start justify-between mb-1.5">
                      <h4 className="text-sm font-medium text-gray-900 leading-tight pr-2">{deal.title}</h4>
                      <span className="text-xs text-gray-400 whitespace-nowrap">#{deal.id}</span>
                    </div>
                    <p className="text-xs text-gray-600 mb-2">{deal.customer}</p>
                    <div className="flex items-center gap-1.5 mb-2">
                      {deal.tags.map((tag) => <Badge key={tag} variant="info" className="text-[10px]">{tag}</Badge>)}
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                      <span className="text-sm font-bold text-gray-900">${deal.value.toLocaleString()}</span>
                      <span className="text-xs text-gray-500">{deal.probability}%</span>
                    </div>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Icon d={ICONS.calendar} size={12} /> {deal.dueDate}</span>
                      {deal.activity > 0 && <span className="text-xs text-blue-600 flex items-center gap-0.5"><Icon d={ICONS.activity} size={12} /> {deal.activity}</span>}
                    </div>
                  </div>
                ))}
              </div>
              <div className="p-2">
                <Button variant="ghost" size="sm" className="w-full !text-gray-500 hover:text-gray-700"><Icon d={ICONS.plus} size={14} /> Add Deal</Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   17. DEAL DETAIL PANEL
   ============================================================================ */

/**
 * Slide-out panel with deal info, activity timeline, and actions.
 */
export const DealDetailPanel = ({ deal, onClose, onMoveStage }) => {
  const [activeTab, setActiveTab] = useState("info");

  if (!deal) return null;

  const activityLog = [
    { id: 1, type: "call", title: "Call with Alice Johnson", description: "Discussed terms and pricing", time: "Today, 10:30 AM" },
    { id: 2, type: "email", title: "Proposal sent", description: "Enterprise license proposal", time: "Yesterday, 3:00 PM" },
    { id: 3, type: "meeting", title: "Demo meeting", description: "Product demo with stakeholders", time: "Mar 28, 2:00 PM" },
    { id: 4, type: "note", title: "Internal note", description: "Budget approved up to $20K", time: "Mar 27, 11:00 AM" },
    { id: 5, type: "payment", title: "Initial payment", description: "$5,000 deposit received", time: "Mar 26, 9:00 AM" },
  ];

  const dealTasks = [
    { id: 1, title: "Send revised proposal", dueDate: "Apr 5", status: "pending" },
    { id: 2, title: "Schedule follow-up call", dueDate: "Apr 8", status: "pending" },
    { id: 3, title: "Draft contract", dueDate: "Apr 12", status: "in-progress" },
  ];

  return (
    <div className="h-full flex flex-col bg-white shadow-xl">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h3 className="font-semibold text-gray-900">Deal Details</h3>
        <Button variant="ghost" size="sm" onClick={onClose}><Icon d={ICONS.x} size={18} /></Button>
      </div>
      <div className="flex border-b border-gray-200 px-4">
        {["info", "activity", "tasks", "documents"].map((tab) => (
          <Tab key={tab} active={activeTab === tab} onClick={() => setActiveTab(tab)}>{tab.charAt(0).toUpperCase() + tab.slice(1)}</Tab>
        ))}
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {activeTab === "info" && (
          <div className="space-y-5">
            <div>
              <h4 className="text-lg font-semibold text-gray-900">{deal.title}</h4>
              <p className="text-sm text-gray-500 mt-1">{deal.customer}</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Deal Value</p><p className="text-xl font-bold text-gray-900">${deal.value.toLocaleString()}</p></div>
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Probability</p><p className="text-xl font-bold text-gray-900">{deal.probability}%</p></div>
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Stage</p><p className="text-sm font-medium capitalize">{deal.stage.replace("-", " ")}</p></div>
              <div className="bg-gray-50 rounded-lg p-3"><p className="text-xs text-gray-500">Due Date</p><p className="text-sm font-medium">{deal.dueDate}</p></div>
            </div>
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Tags</h5>
              <div className="flex gap-1.5 flex-wrap">{deal.tags.map((tag) => <Badge key={tag} variant="info">{tag}</Badge>)}</div>
            </div>
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Contact</h5>
              <div className="flex items-center gap-2">
                <Avatar initials={deal.contact.split(" ").map(n => n[0]).join("")} size={32} />
                <div>
                  <p className="text-sm font-medium">{deal.contact}</p>
                  <p className="text-xs text-gray-500">{deal.customer}</p>
                </div>
              </div>
            </div>
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Move Stage</h5>
              <Select value={deal.stage} onChange={(e) => onMoveStage?.(deal.id, e.target.value)} options={pipelineStages.map((s) => ({ value: s.id, label: s.label }))} />
            </div>
          </div>
        )}
        {activeTab === "activity" && (
          <div className="space-y-0">
            {activityLog.map((item, idx) => (
              <div key={item.id} className="flex gap-3 pb-4 relative">
                {idx < activityLog.length - 1 && <div className="absolute left-[15px] top-8 bottom-0 w-0.5 bg-gray-200" />}
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 ${item.type === "call" ? "bg-purple-100 text-purple-600" : item.type === "email" ? "bg-blue-100 text-blue-600" : item.type === "meeting" ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-600"}`}>
                  <Icon d={ICONS[item.type] || ICONS.clipboard} size={14} />
                </div>
                <div className="flex-1 pb-1">
                  <p className="text-sm font-medium">{item.title}</p>
                  <p className="text-xs text-gray-500">{item.description}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{item.time}</p>
                </div>
              </div>
            ))}
          </div>
        )}
        {activeTab === "tasks" && (
          <div className="space-y-3">
            {dealTasks.map((task) => (
              <div key={task.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <input type="checkbox" className="rounded" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="text-xs text-gray-500">Due {task.dueDate}</p>
                </div>
                <Badge variant={task.status === "in-progress" ? "warning" : "default"}>{task.status}</Badge>
              </div>
            ))}
          </div>
        )}
        {activeTab === "documents" && (
          <div className="space-y-2">
            {[
              { name: "Proposal_v2.pdf", size: "2.4 MB", date: "Mar 28" },
              { name: "Contract_draft.docx", size: "156 KB", date: "Mar 27" },
              { name: "Pricing_sheet.xlsx", size: "89 KB", date: "Mar 25" },
            ].map((doc) => (
              <div key={doc.name} className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50">
                <Icon d={ICONS.file} size={20} className="text-gray-400" />
                <div className="flex-1">
                  <p className="text-sm font-medium">{doc.name}</p>
                  <p className="text-xs text-gray-500">{doc.size} · {doc.date}</p>
                </div>
                <Button variant="ghost" size="sm"><Icon d={ICONS.download} size={14} /></Button>
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="p-3 border-t border-gray-200 flex items-center gap-2 flex-wrap">
        <Button variant="secondary" size="sm"><Icon d={ICONS.phone} size={14} /> Log Call</Button>
        <Button variant="secondary" size="sm"><Icon d={ICONS.mail} size={14} /> Send Email</Button>
        <Button variant="secondary" size="sm"><Icon d={ICONS.calendar} size={14} /> Schedule</Button>
        <Button variant="secondary" size="sm"><Icon d={ICONS.clipboard} size={14} /> Add Note</Button>
      </div>
    </div>
  );
};

/* ============================================================================
   18. TASK MANAGER
   ============================================================================ */

/**
 * Task management with list and kanban views.
 */
export const TaskManager = () => {
  const [tasks, setTasks] = useState([
    { id: 1, title: "Follow up with Alice", description: "Check in on proposal status", type: "call", dueDate: "2026-04-05", priority: "high", assignee: "Sarah M.", status: "todo" },
    { id: 2, title: "Send proposal to Beta Inc", description: "Revised enterprise proposal", type: "email", dueDate: "2026-04-03", priority: "high", assignee: "James K.", status: "in-progress" },
    { id: 3, title: "Schedule demo for Gamma", description: "Product demo with Gamma LLC team", type: "meeting", dueDate: "2026-04-08", priority: "medium", assignee: "Lisa T.", status: "todo" },
    { id: 4, title: "Update contract template", description: "Revise terms for new clients", type: "note", dueDate: "2026-04-01", priority: "low", assignee: "Sarah M.", status: "done" },
    { id: 5, title: "Process payment for Delta", description: "Final invoice for integration work", type: "payment", dueDate: "2026-03-30", priority: "high", assignee: "James K.", status: "todo" },
  ]);
  const [view, setView] = useState("list");
  const [filterStatus, setFilterStatus] = useState("all");
  const [filterPriority, setFilterPriority] = useState("all");
  const [showCreate, setShowCreate] = useState(false);
  const [newTask, setNewTask] = useState({ title: "", description: "", type: "task", dueDate: "", priority: "medium", assignee: "" });

  const columns = [
    { id: "todo", label: "To Do", color: "bg-gray-100" },
    { id: "in-progress", label: "In Progress", color: "bg-yellow-50" },
    { id: "done", label: "Done", color: "bg-green-50" },
  ];

  const filtered = tasks.filter((t) => {
    if (filterStatus !== "all" && t.status !== filterStatus) return false;
    if (filterPriority !== "all" && t.priority !== filterPriority) return false;
    return true;
  });

  const createTask = () => {
    if (!newTask.title.trim()) return;
    setTasks([...tasks, { id: Date.now(), ...newTask }]);
    setNewTask({ title: "", description: "", type: "task", dueDate: "", priority: "medium", assignee: "" });
    setShowCreate(false);
  };

  const markDone = (id) => setTasks(tasks.map((t) => t.id === id ? { ...t, status: "done" } : t));

  const priorityColor = (p) => ({ high: "danger", medium: "warning", low: "default" }[p] || "default");

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900">Tasks</h2>
        <div className="flex items-center gap-2">
          <div className="flex bg-gray-100 rounded-lg p-0.5">
            <button onClick={() => setView("list")} className={`px-3 py-1.5 text-xs font-medium rounded-md ${view === "list" ? "bg-white shadow-sm" : "text-gray-500"}`}>List</button>
            <button onClick={() => setView("kanban")} className={`px-3 py-1.5 text-xs font-medium rounded-md ${view === "kanban" ? "bg-white shadow-sm" : "text-gray-500"}`}>Board</button>
          </div>
          <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} options={[{ value: "all", label: "All Status" }, { value: "todo", label: "To Do" }, { value: "in-progress", label: "In Progress" }, { value: "done", label: "Done" }]} className="!w-auto" />
          <Select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} options={[{ value: "all", label: "All Priority" }, { value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} className="!w-auto" />
          <Button size="sm" onClick={() => setShowCreate(!showCreate)}><Icon d={ICONS.plus} size={14} /> New</Button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-4">
        {showCreate && (
          <Card className="mb-4 border-blue-200 bg-blue-50/50">
            <h4 className="font-medium text-sm mb-3">New Task</h4>
            <div className="grid grid-cols-2 gap-3">
              <Input value={newTask.title} onChange={(e) => setNewTask({ ...newTask, title: e.target.value })} placeholder="Task title" className="col-span-2" />
              <TextArea value={newTask.description} onChange={(e) => setNewTask({ ...newTask, description: e.target.value })} placeholder="Description..." rows={2} className="col-span-2 !mb-0" />
              <Input type="date" value={newTask.dueDate} onChange={(e) => setNewTask({ ...newTask, dueDate: e.target.value })} />
              <Select value={newTask.priority} onChange={(e) => setNewTask({ ...newTask, priority: e.target.value })} options={[{ value: "high", label: "High" }, { value: "medium", label: "Medium" }, { value: "low", label: "Low" }]} />
              <Input value={newTask.assignee} onChange={(e) => setNewTask({ ...newTask, assignee: e.target.value })} placeholder="Assignee" />
              <Select value={newTask.type} onChange={(e) => setNewTask({ ...newTask, type: e.target.value })} options={[{ value: "task", label: "Task" }, { value: "call", label: "Call" }, { value: "email", label: "Email" }, { value: "meeting", label: "Meeting" }]} />
            </div>
            <div className="flex gap-2 mt-3">
              <Button size="sm" onClick={createTask}>Create</Button>
              <Button variant="secondary" size="sm" onClick={() => setShowCreate(false)}>Cancel</Button>
            </div>
          </Card>
        )}
        {view === "list" ? (
          <div className="space-y-2">
            {filtered.map((task) => (
              <div key={task.id} className={`card !p-4 rounded-lg border ${task.status === "done" ? "opacity-60" : ""}`}>
                <div className="flex items-start gap-3">
                  <input type="checkbox" checked={task.status === "done"} onChange={() => markDone(task.id)} className="mt-1 rounded" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className={`text-sm font-medium ${task.status === "done" ? "line-through text-gray-400" : "text-gray-900"}`}>{task.title}</p>
                      <Badge variant={priorityColor(task.priority)}>{task.priority}</Badge>
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5">{task.description}</p>
                    <div className="flex items-center gap-3 mt-2">
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Icon d={ICONS.calendar} size={12} /> {task.dueDate}</span>
                      <span className="text-xs text-gray-400">{task.assignee}</span>
                      <span className="text-xs text-gray-400 capitalize">{task.type}</span>
                    </div>
                  </div>
                  <Badge variant={task.status === "done" ? "success" : task.status === "in-progress" ? "warning" : "default"}>{task.status}</Badge>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-3 gap-4 h-full">
            {columns.map((col) => (
              <div key={col.id} className={`rounded-xl border ${col.color} flex flex-col`}>
                <div className="p-3 flex items-center justify-between">
                  <h3 className="font-semibold text-sm">{col.label}</h3>
                  <span className="text-xs text-gray-500">{filtered.filter((t) => t.status === col.id).length}</span>
                </div>
                <div className="flex-1 overflow-y-auto p-2 space-y-2">
                  {filtered.filter((t) => t.status === col.id).map((task) => (
                    <div key={task.id} className="card !p-3 rounded-lg border border-gray-200 bg-white">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="text-sm font-medium">{task.title}</p>
                        <Badge variant={priorityColor(task.priority)}>{task.priority}</Badge>
                      </div>
                      <p className="text-xs text-gray-500 mb-2">{task.description}</p>
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-gray-400">{task.dueDate}</span>
                        {col.id !== "done" && <Button variant="ghost" size="sm" className="!p-1 text-green-600" onClick={() => markDone(task.id)}><Icon d={ICONS.check} size={14} /></Button>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

/* ============================================================================
   19. CONTACT TIMELINE
   ============================================================================ */

/**
 * Full customer timeline showing all interactions chronologically.
 */
export const ContactTimeline = ({ customerName = "Alice Johnson" }) => {
  const [filterType, setFilterType] = useState("all");

  const filtered = useMemo(() => {
    if (filterType === "all") return mockTimeline;
    return mockTimeline.filter((t) => t.type === filterType);
  }, [filterType]);

  const colorMap = { call: "purple", email: "blue", booking: "green", payment: "yellow", note: "gray", message: "emerald" };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center gap-3">
        <h2 className="text-lg font-semibold text-gray-900">Timeline</h2>
        <span className="text-sm text-gray-500">{customerName}</span>
        <div className="flex items-center gap-2 ml-auto">
          <Select value={filterType} onChange={(e) => setFilterType(e.target.value)} options={[{ value: "all", label: "All Types" }, { value: "call", label: "Calls" }, { value: "email", label: "Emails" }, { value: "booking", label: "Bookings" }, { value: "message", label: "Messages" }, { value: "payment", label: "Payments" }, { value: "note", label: "Notes" }]} className="!w-auto" />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-6">
        <div className="max-w-2xl mx-auto relative">
          <div className="absolute left-[15px] top-0 bottom-0 w-0.5 bg-gray-200" />
          <div className="space-y-6">
            {filtered.map((item) => (
              <div key={item.id} className="flex gap-4 relative">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 bg-${colorMap[item.type] || "gray"}-100`}>
                  <Icon d={ICONS[item.icon] || ICONS.clipboard} size={14} className={item.color} />
                </div>
                <div className="flex-1 pb-4">
                  <div className="card !p-4 rounded-lg border border-gray-200 bg-white shadow-sm hover:shadow-md transition-shadow cursor-pointer">
                    <div className="flex items-center justify-between mb-1">
                      <h4 className="text-sm font-semibold text-gray-900">{item.title}</h4>
                      <span className="text-xs text-gray-400 whitespace-nowrap">{item.time}</span>
                    </div>
                    <p className="text-sm text-gray-600">{item.description}</p>
                    <div className="flex gap-2 mt-2">
                      <Badge variant={item.type === "call" ? "purple" : item.type === "email" ? "primary" : item.type === "booking" ? "success" : item.type === "payment" ? "warning" : "gray"}>{item.type}</Badge>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   20. CHANNEL ANALYTICS
   ============================================================================ */

/**
 * Per-channel performance analytics dashboard.
 */
export const ChannelAnalytics = () => {
  const channelData = [
    { channel: "email", sent: 1240, delivered: 1198, read: 876, avgResponse: "2.4h", cost: "$24.80", preference: 35 },
    { channel: "sms", sent: 890, delivered: 887, read: 845, avgResponse: "12 min", cost: "$17.80", preference: 25 },
    { channel: "whatsapp", sent: 650, delivered: 648, read: 612, avgResponse: "8 min", cost: "$0", preference: 20 },
    { channel: "voice", sent: 120, delivered: 98, read: 0, avgResponse: "4 min", cost: "$48.00", preference: 12 },
    { channel: "social", sent: 340, delivered: 338, read: 210, avgResponse: "1.2h", cost: "$0", preference: 8 },
  ];

  const dailyData = [
    { day: "Mon", email: 45, sms: 30, whatsapp: 20, voice: 5, social: 15 },
    { day: "Tue", email: 52, sms: 28, whatsapp: 25, voice: 8, social: 18 },
    { day: "Wed", email: 38, sms: 35, whatsapp: 22, voice: 4, social: 12 },
    { day: "Thu", email: 60, sms: 32, whatsapp: 28, voice: 6, social: 20 },
    { day: "Fri", email: 55, sms: 40, whatsapp: 30, voice: 7, social: 22 },
    { day: "Sat", email: 20, sms: 15, whatsapp: 10, voice: 2, social: 8 },
    { day: "Sun", email: 15, sms: 10, whatsapp: 8, voice: 1, social: 5 },
  ];

  const maxVal = Math.max(...dailyData.map((d) => d.email + d.sms + d.whatsapp + d.voice + d.social));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <h3 className="font-semibold text-gray-900 mb-4">Messages by Day</h3>
          <div className="flex items-end gap-2 h-48">
            {dailyData.map((d) => {
              const total = d.email + d.sms + d.whatsapp + d.voice + d.social;
              const h = Math.round((total / maxVal) * 100);
              return (
                <div key={d.day} className="flex-1 flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500">{total}</span>
                  <div className="w-full rounded-t-md bg-gradient-to-t from-blue-400 to-blue-300" style={{ height: `${h}%` }} />
                  <span className="text-xs text-gray-500">{d.day}</span>
                </div>
              );
            })}
          </div>
        </Card>
        <Card>
          <h3 className="font-semibold text-gray-900 mb-4">Channel Preference</h3>
          <div className="space-y-3">
            {channelData.map((ch) => (
              <div key={ch.channel} className="flex items-center gap-3">
                <ChannelIcon channel={ch.channel} size={20} />
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium capitalize">{ch.channel}</span>
                    <span className="text-xs text-gray-500">{ch.preference}%</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${ch.preference}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <Card padding={false}>
        <div className="p-4 border-b border-gray-200"><h3 className="font-semibold text-gray-900">Channel Performance</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Channel</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Sent</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Delivered</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Read</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Avg Response</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Cost</th>
              </tr>
            </thead>
            <tbody>
              {channelData.map((ch) => (
                <tr key={ch.channel} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-4"><div className="flex items-center gap-2"><ChannelIcon channel={ch.channel} size={18} /><span className="font-medium capitalize">{ch.channel}</span></div></td>
                  <td className="py-3 px-4">{ch.sent.toLocaleString()}</td>
                  <td className="py-3 px-4">{ch.delivered.toLocaleString()}</td>
                  <td className="py-3 px-4">{ch.read.toLocaleString()}</td>
                  <td className="py-3 px-4">{ch.avgResponse}</td>
                  <td className="py-3 px-4 font-medium">{ch.cost}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

/* ============================================================================
   21. AGENT PERFORMANCE
   ============================================================================ */

/**
 * Agent performance stats dashboard.
 */
export const AgentPerformance = () => {
  const agents = [
    { id: 1, name: "Sarah M.", avatar: "SM", color: "bg-blue-500", conversations: 48, avgResponse: "1.2 min", resolutionRate: 94, satisfaction: 4.8, active: 3 },
    { id: 2, name: "James K.", avatar: "JK", color: "bg-green-500", conversations: 62, avgResponse: "2.1 min", resolutionRate: 89, satisfaction: 4.5, active: 5 },
    { id: 3, name: "Lisa T.", avatar: "LT", color: "bg-purple-500", conversations: 35, avgResponse: "0.8 min", resolutionRate: 97, satisfaction: 4.9, active: 2 },
    { id: 4, name: "Mike R.", avatar: "MR", color: "bg-orange-500", conversations: 41, avgResponse: "3.5 min", resolutionRate: 85, satisfaction: 4.2, active: 4 },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: "Total Conversations", value: "186", change: "+12%" },
          { label: "Avg Response Time", value: "1.9 min", change: "-0.3 min" },
          { label: "Resolution Rate", value: "91%", change: "+3%" },
          { label: "Customer Satisfaction", value: "4.6", change: "+0.2" },
        ].map((stat) => (
          <Card key={stat.label}>
            <p className="text-sm text-gray-500">{stat.label}</p>
            <p className="text-2xl font-bold text-gray-900 mt-1">{stat.value}</p>
            <span className="text-xs font-medium text-green-600">{stat.change}</span>
          </Card>
        ))}
      </div>
      <Card padding={false}>
        <div className="p-4 border-b border-gray-200"><h3 className="font-semibold text-gray-900">Agent Stats</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Agent</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Conversations</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Avg Response</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Resolution</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Satisfaction</th>
                <th className="text-left py-3 px-4 text-xs font-medium text-gray-500 uppercase">Active Now</th>
              </tr>
            </thead>
            <tbody>
              {agents.map((agent) => (
                <tr key={agent.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <Avatar initials={agent.avatar} size={32} color={agent.color} />
                      <span className="font-medium">{agent.name}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">{agent.conversations}</td>
                  <td className="py-3 px-4">{agent.avgResponse}</td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-16 h-2 bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 rounded-full" style={{ width: `${agent.resolutionRate}%` }} />
                      </div>
                      <span className="text-xs">{agent.resolutionRate}%</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <span className="flex items-center gap-1">
                      <Icon d={ICONS.star} size={14} className="text-yellow-500 fill-yellow-500" />
                      {agent.satisfaction}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <span className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${agent.active > 0 ? "bg-green-400" : "bg-gray-300"}`} />
                      {agent.active}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

/* ============================================================================
   22. CHANNEL SETUP
   ============================================================================ */

/**
 * Configure each communication channel.
 */
export const ChannelSetup = () => {
  const [channels, setChannels] = useState([
    { id: "email", name: "Email", provider: "SMTP", enabled: true, connected: true, apiKey: "sk-****-****-****" },
    { id: "sms", name: "SMS", provider: "Twilio", enabled: true, connected: true, apiKey: "AC****" },
    { id: "whatsapp", name: "WhatsApp", provider: "WhatsApp Business API", enabled: true, connected: false, apiKey: "" },
    { id: "voice", name: "Voice", provider: "Twilio", enabled: false, connected: false, apiKey: "" },
    { id: "social", name: "Social", provider: "Custom", enabled: false, connected: false, apiKey: "" },
  ]);
  const [testingId, setTestingId] = useState(null);

  const toggle = (id) => setChannels(channels.map((c) => c.id === id ? { ...c, enabled: !c.enabled } : c));
  const updateKey = (id, key) => setChannels(channels.map((c) => c.id === id ? { ...c, apiKey: key } : c));
  const testConnection = (id) => {
    setTestingId(id);
    setTimeout(() => {
      setTestingId(null);
      setChannels(channels.map((c) => c.id === id ? { ...c, connected: true } : c));
    }, 2000);
  };

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="font-semibold text-gray-900 mb-2">Channel Configuration</h3>
        <p className="text-sm text-gray-500">Connect and configure your communication channels</p>
      </Card>
      {channels.map((ch) => (
        <Card key={ch.id}>
          <div className="flex items-start gap-4">
            <div className="flex items-center gap-3">
              <ChannelIcon channel={ch.id} size={24} />
              <div>
                <h4 className="font-semibold text-gray-900">{ch.name}</h4>
                <p className="text-xs text-gray-500">{ch.provider}</p>
              </div>
            </div>
            <div className="flex-1 ml-8 space-y-3">
              <div>
                <label className="text-xs font-medium text-gray-700 mb-1 block">API Key</label>
                <div className="flex items-center gap-2">
                  <Input type="password" value={ch.apiKey} onChange={(e) => updateKey(ch.id, e.target.value)} placeholder="Enter API key..." className="!mb-0" />
                  <Button variant="secondary" size="sm" onClick={() => testConnection(ch.id)} disabled={testingId === ch.id || !ch.apiKey}>
                    {testingId === ch.id ? <><Icon d={ICONS.refreshCw} size={14} className="animate-spin" /> Testing</> : <><Icon d={ICONS.refreshCw} size={14} /> Test</>}
                  </Button>
                </div>
              </div>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${ch.connected ? "bg-green-400" : "bg-gray-300"}`} />
                    <span className="text-xs text-gray-500">{ch.connected ? "Connected" : "Disconnected"}</span>
                  </div>
                  {testingId === ch.id && (
                    <span className="text-xs text-green-600 flex items-center gap-1">
                      <Icon d={ICONS.checkCircle} size={14} /> Connection successful!
                    </span>
                  )}
                </div>
                <Toggle checked={ch.enabled} onChange={() => toggle(ch.id)} />
              </div>
            </div>
          </div>
        </Card>
      ))}
    </div>
  );
};
