import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

const OPTIONS = ['¿Qué es PowerQ?', '¿Cómo se usa?', '¿Qué beneficios tiene?', 'Quiero más información o una demostración', 'Hablar con una persona'];

const ANSWERS = {
  0: 'PowerQ es un No Break inteligente. Protege tus equipos durante los apagones y te avisa por WhatsApp cuando se va la luz, cuando vuelve y cuando la batería está baja.',
  1: '1. Conecta el PowerQ NB605 a la corriente.\n2. Escanea el QR de la caja y conéctalo a tu Wi-Fi.\n3. Registra tu número en Alertas.\n¡Listo! Ya verás tu energía en este panel.',
  2: 'Sabes qué pasa con tu energía aunque no estés, guardas tu trabajo a tiempo, cuidas tus equipos y tienes un historial para reclamos o mantenimiento.',
  4: 'Te conecto con el equipo de soporte. Atendemos de lunes a viernes, de 2:00 a 6:00 p. m., y respondemos el mismo día. También puedes escribir al +507 6555-0142.',
};

function reply(text) {
  const t = text.toLowerCase();
  if (/precio|cuesta|costo|vale/.test(t)) return 'El PowerQ NB605 cuesta B/. 99 e incluye el panel web y las alertas por WhatsApp. El módulo PowerQ One, para un UPS que ya tengas, cuesta B/. 45.';
  if (/garant/.test(t)) return 'La garantía es de 1 año en el equipo y 3 meses en la batería.';
  if (/bater|autonom|dura|minutos/.test(t)) return 'Con una carga de 100 W el respaldo dura hasta 20 minutos. El panel calcula la autonomía real según lo que tengas conectado.';
  if (/whatsapp|alerta|aviso/.test(t)) return 'Puedes elegir qué alertas recibir y a qué número en la sección Alertas del menú.';
  if (/hola|buenas/.test(t)) return '¡Hola! ¿En qué te puedo ayudar?';
  return null;
}

export default function Chatbot() {
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState([{ me: false, t: '¡Hola! Soy el asistente de PowerQ. ¿Qué te gustaría saber?' }]);
  const [text, setText] = useState('');
  const [waitName, setWaitName] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [log, open]);
  useEffect(() => {
    const f = () => setOpen(true);
    window.addEventListener('pq-bot', f);
    return () => window.removeEventListener('pq-bot', f);
  }, []);

  const say = (mine, bot) => setLog((l) => [...l, { me: true, t: mine }, ...(bot ? [{ me: false, t: bot }] : [])]);

  const pick = (i) => {
    if (i === 3) {
      setWaitName(true);
      say(OPTIONS[i], '¡Con gusto! Escríbeme tu nombre y te contactamos para agendar una demostración en La Chorrera o Arraiján.');
    } else say(OPTIONS[i], ANSWERS[i]);
  };

  const send = (e) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    setText('');
    if (waitName) {
      setWaitName(false);
      say(t, `Gracias, ${t}. Un asesor te escribirá hoy por WhatsApp para coordinar la demostración.`);
      return;
    }
    say(t, reply(t) || 'No estoy seguro de haber entendido. ¿Quieres que te conecte con una persona del equipo?');
  };

  return (
    <>
      <button className="fab" onClick={() => setOpen(!open)} aria-label={open ? 'Cerrar asistente' : 'Abrir asistente'}>
        <Icon n={open ? 'x' : 'chat'} s={26} />
      </button>
      {open && (
        <section className="bot" aria-label="Asistente de PowerQ">
          <header>
            <span className="bav"><Icon n="bolt" s={18} /></span>
            <div>
              <b>Asistente de PowerQ</b>
              <small>Responde al instante</small>
            </div>
          </header>
          <div className="blog" ref={box}>
            {log.map((m, i) => (
              <p key={i} className={'bm' + (m.me ? ' me' : '')}>{m.t}</p>
            ))}
            <div className="chips">
              {OPTIONS.map((o, i) => (
                <button key={o} onClick={() => pick(i)}>{o}</button>
              ))}
            </div>
          </div>
          <form onSubmit={send}>
            <input id="bot-in" type="text" value={text} onChange={(e) => setText(e.target.value)}
              placeholder={waitName ? 'Tu nombre' : 'Escribe tu pregunta'} aria-label="Mensaje" />
            <button className="btn pri" aria-label="Enviar"><Icon n="send" s={18} /></button>
          </form>
        </section>
      )}
    </>
  );
}
