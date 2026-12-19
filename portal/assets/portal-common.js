/** Shared Employee Portal helpers: bilingual dictionary, API client, toasts. */
export { escapeHtml as esc } from './markdown.js';

const LANG_KEY = 'ppo_lang_v3'; // shared with the public site

export const I18N = {
  en: {
    portal_title: 'Employee Portal',
    brain_title: 'Corporate Brain',
    lang_toggle: 'Español',
    sign_out: 'Sign out',
    back_site: 'Public site',
    loading: 'Loading…',
    signed_in_as: 'Signed in as',
    role_admin: 'Owner / Admin',
    role_staff: 'Staff',
    hub_hello: 'Welcome to the team portal',
    hub_sub: 'Find store procedures, onboarding steps, and your schedule resources here.',
    hub_open_brain: 'Open Corporate Brain',
    hub_open_brain_sub: 'Wiki, facts, activity log, staff access, and backups (owners only).',
    hub_resources: 'Staff resources',
    hub_no_docs: 'No staff resources are published yet.',
    hub_quick: 'Quick links',
    hub_hours: 'Store hours: Thu–Sat 10a–6p · Sun 10a–5p · Mon–Wed closed (warehouse intake)',
    hub_jobs: 'Job openings page',
    hub_visit: 'Store address & map',
    back_list: 'Back to list',
    updated: 'Updated',
    nav_docs_brain: 'Corporate brain',
    nav_docs_staff: 'Staff resources',
    nav_tools: 'Tools',
    tool_tasks: 'Task board',
    tool_decisions: 'Decisions',
    tool_contacts: 'Contacts',
    tool_accounts: 'Accounts map',
    tool_log: 'Log activity',
    tool_staff: 'Staff access',
    tool_audit: 'Audit & backups',
    tool_new: 'New document',
    tasks_heading: 'Compliance & operations task board',
    tasks_add: 'New task',
    tasks_all: 'All',
    tasks_open_only: 'Active only',
    tasks_done_log: 'Done + Log Ch. 07',
    tasks_reopen: 'Reopen',
    tasks_edit: 'Edit',
    tasks_empty: 'No tasks match this filter.',
    tasks_saved: 'Task saved.',
    tasks_logged: 'Task completed and logged to Chapter 07.',
    f_title: 'Title',
    f_domain: 'Domain / Category',
    f_priority: 'Priority',
    f_status: 'Status',
    f_owner: 'Owner',
    f_due: 'Due / Trigger date',
    f_decision: 'Linked decision (e.g. DEC-001)',
    f_evidence: 'Evidence / Drive target',
    f_notes: 'Notes',
    dec_heading: 'Corporate decision register',
    dec_add: 'Record decision',
    dec_by: 'Decided by',
    dec_options: 'Options considered',
    dec_rationale: 'Rationale',
    dec_review: 'Review date',
    dec_log_chk: 'Also append to Chapter 07 activity log',
    dec_make_task: '+ Linked task',
    dec_empty: 'No decisions recorded yet.',
    dec_saved: 'Decision saved.',
    dec_logged: 'Decision recorded and logged to Chapter 07.',
    con_heading: 'Contacts & organizations directory',
    con_add: 'Add contact',
    con_name: 'Name',
    con_org: 'Organization',
    con_cat: 'Category',
    con_email: 'Email',
    con_phone: 'Phone',
    con_addr: 'Address',
    con_last: 'Last contact',
    con_empty: 'No contacts match this filter.',
    con_saved: 'Contact saved.',
    acc_heading: 'Accounts, access & continuity map',
    acc_help: 'Track which login owns each service and who holds 2FA. NEVER store passwords, PINs, or API tokens here.',
    acc_add: 'Add service',
    acc_service: 'Service / Portal',
    acc_login: 'Login identifier (never password)',
    acc_mfa: '2FA / MFA holder',
    acc_recovery: 'Recovery method',
    acc_url: 'Portal URL',
    acc_empty: 'No accounts recorded yet.',
    acc_saved: 'Account entry saved.',
    view: 'View',
    edit: 'Edit',
    save: 'Save',
    cancel: 'Cancel',
    history: 'History',
    saving: 'Saving…',
    saved: 'Saved',
    unsaved: 'Unsaved changes',
    conflict: 'Someone else saved this document. Reload to get the latest version, then re-apply your edit.',
    reload: 'Reload',
    restore: 'Load into editor',
    revision: 'Revision',
    by: 'by',
    log_heading: 'Append to Chapter 07 activity log',
    log_help: 'Write one completed action. Use short, active sentences. Never paste SSNs, account numbers, or tokens.',
    log_date: 'Date',
    log_category: 'Category',
    log_event: 'Completed action',
    log_evidence: 'Evidence (filing #, Gmail ID, Drive ID)',
    log_submit: 'Append entry',
    log_done: 'Entry appended to Chapter 07.',
    staff_heading: 'Staff Google accounts',
    staff_help: 'Staff see only the Employee Portal and staff resources. Owners are managed in Cloudflare secrets.',
    staff_email: 'Google account email',
    staff_name: 'Name',
    staff_add: 'Grant access',
    staff_revoke: 'Revoke',
    staff_active: 'Active',
    staff_revoked: 'Revoked',
    staff_none: 'No staff accounts yet.',
    audit_heading: 'Recent activity',
    backup_heading: 'Nightly Google Drive backups',
    backup_none: 'No backup runs recorded yet.',
    new_heading: 'Create a document',
    new_slug: 'ID (letters, numbers, dashes)',
    new_title: 'Title',
    new_audience: 'Audience',
    new_kind: 'Format',
    aud_brain: 'Corporate brain (owners only)',
    aud_staff: 'Staff resource (staff + owners)',
    create: 'Create',
    lint_heading: 'Wiki health check',
    lint_errors: 'errors',
    lint_warnings: 'warnings',
    radar_item: 'Deadline / credential',
    radar_due: 'Due',
    radar_left: 'Days left',
    search_label: 'Search all documents',
    search_ph: 'Search all chapters… (Ctrl+K)',
    search_none: 'No matches',
    search_count: '{n} matches in {d} documents',
    err_generic: 'Something went wrong. Please try again.'
  },
  es: {
    portal_title: 'Portal de Empleados',
    brain_title: 'Cerebro Corporativo',
    lang_toggle: 'English',
    sign_out: 'Cerrar sesión',
    back_site: 'Sitio público',
    loading: 'Cargando…',
    signed_in_as: 'Sesión iniciada como',
    role_admin: 'Dueña / Administración',
    role_staff: 'Personal',
    hub_hello: 'Bienvenido al portal del equipo',
    hub_sub: 'Aquí encontrará los procedimientos de la tienda, los pasos de incorporación y los recursos de horarios.',
    hub_open_brain: 'Abrir el Cerebro Corporativo',
    hub_open_brain_sub: 'Wiki, datos, registro de actividad, acceso del personal y copias de seguridad (solo dueños).',
    hub_resources: 'Recursos para el personal',
    hub_no_docs: 'Todavía no hay recursos publicados para el personal.',
    hub_quick: 'Enlaces rápidos',
    hub_hours: 'Horario: Jue–Sáb 10a–6p · Dom 10a–5p · Lun–Mié cerrado (recepción de mercancía)',
    hub_jobs: 'Página de empleos',
    hub_visit: 'Dirección y mapa de la tienda',
    back_list: 'Volver a la lista',
    updated: 'Actualizado',
    nav_docs_brain: 'Cerebro corporativo',
    nav_docs_staff: 'Recursos para el personal',
    nav_tools: 'Herramientas',
    tool_tasks: 'Tablero de tareas',
    tool_decisions: 'Decisiones',
    tool_contacts: 'Contactos',
    tool_accounts: 'Mapa de cuentas',
    tool_log: 'Registrar actividad',
    tool_staff: 'Acceso del personal',
    tool_audit: 'Auditoría y copias',
    tool_new: 'Nuevo documento',
    tasks_heading: 'Tablero de tareas de cumplimiento y operaciones',
    tasks_add: 'Nueva tarea',
    tasks_all: 'Todas',
    tasks_open_only: 'Solo activas',
    tasks_done_log: 'Completar + Registrar Cap. 07',
    tasks_reopen: 'Reabrir',
    tasks_edit: 'Editar',
    tasks_empty: 'Ninguna tarea coincide con este filtro.',
    tasks_saved: 'Tarea guardada.',
    tasks_logged: 'Tarea completada y registrada en el Capítulo 07.',
    f_title: 'Título',
    f_domain: 'Área / Categoría',
    f_priority: 'Prioridad',
    f_status: 'Estado',
    f_owner: 'Responsable',
    f_due: 'Fecha límite / activación',
    f_decision: 'Decisión vinculada (ej. DEC-001)',
    f_evidence: 'Evidencia / ubicación en Drive',
    f_notes: 'Notas',
    dec_heading: 'Registro de decisiones corporativas',
    dec_add: 'Registrar decisión',
    dec_by: 'Decidido por',
    dec_options: 'Opciones consideradas',
    dec_rationale: 'Justificación',
    dec_review: 'Fecha de revisión',
    dec_log_chk: 'También agregar al registro del Capítulo 07',
    dec_make_task: '+ Tarea vinculada',
    dec_empty: 'Todavía no hay decisiones registradas.',
    dec_saved: 'Decisión guardada.',
    dec_logged: 'Decisión guardada y registrada en el Capítulo 07.',
    con_heading: 'Directorio de contactos y organizaciones',
    con_add: 'Agregar contacto',
    con_name: 'Nombre',
    con_org: 'Organización',
    con_cat: 'Categoría',
    con_email: 'Correo',
    con_phone: 'Teléfono',
    con_addr: 'Dirección',
    con_last: 'Último contacto',
    con_empty: 'Ningún contacto coincide con este filtro.',
    con_saved: 'Contacto guardado.',
    acc_heading: 'Mapa de cuentas, acceso y continuidad',
    acc_help: 'Registre qué cuenta administra cada servicio y quién tiene la verificación en 2 pasos. NUNCA guarde contraseñas, PIN ni tokens aquí.',
    acc_add: 'Agregar servicio',
    acc_service: 'Servicio / Portal',
    acc_login: 'Identificador de acceso (nunca contraseña)',
    acc_mfa: 'Titular de 2FA / MFA',
    acc_recovery: 'Método de recuperación',
    acc_url: 'URL del portal',
    acc_empty: 'Todavía no hay cuentas registradas.',
    acc_saved: 'Cuenta guardada.',
    view: 'Ver',
    edit: 'Editar',
    save: 'Guardar',
    cancel: 'Cancelar',
    history: 'Historial',
    saving: 'Guardando…',
    saved: 'Guardado',
    unsaved: 'Cambios sin guardar',
    conflict: 'Otra persona guardó este documento. Recargue para obtener la versión más reciente y vuelva a aplicar su cambio.',
    reload: 'Recargar',
    restore: 'Cargar en el editor',
    revision: 'Revisión',
    by: 'por',
    log_heading: 'Agregar al registro de actividad (Capítulo 07)',
    log_help: 'Escriba una acción completada. Use oraciones cortas y activas. Nunca pegue números de seguro social, cuentas o tokens.',
    log_date: 'Fecha',
    log_category: 'Categoría',
    log_event: 'Acción completada',
    log_evidence: 'Evidencia (n.º de trámite, ID de Gmail, ID de Drive)',
    log_submit: 'Agregar entrada',
    log_done: 'Entrada agregada al Capítulo 07.',
    staff_heading: 'Cuentas de Google del personal',
    staff_help: 'El personal solo ve el Portal de Empleados y sus recursos. Los dueños se administran en los secretos de Cloudflare.',
    staff_email: 'Correo de la cuenta de Google',
    staff_name: 'Nombre',
    staff_add: 'Dar acceso',
    staff_revoke: 'Quitar acceso',
    staff_active: 'Activo',
    staff_revoked: 'Sin acceso',
    staff_none: 'Todavía no hay cuentas del personal.',
    audit_heading: 'Actividad reciente',
    backup_heading: 'Copias nocturnas en Google Drive',
    backup_none: 'Todavía no hay copias registradas.',
    new_heading: 'Crear un documento',
    new_slug: 'ID (letras, números, guiones)',
    new_title: 'Título',
    new_audience: 'Audiencia',
    new_kind: 'Formato',
    aud_brain: 'Cerebro corporativo (solo dueños)',
    aud_staff: 'Recurso del personal (personal y dueños)',
    create: 'Crear',
    lint_heading: 'Revisión de salud de la wiki',
    lint_errors: 'errores',
    lint_warnings: 'advertencias',
    radar_item: 'Fecha límite / credencial',
    radar_due: 'Vence',
    radar_left: 'Días restantes',
    search_label: 'Buscar en todos los documentos',
    search_ph: 'Buscar en todos los capítulos… (Ctrl+K)',
    search_none: 'Sin resultados',
    search_count: '{n} resultados en {d} documentos',
    err_generic: 'Algo salió mal. Inténtelo de nuevo.'
  }
};

