const shapes: Record<string, string> = {
  sound: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-9v.4"/>',
  back: '<path d="M5 8h4M5 8V4m0 4a9 9 0 1 1-1 6"/><path d="m8 12 1-1v5m7-5h-3v2q4-.6 3 2-1 2-3 .5" stroke-width="1.15"/>',
  play: '<path d="M7 4 20 12 7 20Z" fill="currentColor"/>',
  pause: '<path d="M7 5h3v14H7zM14 5h3v14h-3z" fill="currentColor"/>',
  restart: '<path d="M4 4v6h6M4 10a8.35 8.35 0 1 1 .8 6"/>',
  close: '<path d="M5 5 19 19M19 5 5 19"/>',
  record: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3.3"/><path d="M5 11q.6-5 6-6m2 14q5-.6 6-6M12 12h.01"/>',
  music: '<path d="M8 17V5l13-3v12M8 9l13-3"/><ellipse cx="5" cy="18" rx="3.1" ry="2.6" transform="rotate(-20 5 18)"/><ellipse cx="18" cy="15" rx="3.1" ry="2.6" transform="rotate(-20 18 15)"/>',
  keys: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="M7 4v16m5-16v16m5-16v16"/><path d="M7 5v8m5-8v8m5-8v8" stroke-width="2.7"/>',
  layers: '<path d="M2 18c6 0 6-12 12-12M2 13c4 0 5-7 8-8M6 20c4-1 6-10 10-10M19 3v5m-2.5-2.5h5M19 14v4"/><ellipse cx="16.5" cy="19" rx="2.6" ry="2" transform="rotate(-20 16.5 19)"/>',
  trio: '<path d="M6 17V8l7-3v10m0-10 7-3v10"/><ellipse cx="4" cy="18" rx="2.5" ry="2"/><ellipse cx="11" cy="16" rx="2.5" ry="2"/><ellipse cx="18" cy="13" rx="2.5" ry="2"/>',
  stack: '<path d="m2 7 10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5"/>',
  wave: '<path d="M2 10v4m3-7v10M8 3v18m4-14v10m4-12v14m3-11v8m3-6v4"/>',
};
shapes.forward = shapes.back!.replace('<path ', '<path transform="translate(24 0) scale(-1 1)" ');
export function icon(name: string) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + shapes[name] + '</svg>';
}
