import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import * as M from './data.js';
import Icon from './Icon.jsx';
import Chatbot from './Chatbot.jsx';
import LandingPage from './LandingPage.jsx';

const VIEWS = { panel: 'Panel en tiempo real', historial: 'Historial de energía', alertas: 'Alertas por WhatsApp', equipos: 'Mis equipos' };
const NAV = [
  ['panel', 'Panel', 'panel', 'Lo que está pasando ahora mismo con tu energía.'],
  ['historial', 'Historial', 'history', 'Todos los apagones, bajones y picos que registró el equipo.'],
  ['alertas', 'Alertas', 'bell', 'Elige qué avisos te llegan por WhatsApp y a qué número.'],
  ['equipos', 'Equipos', 'device', 'Tus No Break PowerQ vinculados a esta cuenta.'],
];
const DEF_CFG = { phone: '+507 6555-0142', on: { out: true, back: true, low: true, dip: true, week: false }, low: 20, vlow: 105 };
const TOGGLES = [
  ['out', 'Se fue la luz', 'Aviso inmediato cuando el equipo pasa a batería'],
  ['back', 'Volvió la luz', 'Con la duración del corte y la batería usada'],
  ['low', 'Batería baja', 'Cuando la batería baja del límite que elijas'],
  ['dip', 'Bajón de voltaje', 'Cuando la entrada baja del umbral configurado'],
  ['week', 'Resumen semanal', 'Cada lunes: apagones, tiempo sin luz y bajones'],
];
const KIND = { out: 'Se fue la luz', back: 'Volvió la luz', low: 'Batería baja', dip: 'Bajón de voltaje', test: 'Mensaje de prueba', ok: 'PowerQ' };

const load = (k, f) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : f; } catch { return f; } };
const save = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };

function useSize(ref) {
  const [s, setS] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setS({ w: e.contentRect.width, h: e.contentRect.height }));
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return s;
}

// Texto con línea punteada que explica un término al pasar el cursor o tocarlo
function Tip({ t, children }) {
  return <span className="term" data-tip={t} tabIndex={0}>{children}</span>;
}
// Ícono (i) con explicación
function Info({ t }) {
  return <span className="info" data-tip={t} tabIndex={0} role="img" aria-label="Más información"><Icon n="info" s={17} /></span>;
}

// Capa única que muestra la explicación del elemento con data-tip bajo el cursor o con el foco
function TipLayer() {
  const [tip, setTip] = useState(null);
  const [pos, setPos] = useState(null);
  const box = useRef(null);
  useEffect(() => {
    let cur = null;
    const show = (el) => {
      if (el === cur) return;
      cur = el;
      setPos(null);
      setTip({ text: el.getAttribute('data-tip'), r: el.getBoundingClientRect() });
    };
    const hide = () => { if (cur) { cur = null; setTip(null); } };
    const find = (e) => (e.target && e.target.closest ? e.target.closest('[data-tip]') : null);
    const over = (e) => { const el = find(e); if (el) show(el); else hide(); };
    const focus = (e) => { const el = find(e); if (el) show(el); };
    const key = (e) => { if (e.key === 'Escape') hide(); };
    document.addEventListener('mouseover', over);
    document.addEventListener('focusin', focus);
    document.addEventListener('focusout', hide);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', hide, true);
    window.addEventListener('resize', hide);
    return () => {
      document.removeEventListener('mouseover', over);
      document.removeEventListener('focusin', focus);
      document.removeEventListener('focusout', hide);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', hide, true);
      window.removeEventListener('resize', hide);
    };
  }, []);
  useLayoutEffect(() => {
    if (!tip || !box.current) return;
    const w = box.current.offsetWidth, h = box.current.offsetHeight, r = tip.r;
    let top = r.top - h - 12, below = false;
    if (top < 8) { top = r.bottom + 12; below = true; }
    const left = Math.min(Math.max(8, r.left + r.width / 2 - w / 2), window.innerWidth - w - 8);
    const ax = Math.min(Math.max(14, r.left + r.width / 2 - left), w - 14);
    setPos({ left, top, below, ax });
  }, [tip]);
  if (!tip) return null;
  return (
    <div ref={box} role="tooltip" className={'tip' + (pos && pos.below ? ' below' : '')}
      style={pos ? { left: pos.left, top: pos.top, '--ax': pos.ax + 'px' } : { left: -9999, top: 0 }}>
      {tip.text}
    </div>
  );
}

