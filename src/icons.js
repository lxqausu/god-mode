const paths = {
  play: '<path d="M9 15c2-7 7-11 13-12 0 6-4 11-11 13zM8 13l-5-1 4-4h4m1 8 1 5 4-4v-4M3 21l4-4m-4 0 2-2m2 6 2-2"/><circle cx="16" cy="9" r="1.4"/>',
  pause: '<path d="M8 6v12m8-12v12" stroke-width="3"/>',
  tour: '<path d="M7 4l12 8-12 8z"/>',
  tools:
    '<path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/>',
  snap: '<path d="M3 7h4l2-3h6l2 3h4v13H3z"/><circle cx="12" cy="13" r="4"/>',
  hide: '<path d="M2 12Q12 -3 22 12 12 27 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  planet:
    '<g transform="rotate(-30 18 18)"><circle cx="18" cy="18" r="10"/><path d="M8 15C-14 20 27 26 35 18Q35 16 28 15M11 12q7 3 14 1"/></g>',
  heart: '<path d="M18 31C-11 11 9-2 18 11 27-2 47 11 18 31Z"/><path d="M8 18h6l3-4 3 8 2-4h6"/>',
  warp: '<circle cx="18" cy="18" r="5"/><path d="M18 9V2m0 25v7M9 18H2m25 0h7M7 7l5 5m12 12 5 5M7 29l5-5m12-12 5-5M6 13l-2-1m26 11 2 1M13 30l-1 2M23 6l1-2"/>',
  audio: '<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
  muted: '<path d="M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5"/>',
  fullscreen: '<path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/>',
  exit: '<path d="M9 4v5H4m11-5v5h5M4 15h5v5m6 0v-5h5"/>',
  camera: '<rect x="2" y="6" width="13" height="12" rx="2.5"/><path d="m15 10 6-3v10l-6-3"/>',
  prev: '<path d="m14 6-6 6 6 6"/>',
  next: '<path d="m10 6 6 6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9.5"/><path d="M9.1 9a3 3 0 1 1 4.7 2.6c-1 .6-1.8 1-1.8 2.5m0 2.7v.1"/>',
  close: '<path d="M6 6l12 12M6 18 18 6"/>',
  mouse: '<rect x="5" y="2" width="14" height="20" rx="7"/><path d="M12 6v4"/>',
  sun:
    '<circle cx="18" cy="18" r="8.2"/>' +
    Array.from(
      { length: 12 },
      (_, i) =>
        '<path transform="rotate(' + i * 30 + ' 18 18)" d="M18 6.5V' + (i % 2 ? 4.4 : 1.8) + '"/>',
    ).join(''),
  burst:
    '<path d="M18 2l1.4 12L26 9l-4.6 7.4L34 18l-12.6 1.6L27 27l-7.6-5L18 34l-1.6-12L9 27l5.6-7.4L2 18l12-1.6L9 9l7.4 5Z"/><path d="M28 8l1-1M7 29l1-1m20 0 1 1M7 7l1 1"/>',
  hole: '<g transform="rotate(-24 18 18)"><circle cx="18" cy="18" r="9.5"/><path d="M8 15C-9 20 9 23 24 21c11-1 13-4 4-6M1.6 18.5c4 2 25 1 32-1M10 12Q18 0 27 12"/></g>',
  galaxy:
    '<g transform="rotate(-33 18 18)"><ellipse cx="18" cy="18" rx="3.4" ry="2.1"/><path d="M19 23c-14 2-18-9-2-13 14-3 24 9 5 16M17 13C31 11 35 22 19 26 5 29-5 17 14 10M2 14Q7 5 23 6M34 22q-5 9-21 8"/></g>',
  trail:
    '<path d="M3 28Q10 15 22 13M7 32q8-11 18-12M4 21Q10 12 16 10M26 2q1 9 9 10-8 1-9 10-1-9-9-10 8-1 9-10Z"/><circle cx="18" cy="27" r="1.1"/><circle cx="6" cy="9" r="1"/>',
  rest: '<path d="M4 12h16"/>',
}
export function icon(name, scene = false) {
  const size = scene ? 36 : 24
  return `<svg aria-hidden="true" viewBox="0 0 ${size} ${size}" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round">${paths[name]}</svg>`
}
