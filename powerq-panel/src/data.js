// Modelo de datos simulado del panel PowerQ (sin conexión a un equipo real)
export const ACC = 10; // la simulación corre 10 veces más rápido
export const MIN = 6e4;
export const DAY = 864e5;

let seed = 605;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

export const fullMin = (load) => Math.min(20, 2000 / load);
export const autonomy = (d) => Math.max(0, Math.round((d.batt / 100) * fullMin(d.load)));
export const noise = (d, t) => d.base + Math.sin(t / 7000) * 0.5 + (rnd() - 0.5) * 1.4;

export const fmtT = (t) => new Date(t).toLocaleTimeString('es-PA', { hour: 'numeric', minute: '2-digit' });
export const fmtD = (t) => new Date(t).toLocaleDateString('es-PA', { weekday: 'short', day: 'numeric', month: 'short' });
export const fmtDay = (t) => new Date(t).toLocaleDateString('es-PA', { day: 'numeric', month: 'short' });
export const dur = (s) =>
  s < 60 ? `${Math.round(s)} s` : s < 3600 ? `${Math.round(s / 60)} min` : `${Math.floor(s / 3600)} h ${Math.round((s % 3600) / 60)} min`;
export const ago = (t) => {
  const m = (Date.now() - t) / MIN;
  if (m < 1) return 'ahora';
  if (m < 60) return `hace ${Math.round(m)} min`;
  if (m < 1440) return `hace ${Math.round(m / 60)} h`;
  return `hace ${Math.round(m / 1440)} d`;
};
export const sameDay = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

export const TYPES = {
  apagon: { name: 'Apagón', icon: 'plugoff', tip: 'Apagón: se fue la luz por completo (0 V) y el No Break tuvo que usar su batería.' },
  bajon: { name: 'Bajón de voltaje', icon: 'wave', tip: 'Bajón: el voltaje bajó del umbral por unos segundos sin llegar a cortarse. Pasa mucho cuando llueve o arranca un aire acondicionado.' },
  pico: { name: 'Pico de voltaje', icon: 'up', tip: 'Pico: el voltaje subió más de lo normal (más de 127 V) por unos segundos. El No Break lo filtra para proteger tus equipos.' },
};

export const eventTitle = (e) =>
  e.type === 'apagon' ? `Apagón de ${dur(e.dur)}` : e.type === 'bajon' ? `Bajón a ${e.vmin} V` : `Pico de ${e.vmax} V`;

export const eventDetail = (e) => {
  if (e.type === 'apagon')
    return e.bmin <= 0 ? 'El respaldo se agotó; los equipos se apagaron' : `Respaldo con batería · mínimo ${e.bmin} %`;
  if (e.type === 'bajon') return `Duró ${dur(e.dur)} · equipos protegidos`;
  return `Duró ${dur(e.dur)} · el No Break filtró el pico`;
};

export const msgOut = (d, t, b) =>
  `Se fue la luz en ${d.name}, ${d.place} (${fmtT(t)}). Tu equipo está respaldando con batería: ${b} %, autonomía estimada ${Math.round((b / 100) * fullMin(d.load))} min.`;
export const msgBack = (d, t, s, bmin) =>
  `Volvió la luz en ${d.name} (${fmtT(t)}). El corte duró ${dur(s)} y la batería bajó a ${bmin} %. Ya se está recargando.`;
export const msgDip = (d, v, s) =>
  `Bajón de voltaje en ${d.name}: la entrada bajó a ${v} V durante ${dur(s)}. Tus equipos siguieron protegidos.`;
export const msgLow = (d) =>
  `Batería baja en ${d.name}: queda ${Math.round(d.batt)} % (≈ ${autonomy(d)} min). Guarda tu trabajo y apaga los equipos con calma.`;

