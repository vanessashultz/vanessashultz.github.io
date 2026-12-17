import type { Landmark } from '../planets'

/**
 * One line icon per outpost, on a 24-unit grid, stroked with round caps (so a
 * zero-length segment draws a dot). Original drawings, kept deliberately simple
 * so they read at a glance when floating in a beacon.
 */
export const GLYPHS: Record<Landmark, string> = {
  bubble: 'M5 5h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8l-5 4v-4H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z',
  controller:
    'M7 8h10a4 4 0 0 1 4 4v1.5a3 3 0 0 1-5.3 1.9L14.5 14h-5l-1.2 1.4A3 3 0 0 1 3 13.5V12a4 4 0 0 1 4-4z M7 10.5v3 M5.5 12h3 M15.5 11.5h0 M17.5 13h0',
  house: 'M3 11l9-7 9 7 M5 9.5V20h14V9.5 M10 20v-5h4v5',
  paw: 'M12 13.5c-3 0-5.5 3-5.5 5 0 1.6 1.6 2 3 1.3.9-.4 1.7-.6 2.5-.6s1.6.2 2.5.6c1.4.7 3 .3 3-1.3 0-2-2.5-5-5.5-5z M5.5 10.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0z M8.5 6a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0z M12.5 6a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0z M15.5 10.5a1.5 2 0 1 0 3 0 1.5 2 0 1 0-3 0z',
  mountain: 'M2 20l7-12 4 6 3-4 6 10z M7.5 10.5l1.5 1.5 1.5-1.5',
  cap: 'M2 9.5l10-5 10 5-10 5z M6 11.5V16c0 1.6 2.7 3 6 3s6-1.4 6-3v-4.5 M22 9.5V15',
  note: 'M9 17.5V5.5l11-2.5v12 M9 17.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0z M20 15a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  laptop: 'M5 5h14v10H5z M2 19h20l-2.5-4h-15z',
  flower:
    'M14 12a2 2 0 1 1-4 0 2 2 0 0 1 4 0z M12 10C10 7 10.5 4 12 3c1.5 1 2 4 0 7z M12 14c-2 3-1.5 6 0 7 1.5-1 2-4 0-7z M10 12c-3-2-6-1.5-7 0 1 1.5 4 2 7 0z M14 12c3-2 6-1.5 7 0-1 1.5-4 2-7 0z',
  heart: 'M12 20s-8-4.5-8-10.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 8 2.5C20 15.5 12 20 12 20z',
  card: 'M3 6h18v12H3z M3 10h18 M7 14.5h4',
  truck:
    'M2 6.5h11v9.5H2z M13 9.5h4l4 3.5v3h-8 M7.5 18a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z M18.5 18a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0z',
  kiosk: 'M7 3h10v12H7z M10 15v6 M14 15v6 M6 21h12 M10 11h4',
  martini: 'M4 4h16l-8 9z M12 13v7 M8 20h8 M15 7.5l3-4',
  mic: 'M9 5a3 3 0 0 1 6 0v5a3 3 0 0 1-6 0z M5.5 10a6.5 6.5 0 0 0 13 0 M12 16.5V21 M9 21h6',
  crystal: 'M12 2l6 7-6 13-6-13z M6 9h12 M9.5 9L12 22l2.5-13',
}
