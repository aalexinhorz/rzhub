import { supabase } from '../hooks/useAuth'

// Notificaciones push web (sin app). La función avisos-push guarda la
// suscripción del navegador y envía los avisos de porra, previa y notas.
export const VAPID_PUBLICA = 'BMrQ2E-d5AaXPFjANrlvU9GlXKLJ7AIgMBIH0XYirwf1sClGEld0rYigWOihZyQfi3upXJNSHtYpZge95NS_My4'
export const TEMAS = [
  { id: 'porra', label: 'Porra', detalle: '1 hora antes de que cierre' },
  { id: 'previa', label: 'Previa', detalle: 'Cuando publiquemos la previa del partido' },
  { id: 'notas', label: 'Notas', detalle: 'Al acabar el partido, para puntuar' },
]
const CLAVE_TEMAS = 'rzhub_avisos_temas'

const base64AUint8 = b64 => {
  const s = (b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')
  return Uint8Array.from(atob(s), c => c.charCodeAt(0))
}

export const esIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent)
export const instalada = () => window.matchMedia?.('(display-mode: standalone)').matches || navigator.standalone === true

// 'ok' | 'sin-soporte' | 'ios-instalar' | 'bloqueado'
export function soporte() {
  if (esIOS() && !instalada()) return 'ios-instalar'
  if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'sin-soporte'
  if (Notification.permission === 'denied') return 'bloqueado'
  return 'ok'
}

export function temasGuardados() {
  try { return JSON.parse(localStorage.getItem(CLAVE_TEMAS)) || TEMAS.map(t => t.id) } catch { return TEMAS.map(t => t.id) }
}

async function registro() {
  return (await navigator.serviceWorker.getRegistration('/')) || navigator.serviceWorker.register('/sw.js')
}

export async function suscripcionActual() {
  if (soporte() !== 'ok') return null
  const r = await navigator.serviceWorker.getRegistration('/')
  return r ? r.pushManager.getSubscription() : null
}

export async function activarAvisos(temas) {
  const permiso = await Notification.requestPermission()
  if (permiso !== 'granted') throw new Error('No has dado permiso para las notificaciones.')
  const r = await registro()
  await navigator.serviceWorker.ready
  const sub = (await r.pushManager.getSubscription()) ||
    await r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: base64AUint8(VAPID_PUBLICA) })
  const { error } = await supabase.functions.invoke('avisos-push', { body: { accion: 'suscribir', suscripcion: sub.toJSON(), temas } })
  if (error) throw new Error('No se han podido guardar los avisos. Prueba otra vez.')
  try { localStorage.setItem(CLAVE_TEMAS, JSON.stringify(temas)) } catch { /* sin almacenamiento */ }
  window.dispatchEvent(new Event('rzhub-avisos'))
  return sub
}

export async function desactivarAvisos() {
  const sub = await suscripcionActual()
  if (!sub) return
  await supabase.functions.invoke('avisos-push', { body: { accion: 'baja', endpoint: sub.endpoint } })
  await sub.unsubscribe()
  window.dispatchEvent(new Event('rzhub-avisos'))
}

// 'activo' | 'apagado' | 'ios-instalar' | 'sin-soporte' | 'bloqueado'
export async function estadoAvisos() {
  const s = soporte()
  if (s !== 'ok') return s
  try { return (await suscripcionActual()) ? 'activo' : 'apagado' } catch { return 'apagado' }
}
// Para que la campana y el aviso emergente se enteren al activar/desactivar.
export const EVENTO_AVISOS = 'rzhub-avisos'
