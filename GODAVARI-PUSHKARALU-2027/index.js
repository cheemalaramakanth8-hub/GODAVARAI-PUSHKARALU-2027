// Vercel serverless API (Express + Postgres)
const express = require('express'), { Pool } = require('pg'), bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const SECRET = process.env.JWT_SECRET;
const pool = global._pool || (global._pool = new Pool({ connectionString: process.env.DATABASE_URL || process.env.POSTGRES_URL, ssl: { rejectUnauthorized: false }, max: 3 }));
const q = (s, p) => pool.query(s, p).then(r => r.rows);
const one = async (s, p) => (await q(s, p))[0];
const app = express(); app.use(express.json());

const bad = (m, s = 400) => { const e = new Error(m); e.status = s; throw e; };
const A = h => async (req, res) => { try { res.json(await h(req)); } catch (e) {
  if (e.code === '23505') return res.status(409).json({ error: 'QR already used' });
  res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error: ' + e.message }); } };
const auth = (req, res, next) => { try { req.v = jwt.verify((req.headers.authorization || '').slice(7), SECRET); next(); } catch { res.status(401).json({ error: 'Login required' }); } };
const log = (fid, code, c) => q('INSERT INTO scan_log(family_id,code,counter_no) VALUES($1,$2,$3)', [fid, code, c]);
const info = async code => {
  const m = await one('SELECT family_id FROM qr_codes WHERE code=$1', [code]); if (!m) bad('Ee QR register avvaledu', 404);
  const f = await one('SELECT * FROM families WHERE family_id=$1', [m.family_id]);
  return { family_id: m.family_id, head_name: f.head_name, contact: f.contact,
    members: await q('SELECT code,name,role FROM qr_codes WHERE family_id=$1 ORDER BY code', [m.family_id]) };
};

app.post('/api/login', A(async r => {
  if (!SECRET) bad('Server JWT_SECRET set cheyyaledu', 500);
  const v = await one('SELECT * FROM volunteers WHERE id=$1', [r.body.id]);
  if (!v || !bcrypt.compareSync(r.body.password || '', v.pw_hash)) bad('Invalid login', 401);
  return { token: jwt.sign({ id: v.id, counter: v.counter_no }, SECRET, { expiresIn: '12h' }), name: v.name, counter: v.counter_no };
}));

// 1. DATA ENTRY
app.post('/api/entry', auth, A(async r => {
  let { code, name, aadhar_last4, contact, family_id } = r.body;
  if (!code || !name) bad('Code and name kavali');
  if (await one('SELECT 1 FROM qr_codes WHERE code=$1', [code])) bad('QR already used', 409);
  let role = 'member';
  if (!family_id) {
    if (!/^\d{4}$/.test(aadhar_last4 || '')) bad('Aadhaar last 4 digits ivvandi');
    if (!/^\d{10}$/.test(contact || '')) bad('10-digit contact number ivvandi');
    family_id = 'F' + String((await one("SELECT nextval('family_seq') n")).n).padStart(5, '0');
    await q('INSERT INTO families(family_id,head_name,contact,aadhar_last4,counter_no) VALUES($1,$2,$3,$4,$5)', [family_id, name, contact, aadhar_last4, r.v.counter]);
    role = 'head';
  } else if (!await one('SELECT 1 FROM families WHERE family_id=$1', [family_id])) bad('Family ledu', 404);
  await q('INSERT INTO qr_codes(code,family_id,name,role) VALUES($1,$2,$3,$4)', [code, family_id, name, role]);
  await log(family_id, code, r.v.counter);
  return { family_id };
}));
app.post('/api/family', auth, A(r => info(r.body.code)));

// 2. CHECKPOINT SCAN
app.post('/api/checkpoint', auth, A(async r => { const i = await info(r.body.code); await log(i.family_id, r.body.code, r.v.counter); return i; }));
app.post('/api/checkpoint/finish', auth, A(async r => {
  const { family_id, scanned = [] } = r.body;
  const missing = (await q('SELECT code,name FROM qr_codes WHERE family_id=$1', [family_id])).filter(m => !scanned.includes(m.code)).map(m => m.name);
  if (!missing.length) return { complete: true };
  const p = await one('SELECT counter_no c FROM scan_log WHERE family_id=$1 AND counter_no<>$2 ORDER BY id DESC LIMIT 1', [family_id, r.v.counter]);
  const prev = p ? p.c : Math.max(1, r.v.counter - 1);
  await q("INSERT INTO complaints(family_id,missing_names,last_counter,notify_counter,source,raised_by) VALUES($1,$2,$3,$4,'checkpoint',$5)",
    [family_id, 'Missing: ' + missing.join(', '), r.v.counter, prev, r.v.id]);
  return { complete: false, missing, notify_counter: prev };
}));

// 3. RAISE COMPLAINT -> next counter after the last scan
app.post('/api/complaint', auth, A(async r => {
  const i = await info(r.body.code);
  const l = await one('SELECT counter_no c FROM scan_log WHERE family_id=$1 ORDER BY id DESC LIMIT 1', [i.family_id]);
  const last = l ? l.c : r.v.counter;
  await q("INSERT INTO complaints(family_id,missing_names,last_counter,notify_counter,source,raised_by) VALUES($1,'Family member missing',$2,$3,'manual',$4)", [i.family_id, last, last + 1, r.v.id]);
  return { family_id: i.family_id, notify_counter: last + 1 };
}));
app.get('/api/alerts', auth, A(r => q(`SELECT c.family_id,c.missing_names,c.last_counter,f.head_name,f.contact FROM complaints c
  JOIN families f ON f.family_id=c.family_id WHERE c.notify_counter=$1 AND c.status='open' ORDER BY c.id DESC`, [r.v.counter])));

// 4. FIND COMPLAINT
app.post('/api/find', auth, A(async r => {
  const i = await info(r.body.code);
  const c = await one("SELECT id FROM complaints WHERE family_id=$1 AND status='open'", [i.family_id]);
  if (!c) return { found: false };
  await q("UPDATE complaints SET status='found' WHERE family_id=$1 AND status='open'", [i.family_id]);
  return { found: true, message: `Person found! Family ${i.family_id} (head: ${i.head_name}, ${i.contact}) counter ${r.v.counter} daggara dorikaru.` };
}));

// 5. DATA DELETE only after ALL members scanned
app.post('/api/delete', auth, A(async r => {
  const { family_id, codes = [] } = r.body;
  const rest = (await q('SELECT code FROM qr_codes WHERE family_id=$1', [family_id])).filter(m => !codes.includes(m.code));
  if (rest.length) bad(`Inka ${rest.length} members scan cheyyali`);
  const c = await pool.connect();
  try { await c.query('BEGIN');
    for (const t of ['qr_codes', 'scan_log', 'complaints', 'families']) await c.query(`DELETE FROM ${t} WHERE family_id=$1`, [family_id]);
    await c.query('COMMIT'); } catch (e) { await c.query('ROLLBACK'); throw e; } finally { c.release(); }
  return { success: true };
}));

module.exports = app;
