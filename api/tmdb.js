// api/tmdb.js - MONE's Cinema Party - VERSIONE DEFINITIVA
// Accetta sia API Key v3 (32 caratteri) che Bearer Token v4 (eyJ...)
// Niente catene .status().setHeader().send() - solo Node semplice, così non esplode su Vercel
module.exports = async (req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') { res.statusCode = 200; res.end(''); return; }

  var token = (process.env.TMDB_API_KEY || '').trim();
  if (!token) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, status_message: 'TMDB_API_KEY mancante su Vercel - Settings > Environment Variables' }));
    return;
  }

  // endpoint arriva come: /movie/popular?language=it-IT&page=1
  // Vercel lo mette in req.query.endpoint (già decodificato)
  var endpointRaw = req.query ? (req.query.endpoint || '/movie/popular') : '/movie/popular';
  // Se per qualche motivo è un array, prendi il primo
  if (Array.isArray(endpointRaw)) endpointRaw = endpointRaw[0];
  endpointRaw = String(endpointRaw);

  // Separa path e query: /discover/movie?language=it-IT&sort_by=...
  var qPos = endpointRaw.indexOf('?');
  var path = qPos === -1 ? endpointRaw : endpointRaw.slice(0, qPos);
  var extraQs = qPos === -1 ? '' : endpointRaw.slice(qPos + 1);
  if (path.charAt(0) !== '/') path = '/' + path;

  // Capisci che chiave hai:
  // - v4 Bearer: lunga (>100), contiene 2 punti, inizia con eyJ
  // - v3 API Key: corta (32), senza punti
  var isBearer = token.length > 100 && token.indexOf('.') !== -1;
  var url, headers = { 'accept': 'application/json' };
  if (isBearer) {
    url = 'https://api.themoviedb.org/3' + path + (extraQs ? '?' + extraQs : '');
    headers['Authorization'] = 'Bearer ' + token;
  } else {
    var sep = extraQs ? extraQs + '&' : '';
    url = 'https://api.themoviedb.org/3' + path + '?' + sep + 'api_key=' + encodeURIComponent(token);
  }

  try {
    var r = await fetch(url, { headers: headers });
    var text = await r.text();
    res.statusCode = r.status;
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
    res.end(text);
  } catch (e) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ success: false, status_message: 'Errore fetch TMDB: ' + e.message }));
  }
};
