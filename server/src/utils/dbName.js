// Database name from a mongodb:// or mongodb+srv:// URI ("" if none).
// A regex rather than new URL(), because multi-host URIs are not valid WHATWG URLs.
function dbNameFromUri(uri) {
  const match = /^mongodb(?:\+srv)?:\/\/[^/]+\/([^?]*)/.exec(uri || '');
  return match ? decodeURIComponent(match[1]) : '';
}

module.exports = { dbNameFromUri };
