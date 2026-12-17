// POST /api/wompi-webhook   (lo llama Wompi cuando un pago es exitoso)
// 1. Si trae la cabecera wompi_hash, se valida la firma HMAC-SHA256 con el API Secret.
//    Firma incorrecta = se rechaza.
// 2. Sin firma (algunos servidores eliminan cabeceras con guion bajo), no se confía en el
//    cuerpo: el pago se confirma consultando el enlace directamente en Wompi.
const { json, cabecera, cuerpoCrudo } = require('../lib/http');
const wompi = require('../lib/wompi');
const negocio = require('../lib/negocio');

exports.handler = async (event) => {
  if (event.httpMethod !== 'POST') return json(405, { error: 'Usa POST.' });
  try {
    const raw = cuerpoCrudo(event);
    const hash = cabecera(event, 'wompi_hash') || cabecera(event, 'wompi-hash');
    let firmado = false;
    if (hash) {
      if (!wompi.firmaValida(raw, hash)) return json(401, { error: 'Firma no válida.' });
      firmado = true;
    } else if ((process.env.WOMPI_EXIGIR_FIRMA || 'no').toLowerCase() === 'si') {
      return json(401, { error: 'Falta la firma.' });
    }
    let cuerpo;
    try { cuerpo = JSON.parse(raw); } catch (e) { return json(400, { error: 'Cuerpo no válido.' }); }
    const ordenId = wompi.buscar(cuerpo, 'identificadorEnlaceComercio');
    if (!ordenId) return json(200, { ok: true, ignorado: 'sin identificador' });
    const r = await negocio.confirmarOrden(String(ordenId), { cuerpoFirmado: firmado ? cuerpo : null });
    return json(200, { ok: true, estado: r.estado });
  } catch (e) {
    console.error(e);
    // 500 para que Wompi reintente más tarde.
    return json(500, { error: 'Error interno.' });
  }
};
