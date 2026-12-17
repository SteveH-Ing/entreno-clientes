// POST /api/verificar-pago  { orden }  ->  { estado: "pagada" | "pendiente" | "desconocida", hasta? }
// La llama la página pago.html cuando la persona regresa de Wompi. Consulta el pago
// directamente en Wompi, así el acceso se activa aunque el webhook tarde o falle.
const { manejador, leerJson, usuarioDe } = require('../lib/http');
const negocio = require('../lib/negocio');

exports.handler = manejador(async (event) => {
  const usuario = await usuarioDe(event);
  const b = leerJson(event);
  return negocio.confirmarOrden(String(b.orden || ''), { uidSolicitante: usuario.uid });
});
