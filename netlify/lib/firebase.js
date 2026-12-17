// Conexión del servidor a Firebase con la cuenta de servicio (firebase-admin v14, API modular).
// La cuenta de servicio va en la variable de entorno FIREBASE_SERVICE_ACCOUNT de Netlify
// (el contenido completo del archivo JSON que descarga Firebase, o ese mismo texto en base64).
const { initializeApp, getApps, cert } = require('firebase-admin/app');
const { getFirestore, Timestamp, FieldValue } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

function iniciar() {
  if (getApps().length) return getApps()[0];
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (raw && raw.trim()) {
    const texto = raw.trim().startsWith('{') ? raw : Buffer.from(raw, 'base64').toString('utf8');
    return initializeApp({ credential: cert(JSON.parse(texto)) });
  }
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    // Solo para pruebas locales con los emuladores de Firebase.
    return initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'demo-entreno' });
  }
  throw new Error('Falta la variable FIREBASE_SERVICE_ACCOUNT en Netlify.');
}

function db() {
  return getFirestore(iniciar());
}

function auth() {
  return getAuth(iniciar());
}

module.exports = { iniciar, db, auth, Timestamp, FieldValue };
