-- Pushkaralu QR Seva database (Postgres). setup.js ee file ni run chestundi.
CREATE TABLE IF NOT EXISTS volunteers(id TEXT PRIMARY KEY, name TEXT, pw_hash TEXT, counter_no INTEGER);
CREATE TABLE IF NOT EXISTS families(family_id TEXT PRIMARY KEY, head_name TEXT, contact TEXT, aadhar_last4 TEXT, counter_no INTEGER, created_at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS qr_codes(code TEXT PRIMARY KEY, family_id TEXT, name TEXT, role TEXT);
CREATE TABLE IF NOT EXISTS scan_log(id SERIAL PRIMARY KEY, family_id TEXT, code TEXT, counter_no INTEGER, at TIMESTAMPTZ DEFAULT now());
CREATE TABLE IF NOT EXISTS complaints(id SERIAL PRIMARY KEY, family_id TEXT, missing_names TEXT, last_counter INTEGER, notify_counter INTEGER, status TEXT DEFAULT 'open', source TEXT, raised_by TEXT, at TIMESTAMPTZ DEFAULT now());
CREATE INDEX IF NOT EXISTS i_qr_fam ON qr_codes(family_id);
CREATE INDEX IF NOT EXISTS i_comp ON complaints(notify_counter, status);
CREATE SEQUENCE IF NOT EXISTS family_seq;
