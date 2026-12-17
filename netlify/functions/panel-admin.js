// POST /api/panel-admin   (solo para los usuarios cuyo UID está en ADMIN_UIDS)
//   { accion: "listar" }
//   { accion: "extender", parejaId, dias }   suma (o resta) días de suscripción
//   { accion: "quitar", parejaId }           termina el acceso ahora
//   { accion: "contenido" }                  vuelve a copiar las rutinas a Firestore
const { manejador, leerJson, usuarioDe, ErrorUsuario } = require('../lib/http');
const negocio = require('../lib/negocio');

exports.handler = manejador(async (event) => {
  const usuario = await usuarioDe(event);
  if (!negocio.esAdmin(usuario.uid)) throw new ErrorUsuario(403, 'Esta cuenta no es administradora.');
  const b = leerJson(event);
  if (b.accion === 'listar') return negocio.listar();
  if (b.accion === 'extender') return negocio.extender(String(b.parejaId || ''), b.dias);
  if (b.accion === 'quitar') return negocio.quitarAcceso(String(b.parejaId || ''));
  if (b.accion === 'contenido') return { actualizado: await negocio.asegurarContenido(true) };
  throw new ErrorUsuario(400, 'Acción no válida.');
});
