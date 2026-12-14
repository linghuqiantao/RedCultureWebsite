/**
 * 建库脚本：创建 data/site.db，建立 7 张表并写入初始数据（data/seed.json）。
 * 运行：node db/init_db.js
 */
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.join(__dirname, '..');
const DB_DIR = path.join(ROOT, 'data');
const DB_PATH = path.join(DB_DIR, 'site.db');
const SEED = JSON.parse(fs.readFileSync(path.join(DB_DIR, 'seed.json'), 'utf8'));

fs.mkdirSync(DB_DIR, { recursive: true });
if (fs.existsSync(DB_PATH)) fs.unlinkSync(DB_PATH);

const db = new DatabaseSync(DB_PATH);
db.exec(`
CREATE TABLE tb_section (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  code      TEXT    NOT NULL UNIQUE,
  title     TEXT    NOT NULL,
  subtitle  TEXT,
  sort      INTEGER NOT NULL DEFAULT 0,
  status    INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE tb_event (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES tb_section(id),
  period     TEXT    NOT NULL,
  title      TEXT    NOT NULL,
  summary    TEXT,
  image      TEXT,
  sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_hero (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES tb_section(id),
  name       TEXT    NOT NULL,
  life       TEXT,
  portrait   TEXT,
  summary    TEXT,
  sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_base (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES tb_section(id),
  name       TEXT    NOT NULL,
  city       TEXT,
  open_time  TEXT,
  price      TEXT,
  tags       TEXT,
  intro      TEXT,
  image      TEXT,
  sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_consult (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id   INTEGER NOT NULL REFERENCES tb_section(id),
  category     TEXT    NOT NULL,
  cat_label    TEXT,
  keywords     TEXT,
  icon         TEXT,
  question     TEXT    NOT NULL,
  answer_title TEXT,
  answer       TEXT    NOT NULL,
  contact      TEXT,
  sort         INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_study (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  section_id INTEGER NOT NULL REFERENCES tb_section(id),
  direction  TEXT    NOT NULL,
  share      INTEGER NOT NULL DEFAULT 0,
  description TEXT,
  items      TEXT,
  sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE tb_progress (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  study_id   INTEGER NOT NULL REFERENCES tb_study(id),
  user_key   TEXT    NOT NULL,
  percent    INTEGER NOT NULL DEFAULT 0 CHECK (percent BETWEEN 0 AND 100),
  updated_at TEXT    NOT NULL,
  UNIQUE (study_id, user_key)
);
`);

const sectionIds = {};
const insSection = db.prepare(
    'INSERT INTO tb_section (code, title, subtitle, sort, status) VALUES (?, ?, ?, ?, 1)');
for (const s of SEED.sections) {
    const r = insSection.run(s.code, s.title, s.subtitle || '', s.sort || 0);
    sectionIds[s.code] = Number(r.lastInsertRowid);
}

const insEvent = db.prepare(
    'INSERT INTO tb_event (section_id, period, title, summary, image, sort) VALUES (?, ?, ?, ?, ?, ?)');
for (const e of SEED.events) {
    insEvent.run(sectionIds.history, e.period, e.title, e.summary || '', e.image || '', e.sort || 0);
}

const insHero = db.prepare(
    'INSERT INTO tb_hero (section_id, name, life, portrait, summary, sort) VALUES (?, ?, ?, ?, ?, ?)');
for (const h of SEED.heroes) {
    insHero.run(sectionIds.heroes, h.name, h.life || '', h.portrait || '', h.summary || '', h.sort || 0);
}

const insBase = db.prepare(
    'INSERT INTO tb_base (section_id, name, city, open_time, price, tags, intro, image, sort) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)');
for (const b of SEED.bases) {
    insBase.run(sectionIds.education, b.name, b.city || '', b.open_time || '', b.price || '',
        b.tags || '', b.intro || '', b.image || '', b.sort || 0);
}

const insConsult = db.prepare(
    'INSERT INTO tb_consult (section_id, category, cat_label, keywords, icon, question, answer_title, answer, contact, sort) '
    + 'VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
for (const c of SEED.consults) {
    insConsult.run(sectionIds.consulting, c.category, c.cat_label || '', c.keywords || '', c.icon || '',
        c.question, c.answer_title || '', c.answer, c.contact || '', c.sort || 0);
}

const insStudy = db.prepare(
    'INSERT INTO tb_study (section_id, direction, share, description, items, sort) VALUES (?, ?, ?, ?, ?, ?)');
SEED.study.forEach((s, i) => {
    insStudy.run(sectionIds.learning, s.direction, s.share, s.description || '',
        JSON.stringify(s.items || []), (i + 1) * 10);
});

for (const [t, n] of [['tb_section', 'SELECT COUNT(*) c FROM tb_section'],
    ['tb_event', 'SELECT COUNT(*) c FROM tb_event'],
    ['tb_hero', 'SELECT COUNT(*) c FROM tb_hero'],
    ['tb_base', 'SELECT COUNT(*) c FROM tb_base'],
    ['tb_consult', 'SELECT COUNT(*) c FROM tb_consult'],
    ['tb_study', 'SELECT COUNT(*) c FROM tb_study'],
    ['tb_progress', 'SELECT COUNT(*) c FROM tb_progress']]) {
    console.log(t.padEnd(12), db.prepare(n).get().c, '行');
}
db.close();
console.log('已生成', DB_PATH, fs.statSync(DB_PATH).size, 'bytes');
