// api/tmdb.js - gestisce endpoint con query dentro (es. /discover/movie?language=it-IT&primary_release_date...)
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
  const url = 'https://api.themoviedb.org/3' + endpoint + (qs ? '?' + qs : '');
  try {
    const r = await fetch(url, { headers: { Authorization: 'Bearer ' + token, accept: 'application/json' } });
    const text = await r.text();
    res.status(r.status).setHeader('Content-Type', 'application/json').send(text);
  } catch (e) {
    res.status(500).json({ success: false, status_message: 'Errore fetch TMDB: ' + e.message });
  }
}
