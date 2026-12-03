# PowerQ Panel (prototipo en React)

Prototipo del panel web de PowerQ S.A.: monitoreo en tiempo real del No Break PowerQ NB605,
historial de apagones, alertas por WhatsApp, equipos vinculados y chatbot de atención.
Todos los datos son simulados; todavía no se conecta a un equipo real.

## Cómo ejecutarlo

1. Instala Node.js 20 o superior.
2. En esta carpeta ejecuta:

   npm install
   npm run dev

3. Abre la dirección que muestra la terminal (normalmente http://localhost:5173).

## Estructura

- src/App.jsx: aplicación principal y vistas (Panel, Historial, Alertas, Equipos)
- src/Chatbot.jsx: asistente con las 5 opciones del chatbot
- src/data.js: modelo de datos simulado (equipos, eventos, alertas)
- src/Icon.jsx: íconos SVG
- src/styles.css: estilos con los colores de la marca

## Qué se puede probar

- Panel: "Simular apagón", "Restablecer la luz" y "Simular bajón" (la simulación corre 10 veces más rápido).
- Historial: filtros, búsqueda y "Copiar CSV".
- Alertas: activar o desactivar avisos, cambiar umbrales y enviar una alerta de prueba.
- Equipos: vincular un equipo nuevo con un número de serie como PQ-605-123456.