export let lang = (() => {
  try { return localStorage.getItem(LANG_KEY) === 'es' ? 'es' : 'en'; } catch { return 'en'; }
})();

export function t(key) {
  return (I18N[lang] && I18N[lang][key]) || I18N.en[key] || key;
}

export function applyI18n(root = document) {
  document.documentElement.lang = lang;
  root.querySelectorAll('[data-i18n]').forEach((el) => { el.textContent = t(el.getAttribute('data-i18n')); });
  root.querySelectorAll('[data-i18n-placeholder]').forEach((el) => { el.placeholder = t(el.getAttribute('data-i18n-placeholder')); });
}

export function toggleLang(onChange) {
  lang = lang === 'en' ? 'es' : 'en';
  try { localStorage.setItem(LANG_KEY, lang); } catch { /* private mode */ }
  applyI18n();
  if (onChange) onChange(lang);
}

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(`/api/portal/${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'same-origin',
    cache: 'no-store'
  });
  let data = {};
  try { data = await res.json(); } catch { /* non-JSON */ }
  if (!res.ok || data.ok === false) {
    const err = new Error(data.error || `HTTP ${res.status}`);
    err.status = res.status;
    err.data = data;
    throw err;
  }
  return data;
}

let toastTimer;
export function toast(msg, isErr = false) {
  let el = document.getElementById('toast');
  if (!el) {
    el = document.createElement('div');
    el.id = 'toast';
    el.setAttribute('role', 'status');
    el.setAttribute('aria-live', 'polite');
    document.body.appendChild(el);
  }
  el.className = `toast${isErr ? ' err' : ''}`;
  el.textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.remove(), 4200);
}

export function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(lang === 'es' ? 'es-US' : 'en-US', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'America/New_York' });
}