function useHashView() {
  const get = () => (VIEWS[location.hash.slice(1)] ? location.hash.slice(1) : 'landing');
  const [v, setV] = useState(get);
  useEffect(() => {
    const f = () => setV(get());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return v;
}

export default function App() {
  const m = useRef(null);
  if (!m.current) m.current = M.createModel(Date.now());
  const md = m.current;
  const [, setFrame] = useState(0);
  const rerender = () => setFrame((f) => f + 1);
  const [cfg, setCfg] = useState(() => ({ ...DEF_CFG, ...load('pq-cfg', {}) }));
  const [cur, setCur] = useState(() => load('pq-dev', 'tienda'));
  const [range, setRange] = useState('live');
  const [toasts, setToasts] = useState([]);
  const [hint, setHint] = useState(() => !load('pq-hint-ok', false));
  const view = useHashView();
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const viewRef = useRef(view);
  viewRef.current = view;
  const d = md.devs.find((x) => x.id === cur) || md.devs[0];

  const toast = (kind, title, txt) => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-2), { id, kind, title, txt }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6500);
  };
  const alertMsg = (dev, kind, txt) => {
    md.alerts.push({ dev: dev.id, kind, t: Date.now(), txt });
    if (viewRef.current !== 'alertas') md.unread++;
    toast(kind, `WhatsApp · ${KIND[kind]}`, txt);
  };

  useEffect(() => {
    const id = setInterval(() => {
      const now = Date.now();
      const c = cfgRef.current;
      md.devs.forEach((dv) => {
        if (!dv.online) {
          if (dv.readyAt && now > dv.readyAt) {
            dv.online = true;
            dv.since = now;
            for (let i = 0; i < 60; i++) dv.hist.push(M.noise(dv, now));
            toast('ok', 'Equipo conectado', `${dv.name} ya envía datos al panel.`);
          }
          return;
        }
        let v;
        if (dv.mode === 'bat') {
          v = 0;
          dv.batt = Math.max(0, dv.batt - (100 / (M.fullMin(dv.load) * 60)) * M.ACC);
          dv.bmin = Math.min(dv.bmin, dv.batt);
          if (!dv.lowSent && dv.batt <= c.low) { dv.lowSent = true; if (c.on.low) alertMsg(dv, 'low', M.msgLow(dv)); }
          if (!dv.offSent && dv.batt <= 3) {
            dv.offSent = true;
            if (c.on.low) alertMsg(dv, 'low', `El respaldo de ${dv.name} está por agotarse. Los equipos se apagarán en menos de un minuto.`);
          }
        } else {
          v = M.noise(dv, now);
          if (dv.dip) {
            if (now < dv.dip.until) v = dv.dip.v + (M.rnd() - 0.5) * 1.2;
            else {
              const s = Math.round((dv.dip.until - dv.dip.start) / 1000);
              md.events.unshift({ dev: dv.id, type: 'bajon', t: dv.dip.start, dur: s, vmin: dv.dip.v });
              if (c.on.dip) alertMsg(dv, 'dip', M.msgDip(dv, dv.dip.v, s));
              dv.dip = null;
            }
          }
          if (dv.batt < 100) dv.batt = Math.min(100, dv.batt + 0.6);
        }
        dv.v = v;
        dv.hist.push(v);
        if (dv.hist.length > 60) dv.hist.shift();
      });
      rerender();
    }, 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (view === 'alertas' && md.unread) { md.unread = 0; rerender(); }
  }, [view]);

  const pick = (id) => { setCur(id); save('pq-dev', id); };
  const startOut = () => {
    const now = Date.now();
    Object.assign(d, { mode: 'bat', outAt: now, bmin: d.batt, lowSent: false, offSent: false, dip: null });
    if (cfg.on.out) alertMsg(d, 'out', M.msgOut(d, now, Math.round(d.batt)));
    rerender();
  };
  const endOut = () => {
    const now = Date.now();
    const s = ((now - d.outAt) / 1000) * M.ACC;
    md.events.unshift({ dev: d.id, type: 'apagon', t: d.outAt, dur: s, bmin: Math.round(d.bmin) });
    Object.assign(d, { mode: 'red', since: now });
    if (cfg.on.back) alertMsg(d, 'back', M.msgBack(d, now, s, Math.round(d.bmin)));
    rerender();
  };
  const startDip = () => {
    if (d.mode !== 'red' || d.dip) return;
    const now = Date.now();
    d.dip = { start: now, until: now + 4000, v: Math.round(cfg.vlow - 5 - M.rnd() * 6) };
    rerender();
  };

  if (view === 'landing') {
    return (
      <>
        <LandingPage
          onEnterPanel={() => { location.hash = 'panel'; }}
          toast={toast}
        />
        <div className="toasts" aria-live="polite">
          {toasts.map((t) => (
            <button key={t.id} className={'toast k-' + t.kind} onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}>
              <span className="ti"><Icon n={t.kind === 'ok' ? 'check' : 'chat'} s={18} /></span>
              <span><b>{t.title}</b>{t.txt}</span>
            </button>
          ))}
        </div>
        <Chatbot />
      </>
    );
  }

  return (
    <div className="app">
      <div className="strip" role="note">
        <Icon n="info" s={16} />
        <span className="s1">Estás viendo una demostración con datos simulados. El panel todavía no está conectado a un equipo real.</span>
        <span className="s2">Demostración con datos simulados</span>
      </div>
      <aside className="side">
        <img className="logo" src="powerq_logo_dark.png" alt="PowerQ S.A." />
        <nav className="nav" aria-label="Inicio" style={{ marginBottom: '12px' }}>
          <a href="#landing" className="navbtn">
            <Icon n="bolt" />
            <span>Landing Page</span>
          </a>
        </nav>
        <p className="grp">Monitoreo</p>
        <nav className="nav" aria-label="Secciones">
          {NAV.map(([id, label, ic, tip]) => (
            <a key={id} href={'#' + id} className={view === id ? 'on' : ''} aria-current={view === id ? 'page' : undefined} data-tip={tip}>
              <Icon n={ic} />
              <span>{label}</span>
              {id === 'alertas' && md.unread > 0 && <b className="badge">{md.unread}</b>}
            </a>
          ))}
          <p className="grp">Soporte</p>
          <button className="navbtn" onClick={() => window.dispatchEvent(new Event('pq-bot'))} data-tip="Abre el asistente: responde dudas sobre el equipo, precios y garantía, o te conecta con una persona.">
            <Icon n="chat" />
            <span>Ayuda</span>
          </button>
        </nav>
        <div className="acct">
          <span className="av">TS</span>
          <div>
            <b>Tienda El Sol</b>
            <Tip t="Plan Plus: suscripción opcional de B/. 4.99 al mes. Incluye reportes mensuales y varios equipos en una sola cuenta.">Plan Plus</Tip> · {md.devs.length} equipos
          </div>
        </div>
      </aside>

      <main>
        <header className="top">
          <div className="ttl">
            <p className="crumb">{d.name}<span aria-hidden="true">/</span>{NAV.find((x) => x[0] === view)[1]}</p>
            <h1>{VIEWS[view]}</h1>
          </div>
          <div className="tools">
            <span className={'live' + (d.online ? '' : ' off')} tabIndex={0} data-tip="El equipo está conectado por Wi-Fi y envía una lectura cada segundo. El panel se actualiza solo, sin recargar la página.">
              <i className="dot" />{d.online ? <>En vivo · <span className="num">{M.fmtT(Date.now())}</span></> : 'Conectando…'}
            </span>
            <label className="devpick" data-tip="Elige cuál de tus equipos quieres ver. Cada No Break PowerQ envía sus propios datos.">
              <Icon n="device" s={18} />
              <select id="dev" value={d.id} onChange={(e) => pick(e.target.value)} aria-label="Equipo">
                {md.devs.map((x) => <option key={x.id} value={x.id}>{x.name} · {x.place}</option>)}
              </select>
            </label>
            <a className="iconbtn" href="#alertas" aria-label="Alertas" data-tip={md.unread ? `Tienes ${md.unread} alertas nuevas.` : 'No tienes alertas nuevas.'}>
              <Icon n="bell" />
              {md.unread > 0 && <b className="nb">{md.unread}</b>}
            </a>
          </div>
        </header>

        {hint && (
          <div className="hint">
            <Icon n="info" s={20} />
            <p><b>Consejo:</b> pasa el cursor (o toca, en el celular) sobre cualquier dato con <span className="term">línea punteada</span> o con el ícono <Icon n="info" s={15} /> para ver qué significa.</p>
            <button className="lnkbtn" onClick={() => { setHint(false); save('pq-hint-ok', true); }}>Entendido</button>
          </div>
        )}

        {view === 'panel' && (d.online
          ? <Panel d={d} md={md} cfg={cfg} range={range} setRange={setRange} startOut={startOut} endOut={endOut} startDip={startDip} />
          : <Waiting d={d} />)}
        {view === 'historial' && <History d={d} events={md.events} toast={toast} />}
        {view === 'alertas' && <Alerts cfg={cfg} setCfg={setCfg} md={md} d={d} alertMsg={alertMsg} toast={toast} />}
        {view === 'equipos' && <Devices md={md} cur={d.id} pick={pick} toast={toast} rerender={rerender} />}
      </main>

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <button key={t.id} className={'toast k-' + t.kind} onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}>
            <span className="ti"><Icon n={t.kind === 'ok' ? 'check' : 'chat'} s={18} /></span>
            <span><b>{t.title}</b>{t.txt}</span>
          </button>
        ))}
      </div>
      <Chatbot />
      <TipLayer />
    </div>
  );
}

