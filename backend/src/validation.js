export function fail(status, message) { throw Object.assign(new Error(message), { status }); }
export function text(value, field, min = 1, max = 4000) {
  if (typeof value !== 'string' || value.trim().length < min || value.trim().length > max) fail(400, `${field}: texto de ${min} a ${max} caracteres requerido.`);
  return value.trim();
}
export function number(value, field, min = 0, max = 10000000, integer = false) {
  if (!['number', 'string'].includes(typeof value) || value === '' || !Number.isFinite(Number(value)) || Number(value) < min || Number(value) > max || (integer && !Number.isInteger(Number(value)))) fail(400, `${field}: número válido entre ${min} y ${max} requerido.`);
  return Number(value);
}
export function choice(value, values, field = 'status') { if (!values.includes(value)) fail(400, `${field}: valores permitidos: ${values.join(', ')}.`); return value; }
export function email(value) { const e = text(value, 'email', 3, 254).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) fail(400, 'Correo inválido.'); return e; }
export function date(value, field) { if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) fail(400, `${field}: fecha YYYY-MM-DD válida requerida.`); return value; }
export const pick = (obj, keys) => Object.fromEntries(keys.filter(k => obj[k] !== undefined).map(k => [k, obj[k]]));
export function find(rows, id) { const row = rows.find(x => x.id === id); if (!row) fail(404, 'Registro no encontrado.'); return row; }
export const displayDate = () => new Intl.DateTimeFormat('es-PE', { dateStyle: 'long', timeZone: 'America/Lima' }).format(new Date());
