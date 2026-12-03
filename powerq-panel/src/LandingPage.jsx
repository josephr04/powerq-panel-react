import { useState } from 'react';
import Icon from './Icon.jsx';

const FEATURES = [
  {
    icon: 'bell',
    title: 'Alertas al instante por WhatsApp',
    desc: 'Entérate al segundo cuando se va la luz, cuando regresa o si la batería baja de tu límite, estés donde estés.',
  },
  {
    icon: 'bolt',
    title: 'Compatible con tu UPS actual',
    desc: 'Con el módulo PowerQ One no tienes que botar tu equipo viejo. Lo conectas entre el toma y tu UPS y listo.',
  },
  {
    icon: 'history',
    title: 'Historial y trazabilidad real',
    desc: 'Inspirado en computación reversible: registra cada apagón y bajón de voltaje para respaldar reclamos o decisiones.',
  },
  {
    icon: 'device',
    title: 'Autonomía calculada en vivo',
    desc: 'Mira el porcentaje exacto de batería y cuántos minutos te quedan para guardar tu trabajo y apagar con calma.',
  },
];

const STEPS = [
  ['01', 'Conecta el módulo', 'Ubica PowerQ entre la toma eléctrica y tu UPS (o usa el No Break PowerQ NB605 integrado).'],
  ['02', 'Vincula por Wi-Fi', 'Escanea el código QR de la caja, conéctalo a tu red y registra tu número de WhatsApp.'],
  ['03', 'Control total 24/7', 'Recibe alertas automáticas y revisa el voltaje y consumo en tiempo real desde cualquier dispositivo.'],
];

const TARGETS = [
  ['Hogares y Teletrabajo', 'Protege tu PC, router e internet para no perder clases ni reuniones en Panamá Oeste.'],
  ['Pequeños Negocios', 'Mantén operativos puntos de venta, cajas y consultorios en La Chorrera sin sorpresas.'],
  ['Instaladores y Técnicos', 'Ofrece monitoreo inteligente como valor agregado en tus instalaciones eléctricas.'],
];

