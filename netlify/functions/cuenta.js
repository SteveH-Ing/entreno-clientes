// POST /api/cuenta
//   { accion: "iniciar", nombre }          crea la cuenta de entreno (semana 1 gratis) y su código de invitación
//   { accion: "unirse", codigo, nombre }   se une a la cuenta de su pareja con el código
const { manejador, leerJson, usuarioDe, ErrorUsuario } = require('../lib/http');
const negocio = require('../lib/negocio');

exports.handler = manejador(async (event) => {
  const usuario = await usuarioDe(event);
  const b = leerJson(event);
  if (b.accion === 'iniciar') return negocio.iniciarCuenta(usuario, b.nombre);
  if (b.accion === 'unirse') return negocio.unirse(usuario, b.codigo, b.nombre);
  throw new ErrorUsuario(400, 'Acción no válida.');
});