export function createModel(now) {
  const devs = [
    { id: 'tienda', name: 'Tienda El Sol', model: 'PowerQ NB605', place: 'La Chorrera', load: 145, cap: 300, base: 120.6,
      serial: 'PQ-605-018442', rssi: -58, health: 92, warranty: '12 nov 2027' },
    { id: 'casa', name: 'Casa', model: 'PowerQ One + UPS existente', place: 'Arraiján', load: 90, cap: 360, base: 119.4,
      serial: 'PQ-ONE-007310', rssi: -66, health: 81, warranty: '3 mar 2027' },
  ].map((d) => ({ ...d, batt: 100, mode: 'red', hist: [], online: true, dip: null }));

  const midnight = new Date(now);
  midnight.setHours(0, 0, 0, 0);
  const ev = [];
  devs.forEach((d) => {
    for (let day = 0; day < 60; day++) {
      const d0 = midnight.getTime() - day * DAY;
      if (rnd() < (d.id === 'tienda' ? 0.3 : 0.22)) {
        const t = d0 + (12 + rnd() * 8) * 3600e3;
        const s = 60 * (3 + Math.round(rnd() ** 2 * 95));
        ev.push({ dev: d.id, type: 'apagon', t, dur: s, bmin: Math.max(0, Math.round(100 - (s / 60 / fullMin(d.load)) * 100)) });
      }
      const nb = Math.floor(rnd() * 3.2);
      for (let i = 0; i < nb; i++)
        ev.push({ dev: d.id, type: 'bajon', t: d0 + (7 + rnd() * 15) * 3600e3, dur: 2 + Math.round(rnd() * 38), vmin: Math.round(92 + rnd() * 12) });
      if (rnd() < 0.15)
        ev.push({ dev: d.id, type: 'pico', t: d0 + rnd() * 24 * 3600e3, dur: 1 + Math.round(rnd() * 4), vmax: Math.round(127 + rnd() * 7) });
    }
  });
  const events = ev.filter((e) => e.t + e.dur * 1000 < now - 10 * MIN).sort((a, b) => b.t - a.t);

  devs.forEach((d) => {
    const last = events.find((e) => e.dev === d.id && e.type === 'apagon');
    d.since = last ? last.t + last.dur * 1000 : now - 30 * DAY;
    for (let i = 0; i < 60; i++) d.hist.push(noise(d, now - (60 - i) * 1000));
    d.v = d.hist[59];
  });

  const alerts = [];
  events
    .filter((e) => e.t > now - 3 * DAY)
    .forEach((e) => {
      const d = devs.find((x) => x.id === e.dev);
      if (e.type === 'apagon') {
        alerts.push({ dev: d.id, kind: 'out', t: e.t, txt: msgOut(d, e.t, 100) });
        alerts.push({ dev: d.id, kind: 'back', t: e.t + e.dur * 1000, txt: msgBack(d, e.t + e.dur * 1000, e.dur, e.bmin) });
      } else if (e.type === 'bajon') alerts.push({ dev: d.id, kind: 'dip', t: e.t, txt: msgDip(d, e.vmin, e.dur) });
    });
  alerts.sort((a, b) => a.t - b.t);
  return { devs, events, alerts, unread: 2 };
}

// Serie de 24 horas (cada 5 minutos) armada con los eventos del equipo
export function daySeries(d, events, now) {
  const step = 5 * MIN;
  const mine = events.filter((e) => e.dev === d.id && e.t + e.dur * 1000 > now - DAY);
  return Array.from({ length: 288 }, (_, k) => {
    const t = now - DAY + k * step;
    const h = new Date(t).getHours() + new Date(t).getMinutes() / 60;
    const n = Math.sin(k * 12.9898 + d.base) * 43758.5453;
    let v = d.base - 2.4 * Math.max(0, Math.sin(((h - 9) / 12) * Math.PI)) + (n - Math.floor(n) - 0.5) * 1.2;
    for (const e of mine) {
      if (e.t < t + step && e.t + e.dur * 1000 > t) v = e.type === 'apagon' ? 0 : e.type === 'bajon' ? Math.min(v, e.vmin) : Math.max(v, e.vmax);
    }
    if (d.mode === 'bat' && t >= d.outAt) v = 0;
    return v;
  });
}
