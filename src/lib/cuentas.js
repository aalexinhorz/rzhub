import { supabase } from '../hooks/useAuth'

// Registro con correo, nombre de usuario y contraseña (sin correo de
// confirmación: en Supabase → Authentication → Sign In / Providers → Email,
// "Confirm email" desactivado). Lo único que manda correo es el
// "he olvidado mi contraseña".

export const USUARIO_VALIDO = /^[a-zA-Z0-9_.]{3,20}$/

// Adónde volver después de entrar: solo rutas de la propia web.
export function rutaVolver(search) {
  const v = new URLSearchParams(search).get('volver') || '/'
  return v.startsWith('/') && !v.startsWith('//') ? v : '/'
}

export async function usuarioLibre(usuario) {
  const { data } = await supabase.from('profiles').select('id').ilike('username', usuario).limit(1)
  return !data?.length
}

const TRADUCCIONES = [
  [/already registered|already exists/i, 'Ya hay una cuenta con ese correo. Prueba a entrar.'],
  [/invalid login credentials/i, 'Correo o contraseña incorrectos.'],
  [/password should be at least/i, 'La contraseña tiene que tener al menos 6 caracteres.'],
  [/invalid email|unable to validate email/i, 'Ese correo no parece válido.'],
  [/email not confirmed/i, 'Tienes que confirmar el correo antes de entrar.'],
  [/rate limit|too many/i, 'Demasiados intentos. Espera un poco y vuelve a probar.'],
]
export const traducirError = m => TRADUCCIONES.find(([r]) => r.test(m || ''))?.[1] || 'Algo ha fallado. Vuelve a intentarlo.'

export async function registrar({ correo, usuario, contrasena }) {
  if (!USUARIO_VALIDO.test(usuario)) return { error: 'El nombre de usuario: de 3 a 20 letras, números, punto o guion bajo, sin espacios.' }
  if (!(await usuarioLibre(usuario))) return { error: 'Ese nombre de usuario ya está cogido.' }
  const { data, error } = await supabase.auth.signUp({ email: correo.trim(), password: contrasena, options: { data: { username: usuario } } })
  if (error) return { error: traducirError(error.message) }
  // Con la confirmación activada no hay sesión todavía.
  return { ok: true, sesion: !!data.session }
}

export async function entrar({ correo, contrasena }) {
  const { error } = await supabase.auth.signInWithPassword({ email: correo.trim(), password: contrasena })
  return error ? { error: traducirError(error.message) } : { ok: true }
}

export async function recordarContrasena(correo) {
  const { error } = await supabase.auth.resetPasswordForEmail(correo.trim(), { redirectTo: `${window.location.origin}/nueva-contrasena` })
  return error ? { error: traducirError(error.message) } : { ok: true }
}

export async function cambiarContrasena(contrasena) {
  const { error } = await supabase.auth.updateUser({ password: contrasena })
  return error ? { error: traducirError(error.message) } : { ok: true }
}
