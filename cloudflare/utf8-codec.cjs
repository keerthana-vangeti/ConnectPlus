// Express loads its default body parser at import time. The Worker uses its
// own JSON reader, so only UTF-8 conversion is needed here.
function encodingExists(name) {
  return /^utf-?8$/i.test(name || 'utf8');
}
function decode(bytes, name) {
  if (!encodingExists(name)) throw new Error('Unsupported encoding');
  return new TextDecoder('utf-8').decode(bytes);
}
function encode(text, name) {
  if (!encodingExists(name)) throw new Error('Unsupported encoding');
  return Buffer.from(text, 'utf8');
}
module.exports = { encodingExists, decode, encode };