function Waiting({ d }) {
  return (
    <section className="card wait">
      <span className="spin" />
      <h2>Esperando la primera conexión de {d.name}</h2>
      <p>Conecta el equipo a la corriente y a tu Wi-Fi. En cuanto envíe datos, verás aquí el voltaje y la batería.</p>
    </section>
  );
}

function Panel({ d, md, cfg, range, setRange, startOut, endOut, startDip }) {
  const now = Date.now();
  const v = d.hist[d.hist.length - 1];
  let st = {
    cls: 'ok', icon: 'bolt', t: 'Luz presente',
    s: `Red eléctrica estable desde ${M.sameDay(d.since, now) ? 'las ' + M.fmtT(d.since) : 'el ' + M.fmtD(d.since) + ', ' + M.fmtT(d.since)}`,
  };
  if (d.mode === 'bat')
    st = { cls: 'out', icon: 'plugoff', t: 'Sin luz: respaldando con batería', s: `Corte desde las ${M.fmtT(d.outAt)} · ${M.dur(((now - d.outAt) / 1000) * M.ACC)} transcurridos` };
  else if (d.dip)
    st = { cls: 'warn', icon: 'wave', t: 'Bajón de voltaje detectado', s: `La entrada bajó de ${cfg.vlow} V. El equipo está regulando.` };

  return (
    <section className="view">
      <div className="grid g-main">
        <section className="card">
          <div className={'status ' + st.cls}>
            <span className="ico"><Icon n={st.icon} s={24} /></span>
            <div><b>{st.t} <Info t="Estado de la luz que llega de la calle. Verde: hay luz normal. Amarillo: hubo un bajón de voltaje. Rojo: se fue la luz y el No Break está usando su batería." /></b><span>{st.s}</span></div>
            <div className="big" tabIndex={0} data-tip="El voltaje es la “fuerza” de la electricidad que llega al tomacorriente. En Panamá lo normal es cerca de 120 V. Si baja mucho es un bajón; si llega a 0 V, se fue la luz."><strong>{v.toFixed(1)} V</strong><small><span className="term">voltaje de entrada</span></small></div>
          </div>
          <div className="ch">
            <h2>{range === 'live' ? 'Voltaje en tiempo real' : 'Voltaje de las últimas 24 horas'} <Info t={range === 'live' ? 'Cada punto es una lectura del sensor, una por segundo. La línea muestra el último minuto: si cae a 0 V es porque se fue la luz.' : 'Un punto cada 5 minutos del último día. Las caídas a 0 V son apagones y las bajadas pequeñas son bajones.'} /></h2>
            <div className="r seg" data-tip="En vivo: el último minuto, un punto por segundo. 24 horas: todo el día, un punto cada 5 minutos.">
              {[['live', 'En vivo'], ['day', '24 horas']].map(([k, l]) => (
                <button key={k} className={range === k ? 'on' : ''} onClick={() => setRange(k)}>{l}</button>
              ))}
            </div>
          </div>
          <VoltageChart d={d} events={md.events} range={range} vlow={cfg.vlow} />
        </section>
        <Battery d={d} startOut={startOut} endOut={endOut} startDip={startDip} />
      </div>
      <Kpis d={d} events={md.events} />
      <div className="grid g-main">
        <section className="card">
          <div className="ch"><h2>Eventos recientes <Info t="Lo último que detectó el equipo. Pasa el cursor sobre el ícono de cada evento para ver qué tipo es." /></h2><a className="r lnk" href="#historial">Ver historial</a></div>
          <EventList events={md.events.filter((e) => e.dev === d.id).slice(0, 6)} />
        </section>
        <Health d={d} events={md.events} />
      </div>
    </section>
  );
}

