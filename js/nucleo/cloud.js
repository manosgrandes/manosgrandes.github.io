// Capa de nube (Supabase, plan gratuito). Solo se carga si config.js tiene
// supabaseUrl y supabaseAnonKey. Las reglas de acceso viven en supabase/schema.sql.

import { CONFIG, nubeActiva } from '../config.js';

let clientePromesa;
async function sb() {
  if (!nubeActiva()) throw new Error('La nube no está configurada.');
  clientePromesa ??= import('https://esm.sh/@supabase/supabase-js@2.119.2').then(({ createClient }) =>
    createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: true, flowType: 'pkce', detectSessionInUrl: true } }));
  return clientePromesa;
}

/** Traduce los errores de Supabase a mensajes claros en español. */
export function mensajeError(err) {
  const m = String(err?.message || err || '');
  if (/rate limit|too many|security purposes/i.test(m)) return 'Se enviaron demasiados correos en poco tiempo. Espera una hora e inténtalo de nuevo, o pide al administrador que confirme tu cuenta.';
  if (/already registered|already exists/i.test(m)) return 'Ese correo ya tiene una cuenta. Usa "Ya tengo cuenta" para iniciar sesión.';
  if (/not confirmed|confirm/i.test(m)) return 'Primero confirma tu correo: abre el enlace que te enviamos.';
  if (/invalid login|invalid credentials/i.test(m)) return 'Correo o contraseña incorrectos.';
  if (/different from the old password|same.*password/i.test(m)) return 'La nueva contraseña debe ser diferente a la actual.';
  if (/session.*missing|not authenticated|jwt|expired/i.test(m)) return 'El enlace venció. Pide uno nuevo desde «¿Olvidaste tu contraseña?».';
  if (/password/i.test(m)) return 'La contraseña no es válida: usa al menos 8 caracteres.';
  if (/email/i.test(m) && /invalid/i.test(m)) return 'Ese correo no es válido.';
  if (/fetch|network/i.test(m)) return 'No hay conexión con el servidor. Revisa tu internet.';
  return m || 'Ocurrió un error inesperado.';
}

const ok = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};

function dataURLaBlob(dataURL) {
  const [cab, datos] = dataURL.split(',');
  const tipo = cab.match(/:(.*?);/)[1];
  const bin = atob(datos);
  const arr = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
  return new Blob([arr], { type: tipo });
}

