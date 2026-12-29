const { redis, lessonsOf, body, send, check } = require('../lib/common');
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  try {
    const { i, tz } = await body(req);
    const c = await check(i, tz);
    if (c.error) return send(res, 200, { error: c.error });
    const [arr] = await redis([['SMEMBERS', 'l:' + i]]);
    send(res, 200, { name: c.s[0], lessons: lessonsOf(arr) });
  } catch (e) { send(res, 500, { error: e.message === 'missing-db' ? 'מסד הנתונים עוד לא חובר.' : 'שגיאת שרת. נסי שוב.' }); }
};