function VoltageChart({ d, events, range, vlow }) {
  const ref = useRef(null);
  const { w: W, h: H } = useSize(ref);
  const [hov, setHov] = useState(null);
  const live = range === 'live';
  const pts = live ? d.hist : M.daySeries(d, events, Date.now());
  const n = live ? 60 : 288;
  const ml = 48, mr = 16, mt = 16, mb = 30;
  const X = (i) => ml + ((W - ml - mr) * i) / (n - 1);
  let body = null;
  if (W > 0 && H > 0) {
    const mn = Math.min(...pts);
    const lo = mn < 85 ? 0 : mn < 100 ? 85 : 100, hi = 135;
    const Y = (val) => mt + (H - mt - mb) * (1 - (Math.max(lo, val) - lo) / (hi - lo));
    const ticks = lo === 0 ? [0, 40, 80, 120] : lo === 85 ? [90, 100, 110, 120, 130] : [100, 110, 120, 130];
    const line = pts.map((val, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(val).toFixed(1)}`).join('');
    const area = `${line}L${X(pts.length - 1)},${H - mb}L${X(0)},${H - mb}Z`;
    const last = pts[pts.length - 1];
    const col = last < 1 ? 'var(--r)' : 'var(--g)';
    const timeAt = (i) => (live ? (i === n - 1 ? 'ahora' : `hace ${n - 1 - i} s`) : M.fmtT(Date.now() - M.DAY + i * 5 * M.MIN));
    const xl = live ? [0, 30, 59] : [0, 72, 144, 216, 287];
    const shown = W < 520 ? xl.filter((_, k) => k === 0 || k === xl.length - 1 || (!live && k === 2)) : xl;
    let tipEl = null;
    if (hov !== null && pts[hov] !== undefined) {
      const hx = X(hov), hy = Y(pts[hov]);
      const label = `${pts[hov].toFixed(1)} V`, sub = timeAt(hov);
      const bw = 108, bx = Math.min(Math.max(hx - bw / 2, ml), W - mr - bw), by = Math.max(4, hy - 58);
      tipEl = (
        <g className="hov">
          <line x1={hx} x2={hx} y1={mt} y2={H - mb} />
          <circle cx={hx} cy={hy} r="5" fill={col} stroke="var(--panel)" strokeWidth="2" />
          <rect x={bx} y={by} width={bw} height="44" rx="8" />
          <text x={bx + 12} y={by + 19} className="hv">{label}</text>
          <text x={bx + 12} y={by + 36} className="hs">{sub}</text>
        </g>
      );
    }
    body = (
      <>
        <defs>
          <linearGradient id="ga" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={col} stopOpacity=".18" />
            <stop offset="1" stopColor={col} stopOpacity="0" />
          </linearGradient>
        </defs>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={ml} x2={W - mr} y1={Y(t)} y2={Y(t)} className="gl" />
            <text x={ml - 10} y={Y(t) + 4} textAnchor="end">{t} V</text>
          </g>
        ))}
        <line x1={ml} x2={W - mr} y1={Y(vlow)} y2={Y(vlow)} className="th" />
        <text x={ml + 8} y={Y(vlow) + 17} className="thl" data-tip="Umbral de bajón: si el voltaje cae por debajo de esta línea, PowerQ lo registra como bajón y te avisa. Puedes cambiar este valor en Alertas.">Umbral de bajón · {vlow} V</text>
        <path d={area} fill="url(#ga)" />
        <path d={line} fill="none" stroke={col} strokeWidth="2" strokeLinejoin="round" />
        {live && hov === null && <circle cx={X(pts.length - 1)} cy={Y(last)} r="4.5" fill={col} className="pulse" />}
        {shown.map((i, k) => (
          <text key={k} x={X(i)} y={H - 8} textAnchor={k === 0 ? 'start' : k === shown.length - 1 ? 'end' : 'middle'}>{timeAt(i)}</text>
        ))}
        {tipEl}
      </>
    );
  }
  const move = (e) => {
    const r = ref.current.getBoundingClientRect();
    const i = Math.round(((e.clientX - r.left - ml) / (W - ml - mr)) * (n - 1));
    setHov(i < 0 || i > n - 1 ? null : i);
  };
  return (
    <div className="fig" ref={ref} onPointerMove={move} onPointerLeave={() => setHov(null)}>
      <svg role="img" aria-label={`Gráfico de voltaje, valor actual ${d.hist[d.hist.length - 1].toFixed(1)} voltios`}>{body}</svg>
    </div>
  );
}

function Battery({ d, startOut, endOut, startDip }) {
  const pct = Math.round(d.batt);
  const C = 2 * Math.PI * 52;
  const col = pct > 50 ? 'var(--g)' : pct > 20 ? 'var(--a)' : 'var(--r)';
  const mode = d.mode === 'bat' ? 'Descargando' : pct < 100 ? 'Cargando' : 'Cargada';
  return (
    <section className="card batt">
      <div className="ch">
        <h2>Batería del respaldo <Info t="La batería interna del No Break (12 V, 7 Ah). Cuando se va la luz, mantiene encendidos tus equipos el tiempo suficiente para guardar y apagar." /></h2>
        <span className={'r pill' + (d.mode === 'bat' ? ' p-out' : '')} tabIndex={0} data-tip="Cargada: batería llena. Cargando: se está recargando con la luz de la calle. Descargando: no hay luz y la batería está alimentando tus equipos.">{mode}</span>
      </div>
      <div className="ring">
        <svg viewBox="0 0 120 120">
          <circle cx="60" cy="60" r="52" fill="none" stroke="var(--soft2)" strokeWidth="12" />
          <circle cx="60" cy="60" r="52" fill="none" stroke={col} strokeWidth="12" strokeLinecap="round"
            strokeDasharray={C} strokeDashoffset={C * (1 - pct / 100)} className="arc" />
        </svg>
        <div className="v">
          <strong>{pct}%</strong>
          <span><Tip t="Autonomía: cuánto aguantaría la batería si se fuera la luz ahora, según lo que tienes conectado. Mientras más equipos conectes, menos dura.">≈&nbsp;{M.autonomy(d)}&nbsp;min {d.mode === 'bat' ? 'restantes' : 'de respaldo'}</Tip></span>
        </div>
      </div>
      <dl className="kv">
        <dt><Tip t={`Cuánta energía usan los equipos conectados, en vatios (W). Este equipo soporta hasta ${d.cap} W; si te pasas de ese límite no podrá protegerlos.`}>Carga conectada</Tip></dt><dd>{d.load} W de {d.cap} W</dd>
      </dl>
      <div className="meter"><i style={{ width: `${(d.load / d.cap) * 100}%` }} /></div>
      <p className="sublbl">Probar escenarios</p>
      <div className="acts">
        {d.mode === 'bat'
          ? <button className="btn pri" onClick={endOut} data-tip="Vuelve a poner la luz. El corte queda guardado en el historial con su duración y te llega el aviso de que volvió la luz."><Icon n="bolt" s={18} />Restablecer la luz</button>
          : <button className="btn warnbtn" onClick={startOut} data-tip="Prueba qué pasa cuando se va la luz: el voltaje cae a 0 V, la batería empieza a bajar y te llega una alerta por WhatsApp."><Icon n="plugoff" s={18} />Simular apagón</button>}
        <button className="btn" onClick={startDip} disabled={d.mode !== 'red' || !!d.dip} data-tip="Prueba una caída breve de voltaje, como las que pasan cuando llueve o arranca un equipo grande."><Icon n="wave" s={18} />Simular bajón</button>
      </div>
      <p className="note">La simulación corre <Tip t="Para la demostración, 1 segundo real equivale a 10 segundos del equipo. Así no hay que esperar 14 minutos para ver la batería bajar.">10 veces más rápido</Tip> que el tiempo real.</p>
    </section>
  );
}

function Kpis({ d, events }) {
  const now = Date.now();
  const win = (a, b) => events.filter((e) => e.dev === d.id && e.t > now - a * M.DAY && e.t <= now - b * M.DAY);
  const c = win(30, 0), p = win(60, 30);
  const outs = (x) => x.filter((e) => e.type === 'apagon');
  const secs = (x) => outs(x).reduce((s, e) => s + e.dur, 0);
  const dips = (x) => x.filter((e) => e.type === 'bajon').length;
  const diff = (a, b, txt) => ({ cls: a > b ? 'bad' : a < b ? 'good' : '', txt: a === b ? 'igual que el mes anterior' : `${a > b ? '↑' : '↓'} ${txt} vs. mes anterior` });
  const tiles = [
    ['Apagones', outs(c).length, diff(outs(c).length, outs(p).length, Math.abs(outs(c).length - outs(p).length)),
      'Cuántas veces se fue la luz por completo en los últimos 30 días. Debajo se compara con los 30 días anteriores: rojo si empeoró, verde si mejoró.'],
    ['Tiempo sin luz', M.dur(secs(c)), diff(secs(c), secs(p), M.dur(Math.abs(secs(c) - secs(p)))),
      'La suma de lo que duraron todos los apagones de los últimos 30 días.'],
    ['Bajones de voltaje', dips(c), diff(dips(c), dips(p), Math.abs(dips(c) - dips(p))),
      'Caídas de voltaje por debajo del umbral que no llegaron a ser apagón. Con el tiempo pueden dañar equipos sensibles.'],
    ['Disponibilidad de la red', `${((1 - secs(c) / (30 * 86400)) * 100).toFixed(2)} %`, { cls: '', txt: 'del tiempo hubo luz' },
      'Porcentaje del tiempo en que hubo luz. Aunque 99 % parezca mucho, cada 1 % que falta son unas 7 horas sin luz al mes.'],
  ];
  const weeks = Array.from({ length: 8 }, (_, k) => win(56 - k * 7, 49 - k * 7));
  const series = [
    weeks.map((w) => outs(w).length),
    weeks.map((w) => secs(w) / 60),
    weeks.map((w) => dips(w)),
    weeks.map((w) => 100 - (secs(w) / (7 * 86400)) * 100),
  ];
  return (
    <div className="kblock">
      <div className="sec"><h2>Últimos 30 días</h2><span>comparado con el mes anterior</span></div>
      <div className="grid kpis">
      {tiles.map(([l, v, dlt, tip], k) => (
        <section key={l} className="card kpi">
          <span className="kl">{l} <Info t={tip} /></span>
          <div className="kr">
            <strong>{v}</strong>
            <Spark data={series[k]} good={k === 3} />
          </div>
          <em className={dlt.cls}>{dlt.txt}</em>
        </section>
      ))}
      </div>
    </div>
  );
}

function Spark({ data, good }) {
  const w = 84, h = 30, mx = Math.max(...data), mn = Math.min(...data), rg = mx - mn || 1;
  const p = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - 3 - ((v - mn) / rg) * (h - 6)}`).join(' ');
  const up = data[data.length - 1] >= data[0];
  const cls = good ? (up ? 'sg' : 'sb') : up ? 'sb' : 'sg';
  return (
    <svg className={'spark ' + cls} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" data-tip="Tendencia de las últimas 8 semanas.">
      <polyline points={p} fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}

function EventList({ events }) {
  if (!events.length) return <p className="mut">Sin eventos registrados.</p>;
  return (
    <ul className="ev">
      {events.map((e) => (
        <li key={e.dev + e.t + e.type}>
          <span className={'tag t-' + e.type} tabIndex={0} data-tip={M.TYPES[e.type].tip}><Icon n={M.TYPES[e.type].icon} s={18} /></span>
          <span><b>{M.eventTitle(e)}</b><small>{M.eventDetail(e)}</small></span>
          <time>{M.ago(e.t)}<br />{M.fmtT(e.t)}</time>
        </li>
      ))}
    </ul>
  );
}

function Health({ d, events }) {
  const cycles = events.filter((e) => e.dev === d.id && e.type === 'apagon').length + 37;
  const rows = [
    ['Salud de la batería', `${d.health} % · ${d.health > 85 ? 'buena' : 'revisar pronto'}`, 'Cuánta capacidad conserva la batería comparada con una nueva. Por debajo de 80 % conviene cambiarla.'],
    ['Ciclos de respaldo', cycles, 'Cuántas veces la batería ha sostenido los equipos durante un corte. Las baterías de plomo-ácido aguantan unos cientos de ciclos.'],
    ['Última autoprueba', 'hace 3 días · aprobada', 'El equipo se revisa solo cada semana: comprueba que la batería y el cambio a respaldo funcionen.'],
    ['Señal Wi-Fi', `${d.rssi} dBm · ${d.rssi > -62 ? 'buena' : 'aceptable'}`, 'Fuerza de la señal Wi-Fi en dBm. Mientras más cerca de 0, mejor: −50 es excelente y −75 ya es débil.'],
    ['Firmware', 'PowerQ OS 1.4.2 · al día', 'El programa interno del equipo. Se actualiza solo por Wi-Fi para agregar mejoras y correcciones.'],
    ['Número de serie', d.serial, 'Código único del equipo, impreso en su etiqueta. Se usa para la garantía y para vincularlo a tu cuenta.'],
    ['Garantía', `hasta el ${d.warranty}`, 'Cubre 1 año el equipo y 3 meses la batería, desde la fecha de compra.'],
  ];
  return (
    <section className="card">
      <div className="ch"><h2>Salud del equipo</h2></div>
      <dl className="kv rows">
        {rows.map(([k, v, t]) => <div key={k}><dt><Tip t={t}>{k}</Tip></dt><dd>{v}</dd></div>)}
      </dl>
    </section>
  );
}

function History({ d, events, toast }) {
  const [days, setDays] = useState(30);
  const [q, setQ] = useState('');
  const [ft, setFt] = useState('');
  const now = Date.now();
  const mine = events.filter((e) => e.dev === d.id && e.t > now - days * M.DAY);
  const mid = new Date();
  mid.setHours(0, 0, 0, 0);
  const daily = Array.from({ length: days }, (_, i) => {
    const s = mid.getTime() - (days - 1 - i) * M.DAY;
    return { s, mins: mine.filter((e) => e.type === 'apagon' && e.t >= s && e.t < s + M.DAY).reduce((a, e) => a + e.dur / 60, 0) };
  });
  const max = Math.max(30, ...daily.map((x) => x.mins));
  const outs = mine.filter((e) => e.type === 'apagon');
  const total = outs.reduce((a, e) => a + e.dur, 0);
  const longest = outs.reduce((a, e) => (!a || e.dur > a.dur ? e : a), null);
  const rows = mine.filter((e) => (!ft || e.type === ft) &&
    (!q || `${M.TYPES[e.type].name} ${M.eventTitle(e)} ${M.eventDetail(e)} ${M.fmtD(e.t)}`.toLowerCase().includes(q.toLowerCase())));

  const copy = async () => {
    const csv = ['Fecha,Hora,Evento,Duración,Detalle', ...rows.map((e) =>
      [M.fmtD(e.t), M.fmtT(e.t), M.TYPES[e.type].name, M.dur(e.dur), M.eventDetail(e)].map((x) => `"${String(x).replace(/"/g, '""')}"`).join(','))].join('\n');
    try { await navigator.clipboard.writeText(csv); toast('ok', 'CSV copiado', `${rows.length} eventos listos para pegar en Excel.`); }
    catch { toast('ok', 'No se pudo copiar', 'Tu navegador no permitió usar el portapapeles.'); }
  };

  return (
    <section className="view">
      <section className="card">
        <div className="ch">
          <h2>{outs.length} apagones en {days} días: {M.dur(total)} sin luz <Info t="Cada barra es un día. Mientras más alta, más minutos estuviste sin luz ese día. Pasa el cursor sobre una barra para ver el número exacto." /></h2>
          <div className="r seg">
            {[7, 30].map((k) => <button key={k} className={days === k ? 'on' : ''} onClick={() => setDays(k)}>{k} días</button>)}
          </div>
        </div>
        <p className="mut">{longest ? `El más largo fue el ${M.fmtD(longest.t)}: ${M.dur(longest.dur)}. Barras: minutos sin luz por día.` : 'Sin apagones en este periodo.'}</p>
        <div className="bars">
          {daily.map((x) => (
            <div key={x.s} className="bar" title={`${M.fmtDay(x.s)}: ${Math.round(x.mins)} min sin luz`}>
              {days === 7 && x.mins > 0 && <span>{Math.round(x.mins)}</span>}
              <i className={x.mins ? '' : 'z'} style={{ height: `${Math.max(2, (x.mins / max) * 100)}%` }} />
            </div>
          ))}
        </div>
        <div className="bx"><span>{M.fmtDay(daily[0].s)}</span><span>{M.fmtDay(daily[Math.floor(days / 2)].s)}</span><span>Hoy</span></div>
      </section>
      <section className="card">
        <div className="ch">
          <h2>Registro de eventos</h2>
          <div className="r filt">
            <input id="q" type="search" data-tip="Escribe una fecha, un tipo de evento o un valor; por ejemplo “nov”, “apagón” o “98 V”." value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar" aria-label="Buscar evento" />
            <select id="ft" value={ft} onChange={(e) => setFt(e.target.value)} aria-label="Tipo de evento">
              <option value="">Todos los eventos</option>
              <option value="apagon">Apagones</option>
              <option value="bajon">Bajones</option>
              <option value="pico">Picos</option>
            </select>
            <button className="btn" onClick={copy} data-tip="Copia la tabla en formato CSV (valores separados por comas) para pegarla en Excel o Google Sheets."><Icon n="copy" s={18} />Copiar CSV</button>
          </div>
        </div>
        {rows.length ? (
          <div className="scroll">
            <table className="stack">
              <thead><tr><th>Fecha</th><th>Evento</th><th>Duración</th><th>Detalle</th></tr></thead>
              <tbody>
                {rows.slice(0, 80).map((e) => (
                  <tr key={e.dev + e.t + e.type}>
                    <td data-l="Fecha" className="nw">{M.fmtD(e.t)}, {M.fmtT(e.t)}</td>
                    <td data-l="Evento"><span className={'chip t-' + e.type} tabIndex={0} data-tip={M.TYPES[e.type].tip}>{M.TYPES[e.type].name}</span></td>
                    <td data-l="Duración" className="nw num">{M.dur(e.dur)}</td>
                    <td data-l="Detalle">{e.type === 'bajon' ? `Mínimo ${e.vmin} V · ` : e.type === 'pico' ? `Máximo ${e.vmax} V · ` : ''}{M.eventDetail(e)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="empty">No hay eventos con esos filtros.</p>}
      </section>
    </section>
  );
}

function Alerts({ cfg, setCfg, md, d, alertMsg, toast }) {
  const [f, setF] = useState(cfg);
  const [err, setErr] = useState('');
  const box = useRef(null);
  const msgs = md.alerts.slice(-40);
  useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight; }, [msgs.length]);

  const submit = (e) => {
    e.preventDefault();
    if (f.phone.replace(/\D/g, '').length < 8) { setErr('Escribe un número de WhatsApp válido, con el código de país (+507).'); return; }
    setErr('');
    setCfg(f);
    save('pq-cfg', f);
    toast('ok', 'Cambios guardados', 'Tus preferencias de alertas ya están activas.');
  };
  const test = () => alertMsg(d, 'test', `Prueba de PowerQ: tus alertas de ${d.name} llegan correctamente a ${f.phone}.`);
  const names = Object.fromEntries(md.devs.map((x) => [x.id, x.name]));

  return (
    <section className="view">
      <div className="grid g-al">
        <form className="card form" onSubmit={submit} noValidate>
          <h2>¿Qué avisos quieres recibir?</h2>
          <label className="fld" htmlFor="ph"><span>Número de WhatsApp <Info t="El número donde llegarán los avisos. Debe tener WhatsApp e incluir el código de país (+507 en Panamá)." /></span>
            <input id="ph" type="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} aria-invalid={!!err} />
          </label>
          {err && <p className="err">{err}</p>}
          <div className="togs">
            {TOGGLES.map(([k, l, s]) => (
              <label key={k} className="tog" htmlFor={'t-' + k}>
                <span><b>{l}</b><small>{s}</small></span>
                <input id={'t-' + k} type="checkbox" checked={f.on[k]} onChange={(e) => setF({ ...f, on: { ...f.on, [k]: e.target.checked } })} />
                <i aria-hidden="true" />
              </label>
            ))}
          </div>
          <label className="fld" htmlFor="th"><span>Avisar cuando la batería baje de <b className="nw">{f.low} %</b> <Info t="Durante un apagón, cuando la batería llegue a este nivel te avisamos para que guardes tu trabajo y apagues los equipos con calma." /></span>
            <input id="th" type="range" min="10" max="50" step="5" value={f.low} onChange={(e) => setF({ ...f, low: +e.target.value })} />
          </label>
          <label className="fld" htmlFor="vl"><span>Contar como bajón por debajo de <b className="nw">{f.vlow} V</b> <Info t="Si el voltaje cae por debajo de este valor, se registra como bajón y se avisa. Lo normal es 120 V; 105 V es un buen punto de partida." /></span>
            <input id="vl" type="range" min="95" max="112" step="1" value={f.vlow} onChange={(e) => setF({ ...f, vlow: +e.target.value })} />
          </label>
          <div className="acts">
            <button className="btn pri" type="submit"><Icon n="check" s={18} />Guardar cambios</button>
            <button className="btn" type="button" onClick={test} data-tip="Manda un mensaje de prueba para confirmar que las alertas llegan a tu número."><Icon n="send" s={18} />Enviar prueba</button>
          </div>
        </form>
        <div className="phone" aria-label="Vista previa de WhatsApp">
          <div className="screen">
            <div className="wa-h">
              <img src="powerq_logo_dark.png" alt="" />
              <div tabIndex={0} data-tip="Vista previa: así se ven los avisos que te llegan al WhatsApp. Los nuevos aparecen abajo."><b>PowerQ Alertas</b><small>cuenta de empresa · {f.phone}</small></div>
            </div>
            <div className="msgs" ref={box}>
              {msgs.map((a, i) => (
                <div key={i}>
                  {(i === 0 || !M.sameDay(a.t, msgs[i - 1].t)) && <p className="day">{M.sameDay(a.t, Date.now()) ? 'Hoy' : M.fmtD(a.t)}</p>}
                  <p className={'msg k-' + a.kind}>
                    <b>{KIND[a.kind]} · {names[a.dev]}</b>
                    {a.txt}
                    <time>{M.fmtT(a.t)}</time>
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function Devices({ md, cur, pick, toast, rerender }) {
  const [name, setName] = useState('');
  const [serial, setSerial] = useState('');
  const [err, setErr] = useState('');
  const add = (e) => {
    e.preventDefault();
    const s = serial.trim().toUpperCase();
    if (!name.trim()) return setErr('Ponle un nombre al equipo, por ejemplo “Oficina”.');
    if (!/^PQ-(605|ONE)-\d{6}$/.test(s)) return setErr('El número de serie tiene el formato PQ-605-000000. Está en la etiqueta del equipo y en la caja.');
    if (md.devs.some((x) => x.serial === s)) return setErr('Ese equipo ya está vinculado a tu cuenta.');
    const id = 'd' + Date.now();
    md.devs.push({
      id, name: name.trim(), model: s.includes('605') ? 'PowerQ NB605' : 'PowerQ One + UPS existente', place: 'La Chorrera',
      load: 60 + Math.round(M.rnd() * 80), cap: 300, base: 120, batt: 100, mode: 'red', hist: [], serial: s, rssi: -61,
      health: 100, warranty: 'nov 2027', online: false, readyAt: Date.now() + 6000, dip: null, v: 120,
    });
    setErr(''); setName(''); setSerial('');
    toast('ok', 'Equipo vinculado', 'Esperando su primera conexión. Tarda unos segundos.');
    rerender();
  };
  return (
    <section className="view">
      <div className="grid devs">
        {md.devs.map((x) => {
          const last = md.events.find((e) => e.dev === x.id);
          const state = !x.online ? ['Conectando…', 'wait'] : x.mode === 'bat' ? ['Sin luz · en batería', 'out'] : ['Luz presente', 'ok'];
          return (
            <section key={x.id} className={'card dev' + (x.id === cur ? ' sel' : '')}>
              <div className="ch">
                <span className={'tag t-' + state[1]}><Icon n="device" s={18} /></span>
                <div><h2>{x.name}</h2><small className="mut"><Tip t={x.model.startsWith('PowerQ One') ? 'PowerQ One es el módulo que se conecta a un UPS que ya tienes para darle monitoreo y alertas.' : 'PowerQ NB605: No Break de 600 VA / 300 W con el monitoreo PowerQ integrado.'}>{x.model}</Tip> · {x.place}</small></div>
                <span className={'r pill s-' + state[1]}>{state[0]}</span>
              </div>
              {x.online ? (
                <div className="nums">
                  <div tabIndex={0} data-tip="Nivel de carga de la batería del respaldo."><strong>{Math.round(x.batt)}%</strong><span>batería</span></div>
                  <div tabIndex={0} data-tip="Voltaje que llega de la calle. Lo normal es cerca de 120 V; 0 V significa que no hay luz."><strong>{x.hist[x.hist.length - 1].toFixed(0)} V</strong><span>entrada</span></div>
                  <div tabIndex={0} data-tip="Energía que usan ahora los equipos conectados, en vatios."><strong>{x.load} W</strong><span>carga</span></div>
                </div>
              ) : <p className="mut"><span className="spin sm" /> Esperando datos del equipo…</p>}
              <p className="mut">{last ? `Último evento: ${M.eventTitle(last)}, ${M.ago(last.t)}` : 'Sin eventos todavía.'}</p>
              <a className="btn" href="#panel" onClick={() => pick(x.id)}>Ver en el panel</a>
            </section>
          );
        })}
      </div>
      <form className="card form" onSubmit={add} noValidate>
        <h2>Vincular un equipo nuevo</h2>
        <p className="mut">Escanea el QR de la caja o escribe el número de serie de la etiqueta.</p>
        <div className="row">
          <label className="fld" htmlFor="an">Nombre<input id="an" type="text" value={name} onChange={(e) => setName(e.target.value)} placeholder="Oficina" /></label>
          <label className="fld" htmlFor="as"><span>Número de serie <Info t="Está en la etiqueta del equipo y en la caja. Formato PQ-605-000000 para el No Break o PQ-ONE-000000 para el módulo." /></span><input id="as" type="text" value={serial} onChange={(e) => setSerial(e.target.value)} placeholder="PQ-605-000000" /></label>
          <button className="btn pri" type="submit"><Icon n="plus" s={18} />Vincular</button>
        </div>
        {err && <p className="err">{err}</p>}
      </form>
    </section>
  );
}
