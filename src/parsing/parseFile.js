const path = require('path');
const mammoth = require('mammoth');
const pdfParse = require('pdf-parse');

const TEXT_EXTENSIONS = new Set(['.txt', '.md']);

/**
 * Extrai texto real de um arquivo enviado, de acordo com a extensão.
 * Roda no servidor -- corrige o bug do protótipo original, que tentava ler
 * PDF/DOCX como texto puro no navegador e mandava binário para o modelo.
 * @param {{originalname: string, buffer: Buffer}} file
 * @returns {Promise<string>}
 */
async function parseFile(file) {
  const ext = path.extname(file.originalname).toLowerCase();

  if (ext === '.pdf') {
    const { text } = await pdfParse(file.buffer);
    return text;
  }

  if (ext === '.docx') {
    const { value } = await mammoth.extractRawText({ buffer: file.buffer });
    return value;
  }

  if (ext === '.doc') {
    throw new Error(
      `"${file.originalname}": formato .doc antigo não é suportado. Converta para .docx ou .pdf.`
    );
  }

  if (TEXT_EXTENSIONS.has(ext)) {
    return file.buffer.toString('utf-8');
  }

  if (['.png', '.jpg', '.jpeg'].includes(ext)) {
    // Materiais visuais não são transcritos nesta fase — apenas sinalizados.
    return `[Imagem anexada: ${file.originalname} — conteúdo visual não incluído no texto]`;
  }

  throw new Error(`"${file.originalname}": tipo de arquivo não suportado (${ext}).`);
}

/**
 * Faz o parse de uma lista de arquivos e concatena em um único bloco de
 * texto rotulado, pronto para entrar no prompt de extração.
 * @param {Array<{originalname: string, buffer: Buffer}>} files
 * @param {string} label
 */
async function parseFilesToText(files, label) {
  if (!files || files.length === 0) return '';

  const parts = [];
  for (const file of files) {
    const text = await parseFile(file);
    parts.push(`--- ${label}: ${file.originalname} ---\n${text.trim()}`);
  }
  return parts.join('\n\n');
}

module.exports = { parseFile, parseFilesToText };
