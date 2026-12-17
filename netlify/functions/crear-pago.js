// POST /api/crear-pago  ->  { orden, url }
// Crea una orden y un enlace de pago de Wompi de un solo uso. La app redirige a "url".
const { manejador, usuarioDe } = require('../lib/http');
const negocio = require('../lib/negocio');

exports.handler = manejador(async (event) => {
  const usuario = await usuarioDe(event);
  return negocio.crearOrden(usuario);
});
