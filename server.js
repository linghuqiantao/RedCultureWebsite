/**
 * 红色文化传承网的轻量后端：Node 原生 http 模块 + SQLite（node:sqlite）。
 * - 静态文件服务：index.html / end.css / end.js / img/*
 * - 页面内容：从数据库读取，渲染进 index.html 的六个板块
 * - 学习进度：GET/POST /api/progress，按浏览器 cookie 区分用户
 *
 * 启动：node server.js [端口]
 */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PORT = Number(process.argv[2] || process.env.PORT || 8080);
const DB_PATH = path.join(ROOT, 'data', 'site.db');

if (!fs.existsSync(DB_PATH)) {
    console.error('缺少数据库，请先运行：node db/init_db.js');
    process.exit(1);
}

const db = new DatabaseSync(DB_PATH);
const q = (sql, ...args) => db.prepare(sql).all(...args);

const MIME = {
    '.html': 'text/html; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
    '.gif': 'image/gif', '.svg': 'image/svg+xml', '.webp': 'image/webp',
    '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

const PALETTE = ['#8B0000', '#B22222', '#C0392B', '#A93226', '#922B21', '#7B241C'];

// ---------------------------------------------------------------- 数据查询
const getSections = () => q('SELECT * FROM tb_section WHERE status = 1 ORDER BY sort, id');
const getEvents = () => q('SELECT * FROM tb_event ORDER BY sort, id');
const getHeroes = () => q('SELECT * FROM tb_hero ORDER BY sort, id');
const getBases = () => q('SELECT * FROM tb_base ORDER BY sort, id');
const getConsults = () => q('SELECT * FROM tb_consult ORDER BY sort, id');
const getStudy = () => q('SELECT * FROM tb_study ORDER BY sort, id');

function getProgress(userKey) {
    const rows = q('SELECT study_id, percent FROM tb_progress WHERE user_key = ?', userKey);
    const map = {};
    for (const r of rows) map[r.study_id] = r.percent;
    return map;
}

const esc = (s) => String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

// ---------------------------------------------------------------- 板块渲染
function renderHistory(section, rows) {
    const items = rows.map((e) => `
                        <div class="item">
                            <div class="frame">
                                <div class="box front">
                                    <span class="box-year">${esc(e.period)}</span>
                                    <span class="box-label">${esc(e.title)}</span>
                                </div>
                                <div class="box left"></div>
                                <div class="box right"></div>
                            </div>
                        </div>`).join('');
    return `
            <div class="module-container">
                <h2 class="module-title">${esc(section.title)}</h2>
                <div class="module-content">
                    <div class="shell">
                        <div class="shell_body">
                            <div class="button">
                                <button type="button" class="prev" aria-label="上一个历史事件">‹</button>
                                <button type="button" class="next" aria-label="下一个历史事件">›</button>
                            </div>
                            <div class="shell_slider">${items}
                            </div>
                        </div>
                    </div>
                    <div class="module-intro">
                        <p>江西是中国革命的重要策源地。下面四张卡片按时间顺序串起一段完整的历史：从 1922 年安源路矿工人大罢工，到 1934 年中央红军踏上长征，前后十余年，革命的火种在这片土地上点燃、蔓延。</p>
                        <p>点击左右箭头或底部圆点可以切换卡片，鼠标移入会暂停自动播放；切换时整屏的历史画面会随卡片一起变换，让时间顺序看得见。</p>
                    </div>
                </div>
            </div>`;
}

function renderHeroes(section, rows) {
    const nav = rows.map((h, i) => `
                            <div class="heroes-drawer-item${i === 0 ? ' active' : ''}">
                                <button type="button" class="heroes-nav-btn${i === 0 ? ' active' : ''}" data-slide="${i + 1}" aria-pressed="${i === 0}">
                                    ${esc(h.name)}
                                    <span class="heroes-nav-number" aria-hidden="true">${i + 1}</span>
                                </button>
                            </div>`).join('');
    const cards = rows.map((h, i) => `
                            <div id="heroes-card${i + 1}" class="heroes-card">
                                <div class="heroes-card-title">${esc(h.name)}</div>
                                <div class="heroes-card-description">
                                    ${esc(h.summary)}
                                </div>
                                <div class="heroes-card-image">
                                    <img src="${esc(h.portrait)}" alt="${esc(h.name)}肖像" loading="lazy" decoding="async">
                                </div>
                            </div>`).join('');
    return `
            <div class="module-container">
                <h2 class="module-title">${esc(section.title)}</h2>
                <div class="module-content">
                    <div class="heroes-drawer-container">
                        <div class="heroes-drawer-nav">
                            <div class="heroes-drawer-buttons">${nav}
                            </div>
                        </div>
                        <div class="heroes-drawer-content">
                            <div class="heroes-content-track">
                                <div class="heroes-track-indicator"></div>
                            </div>
                            <div class="heroes-cards-container">${cards}
                            </div>
                        </div>
                    </div>
                    <div class="module-intro">
                        <p>在江西的革命历程中，有一批人把生命留在了最好的年纪。下面四位都是江西籍抗日英烈：周复、朱赤、符竹庭、赖传湘，牺牲时年长的不过四十出头，年轻的刚满三十岁。</p>
                        <p>左侧目录可以直接点选，右侧会像抽屉一样把对应的人物资料推到眼前；也可以按 Tab 选中后回车切换，或等待自动轮播。</p>
                    </div>
                </div>
            </div>`;
}

function renderEducation(section, rows) {
    const items = rows.map((b, i) => {
        const tags = String(b.tags || '').split('、').filter(Boolean)
            .map((t) => `<span class="shoufengqin-feature-tag">${esc(t)}</span>`).join('\n                                        ');
        return `
                    <div class="shoufengqin-item">
                        <div class="shoufengqin-number">${i + 1}</div>
                        <div class="shoufengqin-image-container">
                            <img src="${esc(b.image)}" alt="${esc(b.name)}" loading="lazy" decoding="async">
                        </div>
                        <div class="shoufengqin-content">
                            <div class="shoufengqin-title-container">
                                <span class="shoufengqin-title">${esc(b.name)}</span>
                            </div>
                            <div class="shoufengqin-details">
                                <div class="shoufengqin-detail-item">
                                    <span class="shoufengqin-detail-label">开放时间：</span>
                                    <span class="shoufengqin-detail-value">${esc(b.open_time)}</span>
                                </div>
                                <div class="shoufengqin-detail-item">
                                    <span class="shoufengqin-detail-label">门票价格：</span>
                                    <span class="shoufengqin-detail-value">${esc(b.price)}</span>
                                </div>
                                <div class="shoufengqin-detail-item">
                                    <span class="shoufengqin-detail-label">特色：</span>
                                    <span class="shoufengqin-detail-value">
                                        ${tags}
                                    </span>
                                </div>
                                <div class="shoufengqin-detail-item">
                                    <span class="shoufengqin-detail-label">介绍：</span>
                                    <span class="shoufengqin-detail-value">${esc(b.intro)}</span>
                                </div>
                            </div>
                        </div>
                    </div>`;
    }).join('');
    return `
            <div class="module-container">
                <h2 class="module-title">${esc(section.title)}</h2>
                <div class="module-content">
                    <div class="shoufengqin-container">${items}
                    </div>
                    <div class="education-intro">
                        <p>红色教育基地是传承红色基因、弘扬革命精神的重要场所。通过参观学习，我们可以深入了解中国共产党领导中国人民进行革命斗争的光辉历程，感受革命先辈的崇高精神，激励我们不忘初心、牢记使命。</p>
                        <p>以上展示的五个红色教育基地分别代表了不同历史时期的重要革命事件和地点，是开展爱国主义教育和革命传统教育的生动教材。</p>
                    </div>
                </div>
            </div>`;
}

const CATEGORIES = [
    ['all', '📚', '全部咨询'], ['history', '🏛️', '历史事件咨询'], ['education', '🎓', '教育基地咨询'],
    ['tour', '🚌', '红色旅游咨询'], ['learning', '📖', '学习资料咨询'], ['other', '💬', '其他咨询'],
];

function renderConsulting(section, rows) {
    const buttons = CATEGORIES.map(([key, icon, label], i) => `
                            <button type="button" class="consult-category-btn${i === 0 ? ' active' : ''}" data-category="${key}"
                                aria-pressed="${i === 0}">
                                <span aria-hidden="true">${icon}</span>${label}
                            </button>`).join('');
    const cards = rows.map((c) => `
                        <div class="consult-card" data-category="${esc(c.category)}" data-keywords="${esc(c.keywords)}">
                            <div class="consult-card-inner">
                                <div class="consult-card-front">
                                    <div class="consult-card-icon">${esc(c.icon)}</div>
                                    <h3 class="consult-card-title">${esc(c.question)}</h3>
                                    <span class="consult-card-category">${esc(c.cat_label)}</span>
                                    <p class="consult-card-hint">点击查看<span>详细解答</span></p>
                                </div>
                                <div class="consult-card-back">
                                    <h3 class="consult-answer-title">${esc(c.answer_title)}</h3>
                                    <div class="consult-answer-content">
                                        ${c.answer || ''}
                                    </div>${c.contact ? `
                                    <div class="consult-contact-info">
                                        ${c.contact}
                                    </div>` : ''}
                                </div>
                            </div>
                        </div>`).join('');
    return `
            <div class="module-container">
                <h2 class="module-title">${esc(section.title)}</h2>
                <div class="module-content">
                    <div class="consult-container">
                        <div class="consult-search-area">
                            <div class="consult-categories">${buttons}
                            </div>
                        </div>
                        <div class="consult-cards-grid">${cards}
                        </div>
                    </div>
                </div>
            </div>`;
}

// ---------------------------------------------------------------- 页面组装
function buildSiteData(userKey) {
    const study = getStudy().map((s, i) => ({
        id: s.id,
        name: s.direction,
        color: PALETTE[i % PALETTE.length],
        percentage: s.share,
        description: s.description || '',
        learningItems: JSON.parse(s.items || '[]'),
    }));
    return { study, progress: getProgress(userKey) };
}

function renderIndex(userKey) {
    let html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
    const sections = {};
    for (const s of getSections()) sections[s.code] = s;

    const blocks = {
        history: renderHistory(sections.history, getEvents()),
        heroes: renderHeroes(sections.heroes, getHeroes()),
        education: renderEducation(sections.education, getBases()),
        consulting: renderConsulting(sections.consulting, getConsults()),
    };

    for (const [code, inner] of Object.entries(blocks)) {
        const re = new RegExp('<section id="' + code + '"[^>]*>[\\s\\S]*?</section>');
        const head = '<section id="' + code + '" class="neibian content-module">';
        html = html.replace(re, head + inner + '\n    </section>');
    }

    const payload = JSON.stringify(buildSiteData(userKey));
    html = html.replace('</head>',
        '    <script>window.__SITE_DATA__ = ' + payload + ';</script>\n</head>');
    return html;
}

// ---------------------------------------------------------------- HTTP
function readBody(req) {
    return new Promise((resolve, reject) => {
        let data = '';
        req.on('data', (c) => { data += c; if (data.length > 1e6) req.destroy(); });
        req.on('end', () => resolve(data));
        req.on('error', reject);
    });
}

function cookieUser(req, res) {
    const raw = req.headers.cookie || '';
    const m = raw.match(/site_user=([A-Za-z0-9_-]+)/);
    if (m) return m[1];
    const key = 'u' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    res.setHeader('Set-Cookie', `site_user=${key}; Path=/; Max-Age=31536000; SameSite=Lax`);
    return key;
}

function json(res, code, data) {
    const body = JSON.stringify(data);
    res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(body);
}

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
    const userKey = cookieUser(req, res);

    if (url.pathname === '/favicon.ico') {
        res.writeHead(204).end();
        return;
    }

    if (url.pathname === '/api/health') {
        const n = q('SELECT COUNT(*) AS c FROM tb_section')[0].c;
        return json(res, 200, { ok: true, sections: n, db: 'sqlite' });
    }

    if (url.pathname === '/api/sections') {
        return json(res, 200, {
            sections: getSections().map((s) => ({ ...s,
                events: s.code === 'history' ? getEvents() : undefined,
                heroes: s.code === 'heroes' ? getHeroes() : undefined,
                bases: s.code === 'education' ? getBases() : undefined,
                consults: s.code === 'consulting' ? getConsults() : undefined,
                study: s.code === 'learning' ? getStudy() : undefined,
            })),
        });
    }

    if (url.pathname === '/api/progress' && req.method === 'GET') {
        return json(res, 200, { user: userKey, progress: getProgress(userKey) });
    }

    if (url.pathname === '/api/progress' && req.method === 'POST') {
        try {
            const body = JSON.parse(await readBody(req) || '{}');
            const studyId = Number(body.studyId);
            const percent = Math.max(0, Math.min(100, Number(body.percent) || 0));
            if (!studyId) return json(res, 400, { ok: false, error: 'studyId 必填' });
            const exists = q('SELECT id FROM tb_study WHERE id = ?', studyId);
            if (!exists.length) return json(res, 404, { ok: false, error: '学习方向不存在' });
            const now = new Date().toISOString().replace('T', ' ').slice(0, 19);
            db.prepare(`INSERT INTO tb_progress (study_id, user_key, percent, updated_at)
                        VALUES (?, ?, ?, ?)
                        ON CONFLICT(study_id, user_key) DO UPDATE SET percent = excluded.percent,
                                                                     updated_at = excluded.updated_at`)
                .run(studyId, userKey, percent, now);
            return json(res, 200, { ok: true, studyId, percent, user: userKey, updatedAt: now });
        } catch (err) {
            return json(res, 400, { ok: false, error: String(err.message || err) });
        }
    }

    if (url.pathname === '/' || url.pathname === '/index.html') {
        res.writeHead(200, { 'Content-Type': MIME['.html'], 'Cache-Control': 'no-store' });
        return res.end(renderIndex(userKey));
    }

    const filePath = path.join(ROOT, decodeURIComponent(url.pathname));
    if (!path.resolve(filePath).startsWith(path.resolve(ROOT) + path.sep)) {
        res.writeHead(403).end('Forbidden');
        return;
    }
    fs.readFile(filePath, (err, data) => {
        if (err) {
            res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 Not Found');
            return;
        }
        res.writeHead(200, {
            'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
            'Cache-Control': 'no-cache',
        });
        res.end(data);
    });
});

server.listen(PORT, () => {
    console.log(`红色文化传承网已启动： http://localhost:${PORT}`);
    console.log(`数据库： ${DB_PATH}`);
});
