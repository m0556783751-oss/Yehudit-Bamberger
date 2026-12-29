const { redis, lessonsOf, body, send, check, PER } = require('../lib/common');
// שמירה: אפשר רק להוסיף שיעורים. שיעור שנשמר פעם אחת לא נספר שוב ולא נמחק.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { error: 'POST only' });
  try {
    const { i, tz, lessons } = await body(req);
    const c = await check(i, tz);
    if (c.error) return send(res, 200, { error: c.error });
    const add = lessonsOf(Array.isArray(lessons) ? lessons : []);
    let added = 0;
    if (add.length) [added] = await redis([['SADD', 'l:' + i, ...add.map(String)], ['SET', 't:' + i, String(Date.now())]]);
    const [arr] = await redis([['SMEMBERS', 'l:' + i]]);
    const list = lessonsOf(arr);
    send(res, 200, { points: list.length * PER, count: list.length, added, addedPoints: added * PER });
  } catch (e) { send(res, 500, { error: e.message === 'missing-db' ? 'מסד הנתונים עוד לא חובר.' : 'שגיאת שרת. נסי שוב.' }); }
};
