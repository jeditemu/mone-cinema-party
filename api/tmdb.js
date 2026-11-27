// api/tmdb.js - FIX: accetta sia API Key v3 (corta) che Bearer Token v4 (lungo eyJ...)
// Se metti la v3, la manda come ?api_key= - Se metti la v4, la manda come Bearer
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  if (req.method === 'OPTIONS') return res.status(200).end();
  const token = process.env.TMDB_API_KEY;
  if (!token) return res.status(500).json({ success: false, status_message: 'TMDB_API_KEY mancante su Vercel' });
  let endpoint = req.query.endpoint || '/movie/popular';
  // Se endpoint contiene già ?, separa path e query
  let extraQs = '';
  if (endpoint.includes('?')) { const parts = endpoint.split('?'); endpoint = parts[0]; extraQs = parts[1] || ''; }
  const params = new URLSearchParams(req.query);
  params.delete('endpoint');
  const qsFromQuery = params.toString();
  const qs = [extraQs, qsFromQuery].filter(Boolean).join('&');
  // CAPISCI CHE TIPO DI CHIAVE HAI:
  // - Token v4 (Bearer) = lungo, contiene 2 punti, inizia con eyJ
  // - API Key v3 = 32 caratteri esadecimali, senza punti
  const isBearer = token.includes('.') && token.length > 100;
  let url, headers = { accept: 'application/json' };
  if (isBearer) {
    // Token v4 -> Bearer, senza api_key in URL
    url = 'https://api.themoviedb.org/3' + endpoint + (qs ? '?' + qs : '');
    headers.Authorization = 'Bearer ' + token;
  } else {
    // API Key v3 -> ?api_key= in URL, senza Bearer
    const sep = qs ? qs + '&' : '';
    url = 'https://api.themoviedb.org/3' + endpoint + '?' + sep + 'api_key=' + token;
  }
  try {
    const r = await fetch(url, { headers });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (e) {
    res.status(500).json({ success: false, status_message: 'Errore fetch TMDB: ' + e.message });
  }
}
