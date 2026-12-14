// One time setup (mee computer nundi): node setup.js "<DATABASE_URL>" 20
// Tables create chesi volunteer logins (vol1..volN, random passwords) print chestundi.
const { Pool } = require('pg'), bcrypt = require('bcryptjs'), crypto = require('crypto'), fs = require('fs');
const url = process.argv[2] || process.env.DATABASE_URL, n = +process.argv[3] || 5;
if (!url) { console.log('Usage: node setup.js "<DATABASE_URL>" <number of counters>'); process.exit(1); }
(async () => {
  const pool = new Pool({ connectionString: url, ssl: { rejectUnauthorized: false } });
  await pool.query(fs.readFileSync(__dirname + '/schema.sql', 'utf8'));
  console.log('ID,PASSWORD,COUNTER  (save chesi volunteers ki ivvandi)');
  for (let i = 1; i <= n; i++) {
    const pw = crypto.randomBytes(3).toString('hex');
    await pool.query('INSERT INTO volunteers VALUES($1,$2,$3,$4) ON CONFLICT (id) DO UPDATE SET pw_hash=$3, counter_no=$4', ['vol' + i, 'Volunteer ' + i, bcrypt.hashSync(pw, 10), i]);
    console.log(`vol${i},${pw},${i}`);
  }
  await pool.end();
})().catch(e => { console.error('Error:', e.message); process.exit(1); });
