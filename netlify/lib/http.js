// Utilidades para responder y leer peticiones en las funciones de Netlify.
const { auth } = require('./firebase');

class ErrorUsuario extends Error {
  constructor(status, mensaje) {
    super(mensaje);
    this.status = status;
  }
}

function json(status, cuerpo) {
  return {
    statusCode: status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
    body: JSON.stringify(cuerpo)
  };
}

function cabecera(event, nombre) {
  const h = event.headers || {};
  const buscado = nombre.toLowerCase();
  for (const k of Object.keys(h)) {
    if (k.toLowerCase() === buscado) return h[k];
  }
  return undefined;
}

function cuerpoCrudo(event) {
  if (!event.body) return '';
  return event.isBase64Encoded ? Buffer.from(event.body, 'base64').toString('utf8') : event.body;
}

function leerJson(event) {
  const raw = cuerpoCrudo(event);
  if (!raw) return {};
  try {
    return JSON.parse(raw);
  } catch (e) {
    throw new ErrorUsuario(400, 'La petición no es JSON válido.');
  }
}

// Verifica el token de Firebase que manda la app en "Authorization: Bearer ...".
async function usuarioDe(event) {
  const h = cabecera(event, 'authorization') || '';
  const m = h.match(/^Bearer\s+(.+)$/i);
  if (!m) throw new ErrorUsuario(401, 'Iniciá sesión para continuar.');
  try {
    const t = await auth().verifyIdToken(m[1]);
    return { uid: t.uid, email: (t.email || '').toLowerCase() };
  } catch (e) {
    throw new ErrorUsuario(401, 'Tu sesión venció. Volvé a entrar.');
  }
}

// Envuelve un manejador: solo POST, errores ordenados.
function manejador(fn) {
  return async (event) => {
    if (event.httpMethod !== 'POST') return json(405, { error: 'Usa POST.' });
    try {
      const r = await fn(event);
      return json(200, r || { ok: true });
    } catch (e) {
      if (e instanceof ErrorUsuario) return json(e.status, { error: e.message });
      console.error(e);
      return json(500, { error: 'Algo falló en el servidor. Intentá de nuevo en un momento.' });
    }
  };
}

module.exports = { ErrorUsuario, json, cabecera, cuerpoCrudo, leerJson, usuarioDe, manejador };