export default function LandingPage({ onEnterPanel, toast }) {
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    interest: 'demo',
    newsletter: true,
  });
  const [err, setErr] = useState('');
  const [leads, setLeads] = useState([]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setErr('Por favor escribe tu nombre completo.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      return setErr('Escribe un correo electrónico válido para enviarte la información.');
    }

    setErr('');
    const newLead = {
      id: Date.now(),
      name: form.name.trim(),
      email: form.email.trim(),
      phone: form.phone.trim() || 'No indicado',
      interest: form.interest,
      source: 'Landing Page',
      status: form.interest === 'demo' ? 'Demo solicitada' : 'Nuevo contacto',
      time: new Date().toLocaleTimeString('es-PA', { hour: '2-digit', minute: '2-digit' }),
    };

    setLeads((prev) => [newLead, ...prev]);
    toast(
      'ok',
      'Registro guardado en CRM · PowerQ',
      `¡Gracias ${newLead.name}! Te enviamos los detalles a ${newLead.email} y un asesor te contactará pronto.`
    );
    setForm({ name: '', email: '', phone: '', interest: 'demo', newsletter: true });
  };

  return (
    <div className="lp">
      {/* Barra superior pública */}
      <header className="lp-nav">
        <div className="lp-wrap lp-nav-in">
          <img className="lp-logo" src="powerq_logo_dark.png" alt="PowerQ S.A." />
          <nav className="lp-links" aria-label="Navegación principal">
            <a href="#beneficios">Beneficios</a>
            <a href="#como-funciona">Cómo funciona</a>
            <a href="#planes">Planes</a>
            <a href="#contacto">Contacto</a>
          </nav>
          <div className="lp-nav-acts">
            <button className="btn pri" onClick={onEnterPanel}>
              <Icon n="panel" s={18} />
              Probar Panel Demo
            </button>
          </div>
        </div>
      </header>

      {/* Hero Principal */}
      <section className="lp-hero">
        <div className="lp-wrap lp-hero-grid">
          <div className="lp-hero-copy">
            <span className="lp-badge">Tecnología IoT &amp; Computación Reversible · La Chorrera</span>
            <h1>PowerQ: tu energía, siempre bajo control.</h1>
            <p className="lp-lead">
              Convierte cualquier UPS tradicional en un sistema inteligente. Detecta apagones y bajones al instante,
              calcula tu autonomía real y recibe alertas automáticas directo en tu WhatsApp.
            </p>
            <div className="lp-cta">
              <a className="btn pri" href="#contacto">
                <Icon n="send" s={18} />
                Solicitar información o demo
              </a>
              <button className="btn lp-ghost" onClick={onEnterPanel}>
                <Icon n="bolt" s={18} />
                Ver simulación en vivo
              </button>
            </div>
            <p className="lp-sub">Cuando se va la luz, PowerQ te avisa · Sin reemplazar tu UPS actual.</p>
          </div>

          {/* Visual del hero: foto del equipo + alerta de WhatsApp flotante */}
          <div className="lp-visual">
            <img
              className="lp-photo"
              src="powerq_ups.png"
              width="900"
              height="879"
              alt="UPS con monitoreo PowerQ: batería al 98% y 19 minutos de autonomía"
            />
            <div className="lp-prev-wa">
              <Icon n="chat" s={18} />
              <div>
                <b>Alerta WhatsApp · PowerQ</b>
                <p>Corte detectado a las 14:32. Tu UPS respalda 120 W con 19 min de autonomía estimada.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Beneficios */}
      <section id="beneficios" className="lp-sec">
        <div className="lp-wrap">
          <div className="lp-head">
            <span className="lp-kicker">¿Por qué PowerQ?</span>
            <h2>Deja de adivinar cuánta batería le queda a tu UPS</h2>
            <p>Un UPS común es una caja cerrada. PowerQ le da visibilidad, trazabilidad y comunicación inmediata.</p>
          </div>
          <div className="lp-grid-4">
            {FEATURES.map((f) => (
              <article key={f.title} className="card lp-feat">
                <span className="tag t-pico"><Icon n={f.icon} s={20} /></span>
                <h3>{f.title}</h3>
                <p>{f.desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Cómo funciona */}
      <section id="como-funciona" className="lp-sec lp-alt">
        <div className="lp-wrap">
          <div className="lp-head">
            <span className="lp-kicker">Instalación Plug &amp; Play</span>
            <h2>Empieza a monitorear en 3 pasos</h2>
          </div>
          <div className="lp-grid-3">
            {STEPS.map(([num, title, desc]) => (
              <article key={num} className="card lp-step">
                <span className="lp-num num">{num}</span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Público objetivo y Precios */}
      <section id="planes" className="lp-sec">
        <div className="lp-wrap">
          <div className="lp-head">
            <span className="lp-kicker">Soluciones accesibles</span>
            <h2>Pensado para hogares y comercios de Panamá Oeste</h2>
          </div>
          <div className="lp-grid-3" style={{ marginBottom: '28px' }}>
            {TARGETS.map(([title, desc]) => (
              <article key={title} className="card">
                <h3>{title}</h3>
                <p className="mut" style={{ marginBottom: 0 }}>{desc}</p>
              </article>
            ))}
          </div>

          <div className="lp-grid-2">
            <article className="card lp-price">
              <span className="pill">Más popular · Para tu UPS actual</span>
              <h3>Módulo PowerQ One</h3>
              <div className="lp-amount num">B/. 45 <span>– B/. 60 pago único</span></div>
              <p className="mut">Se adapta al UPS que ya tienes en casa o tu negocio.</p>
              <ul>
                <li>Sensores de voltaje y corriente + Wi-Fi</li>
                <li>Panel web en tiempo real e historial</li>
                <li>Alertas automáticas por WhatsApp</li>
              </ul>
              <a className="btn pri" href="#contacto">Cotizar PowerQ One</a>
            </article>

            <article className="card lp-price">
              <span className="pill">Solución completa + Plan Plus</span>
              <h3>PowerQ NB605 + Suscripción</h3>
              <div className="lp-amount num">B/. 99 <span>equipo · Plan Plus B/. 4.99/mes</span></div>
              <p className="mut">No Break de 600 VA / 300 W con monitoreo PowerQ integrado.</p>
              <ul>
                <li>Todo lo incluido en PowerQ One</li>
                <li>Batería interna de respaldo incluida</li>
                <li>Reportes mensuales y múltiples equipos</li>
              </ul>
              <a className="btn" href="#contacto">Solicitar demostración</a>
            </article>
          </div>
        </div>
      </section>

      {/* Formulario de Captación (CRM + Newsletter) */}
      <section id="contacto" className="lp-sec lp-alt">
        <div className="lp-wrap lp-form-grid">
          <div>
            <span className="lp-kicker">Contacto y CRM</span>
            <h2>¿Listo para proteger tus equipos?</h2>
            <p className="mut">
              Déjanos tus datos para recibir información detallada, agendar una demostración en La Chorrera o suscribirte
              a nuestro boletín mensual con consejos de ahorro energético.
            </p>
            <div className="card" style={{ marginTop: '18px' }}>
              <b>Canales directos PowerQ S.A.</b>
              <p className="mut" style={{ marginTop: '6px' }}>
                Sede: La Chorrera, Panamá Oeste · WhatsApp Business: +507 6555-0142 · Instagram: @powerq.pa
              </p>
              <button
                type="button"
                className="btn"
                onClick={() => window.dispatchEvent(new Event('pq-bot'))}
              >
                <Icon n="chat" s={18} />
                Hablar con el Asistente Virtual
              </button>
            </div>

            {leads.length > 0 && (
              <div className="card lp-crm-box">
                <div className="ch">
                  <b>Vista rápida CRM (Contactos captados hoy)</b>
                  <span className="r pill">{leads.length} registrado(s)</span>
                </div>
                <ul className="ev">
                  {leads.map((l) => (
                    <li key={l.id}>
                      <span className="tag t-ok"><Icon n="check" s={16} /></span>
                      <span>
                        <b>{l.name} · {l.email}</b>
                        <small>Origen: {l.source} · Estado: {l.status} · WhatsApp: {l.phone}</small>
                      </span>
                      <time>{l.time}</time>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <form className="card form" onSubmit={handleSubmit} noValidate>
            <h2>Recibe información o pide una demo</h2>
            <label className="fld" htmlFor="lp-name">
              <span>Nombre completo *</span>
              <input
                id="lp-name"
                type="text"
                placeholder="Ej. Jeremy Águila"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </label>

            <label className="fld" htmlFor="lp-email">
              <span>Correo electrónico *</span>
              <input
                id="lp-email"
                type="text"
                placeholder="correo@ejemplo.com"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </label>

            <label className="fld" htmlFor="lp-phone">
              <span>WhatsApp (opcional)</span>
              <input
                id="lp-phone"
                type="tel"
                placeholder="+507 6000-0000"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
              />
            </label>

            <label className="fld" htmlFor="lp-int">
              <span>¿Qué te interesa?</span>
              <select
                id="lp-int"
                value={form.interest}
                onChange={(e) => setForm({ ...form, interest: e.target.value })}
              >
                <option value="demo">Solicitar una demostración</option>
                <option value="info">Recibir más información y precios</option>
                <option value="negocio">Cotización para pequeño negocio</option>
              </select>
            </label>

            <label className="tog" htmlFor="lp-news" style={{ border: '1px solid var(--line)', borderRadius: '10px' }}>
              <span>
                <b>Suscribirme al newsletter mensual</b>
                <small>Consejos de energía, novedades y promociones de PowerQ</small>
              </span>
              <input
                id="lp-news"
                type="checkbox"
                checked={form.newsletter}
                onChange={(e) => setForm({ ...form, newsletter: e.target.checked })}
              />
              <i aria-hidden="true" />
            </label>

            {err && <p className="err">{err}</p>}

            <button className="btn pri" type="submit">
              <Icon n="send" s={18} />
              Enviar mis datos
            </button>
          </form>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <span>© 2026 PowerQ S.A. · La Chorrera, Panamá Oeste. Todos los derechos reservados.</span>
          <button className="lnkbtn" onClick={onEnterPanel}>Ir al Panel de Monitoreo →</button>
        </div>
      </footer>
    </div>
  );
}