const { STUDENTS, redis, lessonsOf, body, send, PER } = require('../lib/common');
const crypto = require('crypto');
// דף המנהלת: מחזיר את הנקודות של כולן, רק עם הסיסמה שמוגדרת ב־ADMIN_PASSWORD
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  const { password } = await body(req);
  const want = process.env.ADMIN_PASSWORD || '';
  const a = Buffer.from(String(password || '')), b = Buffer.from(want);
  if (!want || a.length !== b.length || !crypto.timingSafeEqual(a, b)) return send(res, 200, { error: 'סיסמה שגויה.' });
  try {
    const cmds = [];
    STUDENTS.forEach((s, i) => { cmds.push(['SMEMBERS', 'l:' + i]); cmds.push(['GET', 't:' + i]); });
    const out = await redis(cmds);
    const rows = STUDENTS.map((s, i) => {
      const l = lessonsOf(out[i * 2]);
      return { name: s[0], cls: s[1], lessons: l, count: l.length, points: l.length * PER, updated: out[i * 2 + 1] ? Number(out[i * 2 + 1]) : null };
    });
    send(res, 200, { rows });
  } catch (e) { send(res, 500, { error: e.message === 'missing-db' ? 'מסד הנתונים עוד לא חובר.' : 'שגיאת שרת.' }); }
};
