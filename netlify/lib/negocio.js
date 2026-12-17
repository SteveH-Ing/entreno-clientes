// Reglas del negocio: cuentas, parejas, semana gratis, órdenes y suscripción.
const crypto = require('crypto');
const { db, Timestamp: TS, FieldValue } = require('./firebase');
const { ErrorUsuario } = require('./http');
const wompi = require('./wompi');
const PROGRAMA = require('./contenido');

const DIA_MS = 86400000;
const PRECIO = Number(process.env.PRECIO || 15);
const DIAS_SUSCRIPCION = Number(process.env.DIAS_SUSCRIPCION || 30);
const DIAS_PRUEBA = Number(process.env.DIAS_PRUEBA || 7);
// "si" acepta pagos de prueba de Wompi (para probar antes de salir a producción).
const MODO_PRUEBA = (process.env.WOMPI_MODO_PRUEBA || 'no').toLowerCase() === 'si';
const DIAS_POR_DEFECTO = [1, 3, 5, 6]; // lunes, miércoles, viernes, sábado (rutinas A, B, C y Día 4)

const Timestamp = () => TS;

function sitio() {
  const u = process.env.SITE_URL || process.env.URL;
  if (!u) throw new Error('Falta SITE_URL en Netlify.');
  return u.replace(/\/+$/, '');
}

function hoyES() {
  // Fecha de hoy en El Salvador, como AAAA-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/El_Salvador' }).format(new Date());
}

function limpiarNombre(n, porDefecto) {
  const s = String(n || '').replace(/\s+/g, ' ').trim().slice(0, 24);
  return s || porDefecto;
}

function nuevoCodigo() {
  const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let c = '';
  const b = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) c += letras[b[i] % letras.length];
  return c;
}

function ms(ts) {
  return ts && typeof ts.toMillis === 'function' ? ts.toMillis() : 0;
}

function vigente(p, ahora = Date.now()) {
  return ms(p.prueba_hasta) > ahora || ms(p.suscripcion_hasta) > ahora;
}

/* ---------- Contenido ---------- */
async function asegurarContenido(forzar = false) {
  const ref = db().doc('contenido/programa');
  const s = await ref.get();
  if (!forzar && s.exists && (s.data().version || 0) >= PROGRAMA.version) return false;
  await ref.set(PROGRAMA);
  return true;
}

/* ---------- Cuentas y parejas ---------- */
async function iniciarCuenta(usuario, nombre) {
  for (let intento = 0; intento < 5; intento++) {
    const codigo = nuevoCodigo();
    const r = await db().runTransaction(async (tx) => {
      const uref = db().doc('usuarios/' + usuario.uid);
      const u = await tx.get(uref);
      if (u.exists && u.data().parejaId) return { parejaId: u.data().parejaId, nueva: false };
      const cref = db().doc('codigos/' + codigo);
      const c = await tx.get(cref);
      if (c.exists) return null; // código repetido: probar otro
      const pref = db().collection('parejas').doc();
      const ahora = Timestamp().now();
      tx.set(pref, {
        miembros: [usuario.uid],
        roles: { [usuario.uid]: 'p1' },
        nombres: { p1: limpiarNombre(nombre, 'Persona 1'), p2: '' },
        inicio: hoyES(),
        dias: DIAS_POR_DEFECTO,
        codigo,
        creado: ahora,
        prueba_hasta: Timestamp().fromMillis(ahora.toMillis() + DIAS_PRUEBA * DIA_MS),
        suscripcion_hasta: null
      });
      tx.set(cref, { parejaId: pref.id });
      tx.set(uref, { email: usuario.email, parejaId: pref.id, rol: 'p1', creado: ahora });
      return { parejaId: pref.id, nueva: true };
    });
    if (r) {
      await asegurarContenido();
      return r;
    }
  }
  throw new Error('No se pudo generar un código único.');
}