export const nube = {
  mensajeError,
  // ---------- Cuentas (docentes y familias) ----------
  async usuario() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const perfil = ok(await c.from('perfiles').select('nombre, rol, aprobado').eq('id', user.id).maybeSingle());
    const admin = ok(await c.rpc('es_admin'));
    return { id: user.id, correo: user.email, nombre: perfil?.nombre || user.email, rol: perfil?.rol || 'familia', aprobado: perfil?.aprobado !== false, admin };
  },
  async registrar({ correo, clave, nombre, rol }) {
    const c = await sb();
    return ok(await c.auth.signUp({
      email: correo,
      password: clave,
      // guia_vista: false marca la cuenta como nueva: verá la guía de bienvenida al entrar por primera vez.
      options: { data: { nombre, rol, guia_vista: false }, emailRedirectTo: location.origin + location.pathname },
    }));
  },
  async entrar({ correo, clave }) {
    const c = await sb();
    return ok(await c.auth.signInWithPassword({ email: correo, password: clave }));
  },
  async salir() {
    const c = await sb();
    await c.auth.signOut();
  },
  /** Cierra la sesión en todos los dispositivos (después de cambiar la contraseña). */
  async salirDeTodo() {
    const c = await sb();
    await c.auth.signOut({ scope: 'global' });
  },
  /** Correo y nombre de la sesión actual, sin consultar el perfil (sirve para la sesión de recuperación). */
  async cuentaActual() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    return { correo: user.email, nombre: user.user_metadata?.nombre || '' };
  },
  async recuperarClave(correo) {
    const c = await sb();
    return ok(await c.auth.resetPasswordForEmail(correo, { redirectTo: location.origin + location.pathname }));
  },
  /** Enlaces de correo con token_hash (recuperar clave, confirmar cuenta, cambiar correo).
   *  A diferencia de ?code= (PKCE), funcionan aunque se abran en otro navegador o en el celular. */
  async verificarEnlace(tokenHash, tipo) {
    const c = await sb();
    return ok(await c.auth.verifyOtp({ token_hash: tokenHash, type: tipo }));
  },
  async cambiarClave(clave) {
    const c = await sb();
    return ok(await c.auth.updateUser({ password: clave }));
  },
  /**
   * ¿Debe la cuenta ver la guía de bienvenida? Se guarda en user_metadata.guia_vista para que
   * no dependa del dispositivo. Cuentas nuevas: false. Cuentas anteriores a este dato (sin él):
   * solo si se crearon hace menos de 48 h; las demás ya conocen el sistema.
   */
  async estadoGuia() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    const user = data.session?.user;
    if (!user) return null;
    const marca = user.user_metadata?.guia_vista;
    const creada = Date.parse(user.created_at);
    const reciente = Number.isFinite(creada) && Date.now() - creada < 48 * 3600 * 1000;
    return { id: user.id, pendiente: marca === false || (marca === undefined && reciente), marcada: marca === true };
  },
  /** Guarda en la cuenta que ya vio (o saltó) la guía. Devuelve el id de la cuenta. */
  async marcarGuiaVista() {
    const c = await sb();
    const { user } = ok(await c.auth.updateUser({ data: { guia_vista: true } }));
    return user?.id;
  },
  async alCambiarSesion(fn) {
    const c = await sb();
    c.auth.onAuthStateChange((evento) => fn(evento));
  },

  // ---------- Aulas y seguimiento ----------
  async crearAula(nombre) {
    const c = await sb();
    // El código es único en la base: si por azar ya existe, se genera otro (hasta 3 intentos).
    for (let intento = 0; ; intento++) {
      const codigo = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
      const r = await c.from('aulas').insert({ nombre, codigo }).select().single();
      if (r.error && /duplicate|unique/i.test(r.error.message) && /codigo/i.test(r.error.message) && intento < 2) continue;
      if (r.error && /row-level security/i.test(r.error.message)) throw new Error('Tu cuenta de docente aún no está aprobada.');
      return ok(r);
    }
  },
  /** Solo las aulas del docente que inició sesión (un administrador puede ver todas por RLS, pero aquí no). */
  async misAulas() {
    const c = await sb();
    const { data } = await c.auth.getSession();
    const id = data.session?.user?.id;
    if (!id) return [];
    return ok(await c.from('aulas').select('id, nombre, codigo, creado').eq('docente_id', id).order('creado', { ascending: false }));
  },
  async borrarAula(id) {
    const c = await sb();
    // Con RLS, borrar algo ajeno no da error: devuelve 0 filas. Se comprueba para no mentir al usuario.
    const filas = ok(await c.from('aulas').delete().eq('id', id).select('id'));
    if (!filas?.length) throw new Error('No tienes permiso para borrar esta aula o ya no existe.');
  },
  async seguimientoAula(aulaId) {
    const c = await sb();
    return ok(await c.from('estudiantes')
      .select('id, apodo, creado, progreso(actividad, puntaje, estrellas, fecha)')
      .eq('aula_id', aulaId).order('apodo'));
  },
  async borrarEstudiante(id) {
    const c = await sb();
    const filas = ok(await c.from('estudiantes').delete().eq('id', id).select('id'));
    if (!filas?.length) throw new Error('No tienes permiso para quitar a este estudiante o ya no existe.');
  },
  /** Público: verifica un código de aula y devuelve su nombre. */
  async nombreAula(codigo) {
    const c = await sb();
    return ok(await c.rpc('nombre_aula', { p_codigo: codigo.toUpperCase() }));
  },
  /** Público: guarda un resultado de un niño unido a un aula (sin cuenta). */
  async registrarProgreso(r) {
    const c = await sb();
    return ok(await c.rpc('registrar_progreso', {
      p_codigo: r.aulaCodigo, p_apodo: r.apodo, p_actividad: r.actividad,
      p_puntaje: r.puntaje, p_estrellas: r.estrellas, p_fecha: r.fecha,
    }));
  },
  async ranking(codigo) {
    const c = await sb();
    return ok(await c.rpc('ranking_aula', { p_codigo: codigo }));
  },

  // ---------- Biblioteca compartida de cuentos ----------
  async cuentosAprobados() {
    const c = await sb();
    return ok(await c.from('cuentos').select('id, titulo, autor_texto, edad, tema, portada, licencia').eq('estado', 'aprobado').order('creado', { ascending: false }));
  },
  async cuento(id) {
    const c = await sb();
    return ok(await c.from('cuentos').select('*').eq('id', id).maybeSingle());
  },
  async misCuentos() {
    const c = await sb();
    const u = await this.usuario();
    return ok(await c.from('cuentos').select('id, titulo, estado, creado').eq('subido_por', u.id).order('creado', { ascending: false }));
  },
  async cuentosPendientes() {
    const c = await sb();
    return ok(await c.from('cuentos').select('id, titulo, autor_texto, licencia, edad, tema, creado, portada').eq('estado', 'pendiente').order('creado'));
  },
  /** Sube las imágenes de las páginas al Storage y crea el cuento (queda pendiente de aprobación). */
  async subirCuento(cuento, alProgresar = () => {}) {
    const c = await sb();
    const u = await this.usuario();
    const carpeta = `${u.id}/${crypto.randomUUID()}`;
    const paginas = [];
    for (const [i, pag] of cuento.paginas.entries()) {
      let imagen = null;
      if (pag.imagen?.startsWith('data:')) {
        const ruta = `${carpeta}/p${String(i + 1).padStart(3, '0')}.jpg`;
        ok(await c.storage.from('cuentos').upload(ruta, dataURLaBlob(pag.imagen), { contentType: 'image/jpeg' }));
        imagen = c.storage.from('cuentos').getPublicUrl(ruta).data.publicUrl;
      }
      paginas.push({ texto: pag.texto || '', imagen });
      alProgresar(i + 1, cuento.paginas.length);
    }
    return ok(await c.from('cuentos').insert({
      titulo: cuento.titulo, autor_texto: cuento.autor || '', edad: cuento.edad || '', tema: cuento.tema || 'otro',
      licencia: cuento.licencia, video_url: cuento.video || null, paginas,
      portada: paginas.find((p) => p.imagen)?.imagen || null,
      estado: u.admin ? 'aprobado' : 'pendiente',
    }).select('id, estado').single());
  },
  async cambiarEstadoCuento(id, estado) {
    const c = await sb();
    return ok(await c.from('cuentos').update({ estado }).eq('id', id));
  },
  async borrarCuento(id) {
    const c = await sb();
    return ok(await c.from('cuentos').delete().eq('id', id));
  },

  // ---------- Foro de familias y docentes ----------
  async temas() {
    const c = await sb();
    return ok(await c.from('foro_temas').select('id, titulo, autor_nombre, categoria, creado, foro_respuestas(count)').eq('oculto', false).order('creado', { ascending: false }).limit(100));
  },
  async tema(id) {
    // Un enlace con un id mal escrito no es un error de la base: simplemente no existe.
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(id))) return { tema: null, respuestas: [] };
    const c = await sb();
    const tema = ok(await c.from('foro_temas').select('*').eq('id', id).maybeSingle());
    const respuestas = ok(await c.from('foro_respuestas').select('*').eq('tema_id', id).eq('oculto', false).order('creado'));
    return { tema, respuestas };
  },
  async crearTema({ titulo, cuerpo, categoria }) {
    const c = await sb();
    const u = await this.usuario();
    return ok(await c.from('foro_temas').insert({ titulo, cuerpo, categoria, autor_nombre: u.nombre }).select('id').single());
  },
  async responder(temaId, cuerpo) {
    const c = await sb();
    const u = await this.usuario();
    return ok(await c.from('foro_respuestas').insert({ tema_id: temaId, cuerpo, autor_nombre: u.nombre }));
  },
  async ocultar(tabla, id) {
    if (!['foro_temas', 'foro_respuestas'].includes(tabla)) throw new Error('Tabla no válida');
    const c = await sb();
    return ok(await c.from(tabla).update({ oculto: true }).eq('id', id));
  },
  async borrarForo(tabla, id) {
    if (!['foro_temas', 'foro_respuestas'].includes(tabla)) throw new Error('Tabla no válida');
    const c = await sb();
    return ok(await c.from(tabla).delete().eq('id', id));
  },
  async reportar(tabla, id) {
    const c = await sb();
    return ok(await c.rpc('reportar', { p_tabla: tabla, p_id: id }));
  },
  async reportados() {
    const c = await sb();
    const temas = ok(await c.from('foro_temas').select('id, titulo, cuerpo, autor_nombre, reportes').gt('reportes', 0).eq('oculto', false));
    const resp = ok(await c.from('foro_respuestas').select('id, cuerpo, autor_nombre, reportes, tema_id').gt('reportes', 0).eq('oculto', false));
    return { temas, resp };
  },

  // ---------- Avisos push (supabase/migracion-003-avisos-push.sql) ----------
  async guardarPush({ endpoint, p256dh, auth, manana, noche, zona }) {
    const c = await sb();
    return ok(await c.rpc('guardar_suscripcion_push', {
      p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_manana: manana, p_noche: noche, p_zona: zona,
    }));
  },
  async borrarPush(endpoint) {
    const c = await sb();
    return ok(await c.rpc('borrar_suscripcion_push', { p_endpoint: endpoint }));
  },

  // ---------- Contacto y boletín ----------
  async enviarContacto(m) {
    const c = await sb();
    return ok(await c.from('contacto').insert(m));
  },
  async mensajes() {
    const c = await sb();
    return ok(await c.from('contacto').select('*').order('creado', { ascending: false }).limit(200));
  },
  async borrarMensaje(id) {
    const c = await sb();
    return ok(await c.from('contacto').delete().eq('id', id));
  },
  async docentesPendientes() {
    const c = await sb();
    return ok(await c.rpc('docentes_pendientes'));
  },
  async aprobarDocente(id, aprobar) {
    const c = await sb();
    return ok(await c.rpc('aprobar_docente', { p_id: id, p_aprobar: aprobar }));
  },
  /** Pendientes del administrador: docentes por aprobar, cuentos por revisar y mensajes reportados del foro. */
  async avisosAdmin() {
    const [docentes, cuentos, rep] = await Promise.all([this.docentesPendientes(), this.cuentosPendientes(), this.reportados()]);
    return { docentes: docentes.length, cuentos: cuentos.length, reportes: rep.temas.length + rep.resp.length };
  },
  async estadisticas() {
    const c = await sb();
    return ok(await c.rpc('estadisticas_generales'));
  },
};
