const STUDENTS = require('./students');
const crypto = require('crypto');
const SALT = 'bais-yaakov-netanya-raffle-5787';
const idHash = d => crypto.scryptSync(d, SALT, 32, { N: 16384, r: 8, p: 1 }).toString('hex');
const PER = 20, TOTAL = 40;

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function redis(cmds) {
  if (!URL_ || !TOKEN) throw new Error('missing-db');
  const r = await fetch(URL_ + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(cmds)
  });
  if (!r.ok) throw new Error('db ' + r.status);
  const out = await r.json();
  return out.map(x => { if (x.error) throw new Error(x.error); return x.result; });
}

const digits = v => { const d = String(v == null ? '' : v).replace(/\D/g, ''); return d ? ('000000000' + d).slice(-9) : ''; };
const lessonsOf = arr => (arr || []).map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= TOTAL).sort((a, b) => a - b);

async function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  let s = ''; for await (const c of req) s += c;
  try { return JSON.parse(s || '{}'); } catch { return {}; }
}
function send(res, code, obj) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(obj));
}
function student(i) {
  i = Number(i);
  return Number.isInteger(i) && i >= 0 && i < STUDENTS.length ? STUDENTS[i] : null;
}
// בדיקת תעודת זהות עם הגבלת ניסיונות: 5 שגיאות = חסימה ל־10 דקות
async function check(i, tz) {
  const s = student(i);
  if (!s) return { error: 'שם לא נמצא.' };
  const [fails] = await redis([['GET', 'fail:' + i]]);
  if (Number(fails || 0) >= 5) return { error: 'יותר מדי ניסיונות. נסי שוב בעוד כמה דקות או פני למארגנת.' };
  if (!s[2]) return { error: 'תעודת הזהות שלך עדיין לא הוזנה במערכת. פני למארגנת.' };
  const d = digits(tz);
  if (d.length !== 9 || !crypto.timingSafeEqual(Buffer.from(idHash(d)), Buffer.from(s[2]))) {
    await redis([['INCR', 'fail:' + i], ['EXPIRE', 'fail:' + i, '600']]);
    return { error: 'תעודת הזהות לא תואמת לשם שנבחר. נסי שוב.' };
  }
  return { s };
}

module.exports = { STUDENTS, PER, TOTAL, redis, digits, lessonsOf, body, send, student, check };
