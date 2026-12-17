// Cliente mínimo del API de Wompi El Salvador (https://docs.wompi.sv).
// Credenciales: en el panel de Wompi, "App ID" va en WOMPI_CLIENT_ID y "API Secret" en WOMPI_CLIENT_SECRET.
// El mismo API Secret sirve para validar la firma (wompi_hash) de los webhooks.
const crypto = require('crypto');

const AUTH_URL = process.env.WOMPI_AUTH_URL || 'https://id.wompi.sv/connect/token';
const API_URL = (process.env.WOMPI_API_URL || 'https://api.wompi.sv').replace(/\/+$/, '');

let tokenCache = null; // { valor, vence }

function credenciales() {
  const id = process.env.WOMPI_CLIENT_ID;
  const secreto = process.env.WOMPI_CLIENT_SECRET;
  if (!id || !secreto) throw new Error('Faltan WOMPI_CLIENT_ID o WOMPI_CLIENT_SECRET en Netlify.');
  return { id, secreto };
}

async function token() {
  if (tokenCache && tokenCache.vence > Date.now() + 60000) return tokenCache.valor;
  const { id, secreto } = credenciales();
  const form = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: id,
    client_secret: secreto,
    audience: 'wompi_api'
  });
  const r = await fetch(AUTH_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: form.toString()
  });
  if (!r.ok) throw new Error('Wompi rechazó las credenciales (' + r.status + ').');
  const d = await r.json();
  tokenCache = { valor: d.access_token, vence: Date.now() + (Number(d.expires_in) || 3000) * 1000 };
  return tokenCache.valor;
}

async function llamar(metodo, ruta, cuerpo) {
  const t = await token();
  const r = await fetch(API_URL + ruta, {
    method: metodo,
    headers: { authorization: 'Bearer ' + t, 'content-type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined
  });
  const texto = await r.text();
  let datos = null;
  try { datos = texto ? JSON.parse(texto) : null; } catch (e) { datos = null; }
  if (!r.ok) {
    const err = new Error('Wompi respondió ' + r.status + ' en ' + ruta + ': ' + texto.slice(0, 300));
    err.status = r.status;
    throw err;
  }
  return datos;
}

// Crea un enlace de pago de un solo uso para una orden.
async function crearEnlace({ identificador, monto, nombreProducto, descripcion, urlRedirect, urlWebhook }) {
  const cuerpo = {
    identificadorEnlaceComercio: identificador,
    monto: Number(monto),
    nombreProducto,
    formaPago: {
      permitirTarjetaCreditoDebido: true,
      permitirPagoConPuntoAgricola: false,
      permitirPagoEnCuotasAgricola: false,
      permitirPagoEnBitcoin: false,
      permitePagoQuickPay: false
    },
    infoProducto: { descripcionProducto: descripcion || nombreProducto },
    configuracion: {
      urlRedirect,
      urlWebhook,
      esMontoEditable: false,
      esCantidadEditable: false,
      cantidadPorDefecto: 1,
      notificarTransaccionCliente: true
    },
    limitesDeUso: { cantidadMaximaPagosExitosos: 1 }
  };
  const d = await llamar('POST', '/EnlacePago', cuerpo);
  const idEnlace = buscar(d, 'idEnlace');
  const urlEnlace = buscar(d, 'urlEnlace');
  if (!idEnlace || !urlEnlace) throw new Error('Wompi no devolvió el enlace de pago.');
  return { idEnlace, urlEnlace };
}

async function consultarEnlace(idEnlace) {
  return llamar('GET', '/EnlacePago/' + encodeURIComponent(idEnlace));
}

// Firma del webhook: HMAC-SHA256 del cuerpo tal cual llega, con el API Secret, en hexadecimal.
function firmaValida(cuerpoCrudo, hash) {
  if (!hash || typeof hash !== 'string') return false;
  const { secreto } = credenciales();
  const esperado = crypto.createHmac('sha256', secreto).update(cuerpoCrudo, 'utf8').digest('hex');
  const recibido = hash.trim().toLowerCase();
  if (recibido.length !== esperado.length) return false;
  return crypto.timingSafeEqual(Buffer.from(esperado), Buffer.from(recibido));
}

// Busca un campo sin importar mayúsculas (Wompi a veces usa camelCase y a veces PascalCase),
// en el objeto y en sus objetos anidados.
function buscar(obj, clave, profundidad = 0) {
  if (!obj || typeof obj !== 'object' || profundidad > 4) return undefined;
  const k = clave.toLowerCase();
  for (const key of Object.keys(obj)) {
    if (key.toLowerCase() === k && obj[key] !== null && obj[key] !== undefined) return obj[key];
  }
  for (const key of Object.keys(obj)) {
    const v = obj[key];
    if (v && typeof v === 'object') {
      const r = buscar(v, clave, profundidad + 1);
      if (r !== undefined) return r;
    }
  }
  return undefined;
}

// ¿Esta transacción (objeto de Wompi) es un pago aprobado?
function esAprobada(tx) {
  if (!tx || typeof tx !== 'object') return false;
  const esAp = buscar(tx, 'esAprobada');
  if (esAp === true || esAp === 'true' || esAp === 'True') return true;
  const res = buscar(tx, 'resultadoTransaccion');
  return typeof res === 'string' && res.toLowerCase() === 'exitosaaprobada';
}

// ¿Es un pago real (no de prueba)? Si Wompi no lo dice, devuelve null.
function esReal(tx) {
  const v = buscar(tx, 'esReal');
  const v2 = v === undefined ? buscar(tx, 'esProductiva') : v;
  if (v2 === undefined) return null;
  return v2 === true || v2 === 'true' || v2 === 'True';
}

module.exports = { crearEnlace, consultarEnlace, firmaValida, buscar, esAprobada, esReal };
