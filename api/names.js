const { STUDENTS, send } = require('../lib/common');
// רק שמות וכיתות – בלי תעודות זהות
module.exports = (req, res) => send(res, 200, STUDENTS.map((s, i) => ({ i, name: s[0], cls: s[1] })));
