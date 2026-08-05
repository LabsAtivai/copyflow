// Alguns provedores ocasionalmente retornam bytes de controle (ex: NUL) no
// lugar de caracteres acentuados em campos de texto — observado especialmente
// em respostas JSON estruturadas mais longas. Nunca deixamos esses bytes
// vazarem para o banco de dados ou para o HTML do usuário.
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g;

function sanitizeValue(value) {
  if (typeof value === 'string') {
    return value.replace(CONTROL_CHARS, '');
  }
  if (Array.isArray(value)) {
    return value.map(sanitizeValue);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      clean[key] = sanitizeValue(val);
    }
    return clean;
  }
  return value;
}

module.exports = { sanitizeValue };
