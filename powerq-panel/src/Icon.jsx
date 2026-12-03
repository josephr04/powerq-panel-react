const P = {
  panel: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  history: 'M3 12a9 9 0 1 0 3-6.7M3 4v4h4M12 7v5l3 2',
  bell: 'M6 16v-5a6 6 0 1 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0',
  device: 'M7 3h10a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM10 7h4M9 12h6M12 17h.01',
  bolt: 'M13 2 4 14h7l-1 8 9-12h-7z',
  plugoff: 'M9 2v4M15 2v4M6 6h12v4a6 6 0 0 1-12 0zM12 16v6M3 3l18 18',
  wave: 'M3 12h4l2-6 4 12 2-6h6',
  up: 'M4 17l6-6 4 4 6-8M15 7h5v5',
  check: 'M5 12l5 5 9-10',
  chat: 'M4 5h16v11H9l-5 4z',
  send: 'M4 12 20 4l-6 16-3-7z',
  x: 'M6 6l12 12M18 6 6 18',
  plus: 'M12 5v14M5 12h14',
  copy: 'M9 9h11v11H9zM5 15H4V4h11v1',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  battery: 'M3 7h15v10H3zM21 10v4M6 10v4M9 10v4',
  info: 'M12 22a10 10 0 1 1 0-20 10 10 0 0 1 0 20zM12 16v-5M12 8h.01',
};

export default function Icon({ n, s = 20 }) {
  return (
    <svg viewBox="0 0 24 24" width={s} height={s} fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={P[n]} />
    </svg>
  );
}