async function unirse(usuario, codigoRaw, nombre) {
  const codigo = String(codigoRaw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (codigo.length !== 6) throw new ErrorUsuario(400, 'El código tiene 6 letras y números.');
  const r = await db().runTransaction(async (tx) => {
    const uref = db().doc('usuarios/' + usuario.uid);
    const u = await tx.get(uref);
    const c = await tx.get(db().doc('codigos/' + codigo));
    if (!c.exists) throw new ErrorUsuario(404, 'No encontramos ese código. Revisalo con tu pareja.');
    const pid = c.data().parejaId;
    if (u.exists && u.data().parejaId) {
      if (u.data().parejaId === pid) return { parejaId: pid };
      throw new ErrorUsuario(409, 'Esta cuenta ya tiene su propio registro. Para unirte a tu pareja, usá otro correo.');
    }
    const pref = db().doc('parejas/' + pid);
    const p = await tx.get(pref);
    if (!p.exists) throw new ErrorUsuario(404, 'No encontramos ese código. Revisalo con tu pareja.');
    const datos = p.data();
    if ((datos.miembros || []).length >= 2) throw new ErrorUsuario(409, 'Esa cuenta ya tiene dos personas.');
    tx.update(pref, {
      miembros: FieldValue.arrayUnion(usuario.uid),
      ['roles.' + usuario.uid]: 'p2',
      'nombres.p2': limpiarNombre(nombre, 'Persona 2')
    });
    tx.set(uref, { email: usuario.email, parejaId: pid, rol: 'p2', creado: Timestamp().now() });
    return { parejaId: pid };
  });
  await asegurarContenido();
  return r;
}

async function parejaDeUsuario(uid) {
  const u = await db().doc('usuarios/' + uid).get();
  if (!u.exists || !u.data().parejaId) throw new ErrorUsuario(400, 'Primero creá tu cuenta de entreno.');
  return u.data().parejaId;
}

/* ---------- Pagos ---------- */
async function crearOrden(usuario) {
  const pid = await parejaDeUsuario(usuario.uid);

  // Si ya hay un enlace pendiente reciente para esta pareja, se reutiliza.
  const recientes = await db().collection('ordenes')
    .where('parejaId', '==', pid).where('estado', '==', 'pendiente').get();
  const hace30 = Date.now() - 30 * 60000;
  const reutilizable = recientes.docs.find((d) => d.data().urlEnlace && ms(d.data().creada) > hace30);
  if (reutilizable) return { orden: reutilizable.id, url: reutilizable.data().urlEnlace };

  const oref = db().collection('ordenes').doc();
  await oref.set({
    uid: usuario.uid,
    email: usuario.email,
    parejaId: pid,
    monto: PRECIO,
    dias: DIAS_SUSCRIPCION,
    estado: 'creando',
    creada: Timestamp().now()
  });
  let enlace;
  try {
    enlace = await wompi.crearEnlace({
      identificador: oref.id,
      monto: PRECIO,
      nombreProducto: 'Entreno en Casa · ' + DIAS_SUSCRIPCION + ' días',
      descripcion: 'Acceso a rutinas guiadas y registro de cumplimiento por ' + DIAS_SUSCRIPCION + ' días.',
      urlRedirect: sitio() + '/pago.html?orden=' + oref.id,
      urlWebhook: sitio() + '/api/wompi-webhook'
    });
  } catch (e) {
    console.error(e);
    await oref.update({ estado: 'error', error: String(e.message).slice(0, 300) });
    throw new ErrorUsuario(502, 'No se pudo crear el enlace de pago. Intentá en unos minutos.');
  }
  await oref.update({ estado: 'pendiente', idEnlace: enlace.idEnlace, urlEnlace: enlace.urlEnlace });
  return { orden: oref.id, url: enlace.urlEnlace };
}

function transaccionesDe(enlace) {
  const lista = [];
  const t1 = wompi.buscar(enlace, 'transaccionCompra');
  if (Array.isArray(t1)) lista.push(...t1);
  else if (t1) lista.push(t1);
  const t2 = wompi.buscar(enlace, 'transacciones');
  if (Array.isArray(t2)) lista.push(...t2);
  return lista;
}

function pagoValido(tx, orden) {
  if (!wompi.esAprobada(tx)) return false;
  const monto = Number(wompi.buscar(tx, 'monto'));
  if (!(monto >= Number(orden.monto) - 0.001)) return false;
  if (!MODO_PRUEBA && wompi.esReal(tx) === false) return false;
  return true;
}

// Confirma una orden y extiende la suscripción. Es idempotente: si Wompi avisa dos veces,
// o el webhook y la página de regreso llegan a la vez, solo se suman los días una vez.
//  - cuerpoFirmado: el cuerpo del webhook cuando su firma wompi_hash fue válida.
//  - uidSolicitante: si lo pide la app, solo puede confirmar órdenes de su propia pareja.
async function confirmarOrden(ordenId, { cuerpoFirmado = null, uidSolicitante = null } = {}) {
  if (!ordenId || typeof ordenId !== 'string' || ordenId.length > 64) return { estado: 'desconocida' };
  const oref = db().doc('ordenes/' + ordenId);
  const os = await oref.get();
  if (!os.exists) return { estado: 'desconocida' };
  const orden = os.data();

  if (uidSolicitante) {
    const pid = await parejaDeUsuario(uidSolicitante);
    if (pid !== orden.parejaId) throw new ErrorUsuario(403, 'Esa orden no es de tu cuenta.');
  }
  if (orden.estado === 'pagada') return { estado: 'pagada', hasta: ms(orden.hasta) };

  let tx = null;
  let via = null;
  if (cuerpoFirmado) {
    const ident = wompi.buscar(cuerpoFirmado, 'identificadorEnlaceComercio');
    if (ident === ordenId && pagoValido(cuerpoFirmado, orden)) {
      tx = cuerpoFirmado;
      via = 'webhook';
    }
  }
  if (!tx && orden.idEnlace) {
    try {
      const enlace = await wompi.consultarEnlace(orden.idEnlace);
      tx = transaccionesDe(enlace).find((t) => pagoValido(t, orden)) || null;
      if (tx) via = 'consulta';
    } catch (e) {
      console.error('No se pudo consultar el enlace en Wompi:', e.message);
    }
  }
  if (!tx) return { estado: 'pendiente' };

  const idTransaccion = wompi.buscar(tx, 'idTransaccion') || null;
  return db().runTransaction(async (t) => {
    const o2 = await t.get(oref);
    if (o2.data().estado === 'pagada') return { estado: 'pagada', hasta: ms(o2.data().hasta) };
    const pref = db().doc('parejas/' + orden.parejaId);
    const p = await t.get(pref);
    if (!p.exists) throw new Error('La pareja de la orden ya no existe: ' + orden.parejaId);
    const pd = p.data();
    const base = Math.max(Date.now(), ms(pd.prueba_hasta), ms(pd.suscripcion_hasta));
    const hasta = Timestamp().fromMillis(base + Number(orden.dias || DIAS_SUSCRIPCION) * DIA_MS);
    t.update(pref, { suscripcion_hasta: hasta });
    t.update(oref, {
      estado: 'pagada',
      pagada: Timestamp().now(),
      hasta,
      idTransaccion: idTransaccion ? String(idTransaccion) : null,
      via
    });
    return { estado: 'pagada', hasta: hasta.toMillis() };
  });
}

/* ---------- Administración ---------- */
// Administradores por UID (Firebase > Authentication > Usuarios > "UID de usuario").
// Se usa el UID y no el correo porque Firebase permite registrar un correo sin verificarlo.
function esAdmin(uid) {
  const lista = String(process.env.ADMIN_UIDS || '').split(/[\s,;]+/).filter(Boolean);
  return !!uid && lista.includes(uid);
}

async function listar() {
  const [ps, us, os] = await Promise.all([
    db().collection('parejas').get(),
    db().collection('usuarios').get(),
    db().collection('ordenes').orderBy('creada', 'desc').limit(100).get()
  ]);
  const correos = {};
  us.forEach((u) => {
    const d = u.data();
    if (!d.parejaId) return;
    (correos[d.parejaId] = correos[d.parejaId] || []).push({ email: d.email, rol: d.rol });
  });
  const ahora = Date.now();
  const parejas = ps.docs.map((p) => {
    const d = p.data();
    return {
      id: p.id,
      nombres: d.nombres,
      correos: (correos[p.id] || []).sort((a, b) => (a.rol > b.rol ? 1 : -1)),
      creado: ms(d.creado),
      prueba_hasta: ms(d.prueba_hasta),
      suscripcion_hasta: ms(d.suscripcion_hasta),
      vigente: vigente(d, ahora),
      codigo: d.codigo
    };
  }).sort((a, b) => b.creado - a.creado);
  const ordenes = os.docs.map((o) => {
    const d = o.data();
    return {
      id: o.id, email: d.email, parejaId: d.parejaId, monto: d.monto, estado: d.estado,
      creada: ms(d.creada), pagada: ms(d.pagada), via: d.via || null, idTransaccion: d.idTransaccion || null
    };
  });
  return { parejas, ordenes, precio: PRECIO, modoPrueba: MODO_PRUEBA };
}

async function extender(pid, dias) {
  const n = Number(dias);
  if (!pid || !Number.isFinite(n) || n === 0 || Math.abs(n) > 400) throw new ErrorUsuario(400, 'Días no válidos.');
  const pref = db().doc('parejas/' + pid);
  return db().runTransaction(async (t) => {
    const p = await t.get(pref);
    if (!p.exists) throw new ErrorUsuario(404, 'No existe esa cuenta.');
    const pd = p.data();
    const base = n > 0 ? Math.max(Date.now(), ms(pd.suscripcion_hasta)) : ms(pd.suscripcion_hasta);
    const hasta = Timestamp().fromMillis(base + n * DIA_MS);
    t.update(pref, { suscripcion_hasta: hasta });
    return { hasta: hasta.toMillis() };
  });
}

async function quitarAcceso(pid) {
  const pref = db().doc('parejas/' + pid);
  const p = await pref.get();
  if (!p.exists) throw new ErrorUsuario(404, 'No existe esa cuenta.');
  const ahora = Timestamp().now();
  const pd = p.data();
  await pref.update({
    suscripcion_hasta: ahora,
    prueba_hasta: ms(pd.prueba_hasta) > ahora.toMillis() ? ahora : pd.prueba_hasta
  });
  return { ok: true };
}

module.exports = {
  PRECIO, DIAS_SUSCRIPCION, DIAS_PRUEBA,
  asegurarContenido, iniciarCuenta, unirse, crearOrden, confirmarOrden,
  esAdmin, listar, extender, quitarAcceso, vigente
};
