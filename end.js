/* ============================================================================
 * 江西红色文化传承网 · 交互脚本（原生 JavaScript，无第三方依赖）
 *
 * 结构说明：
 *   · 工具层：选择器、防抖、自动播放器、本地存储安全封装
 *   · 入口：init() 只在 DOM 就绪后执行一次（脚本以 defer 引入）
 *   · 模块层：轮播图 / 导航 / 历史封面流 / 英雄抽屉 / 咨询卡片 / 在线学习
 *
 * 约定：
 *   1. 每个模块先做空值保护，DOM 缺失时静默跳过，不抛错、不影响其他模块；
 *   2. 所有定时器通过 createAutoPlayer 统一管理，页面隐藏与「减少动画」偏好下自动暂停；
 *   3. 事件优先使用「委托」，避免为同一功能重复绑定监听器。
 * ========================================================================== */
(function () {
    'use strict';

    /* ======================== 工具层 ======================== */

    const $ = (selector, scope = document) => scope.querySelector(selector);
    const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));

    const reduceMotionQuery = window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    /** 用户是否在系统中开启了「减少动态效果」 */
    function prefersReducedMotion() {
        return Boolean(reduceMotionQuery && reduceMotionQuery.matches);
    }

    /** 防抖：滚动 / 尺寸变化等高频事件统一收口 */
    function debounce(fn, wait) {
        let timerId = 0;
        return function debounced(...args) {
            clearTimeout(timerId);
            timerId = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    function createEl(tag, className, text) {
        const el = document.createElement(tag);
        if (className) el.className = className;
        if (text !== undefined) el.textContent = text;
        return el;
    }

    /**
     * 自动播放器：统一处理「启动 / 暂停 / 重启 / 页面隐藏 / 减少动画」
     * 原实现里三处轮播各写一套 setInterval，存在定时器叠加与页面隐藏后空转的问题。
     */
    function createAutoPlayer(advance, delay) {
        let timerId = 0;

        function stop() {
            if (timerId) {
                clearInterval(timerId);
                timerId = 0;
            }
        }

        function start() {
            stop();
            if (prefersReducedMotion()) return;
            timerId = setInterval(() => {
                if (!document.hidden) advance();
            }, delay);
        }

        return {
            start,
            stop,
            restart() {
                stop();
                start();
            }
        };
    }

    /** localStorage 安全封装：隐私模式、容量写满、内容损坏时均不抛错 */
    const storage = {
        read(key, fallback) {
            try {
                const raw = window.localStorage.getItem(key);
                if (!raw) return fallback;
                const value = JSON.parse(raw);
                return value && typeof value === 'object' ? value : fallback;
            } catch (error) {
                return fallback;
            }
        },
        write(key, value) {
            try {
                window.localStorage.setItem(key, JSON.stringify(value));
            } catch (error) {
                /* 存储不可用时降级为内存态，不影响页面交互 */
            }
        }
    };

    /** 把真实导航高度写入 CSS 变量，供 scroll-padding-top 使用 */
    function syncHeaderHeight() {
        const header = $('header');
        if (!header) return;

        const apply = () => {
            document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
        };

        apply();

        if ('ResizeObserver' in window) {
            new ResizeObserver(apply).observe(header);
        } else {
            window.addEventListener('resize', debounce(apply, 150), { passive: true });
        }
    }

    /* ======================== 1. 首页轮播图 ======================== */

    function initCarousel() {
        const container = $('.carousel-container');
        const track = $('.carousel', container || document);
        const items = $$('.carousel-item', container || document);
        if (!container || !track || items.length === 0) return;

        const prevBtn = $('.carousel-btn.prev', container);
        const nextBtn = $('.carousel-btn.next', container);
        const indicators = $$('.indicator', container);
        const total = items.length;
        let index = 0;

        const autoplay = createAutoPlayer(() => go(index + 1), 5000);

        function go(target) {
            index = ((target % total) + total) % total;
            track.style.transform = `translateX(${-index * 100}%)`;

            items.forEach((item, i) => {
                item.setAttribute('aria-hidden', i === index ? 'false' : 'true');
            });

            indicators.forEach((dot, i) => {
                const active = i === index;
                dot.classList.toggle('huoyue', active);
                dot.setAttribute('aria-current', active ? 'true' : 'false');
            });
        }

        if (prevBtn) prevBtn.addEventListener('click', () => { go(index - 1); autoplay.restart(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { go(index + 1); autoplay.restart(); });

        indicators.forEach((dot, i) => {
            dot.addEventListener('click', () => { go(i); autoplay.restart(); });
        });

        // 悬停 / 键盘聚焦时暂停，移开或失焦后恢复
        container.addEventListener('mouseenter', () => autoplay.stop());
        container.addEventListener('mouseleave', () => autoplay.restart());
        container.addEventListener('focusin', () => autoplay.stop());
        container.addEventListener('focusout', () => autoplay.restart());

        // 键盘左右方向键切换
        container.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowLeft') { go(index - 1); autoplay.restart(); }
            if (event.key === 'ArrowRight') { go(index + 1); autoplay.restart(); }
        });

        go(0);
        autoplay.start();
    }

    /* ======================== 2. 导航与锚点 ======================== */

    function initNavigation() {
        const links = $$('nav a[href^="#"]');
        if (links.length === 0) return;

        const linkById = new Map();
        links.forEach((link) => {
            const id = link.getAttribute('href').slice(1);
            if (id) linkById.set(id, link);
        });

        const sections = $$('section[id]').filter((section) => linkById.has(section.id));
        if (sections.length === 0) return;

        function setActive(id) {
            links.forEach((link) => {
                const active = linkById.get(id) === link;
                link.classList.toggle('huoyue', active);
                link.setAttribute('aria-current', active ? 'true' : 'false');
            });
        }

        // 平滑滚动与「避开固定导航」由 CSS（scroll-behavior / scroll-padding-top）负责，
        // 这里只负责同步高亮状态，URL hash 得以正常保留，锚点可被收藏与直接访问。
        links.forEach((link) => {
            link.addEventListener('click', () => setActive(link.getAttribute('href').slice(1)));
        });

        setActive(sections[0].id);

        if ('IntersectionObserver' in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) setActive(entry.target.id);
                });
            }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

            sections.forEach((section) => observer.observe(section));
            return;
        }

        // 兜底：老的浏览器用防抖滚动计算（原实现同时绑定了原始与防抖两套 scroll 监听，重复执行）
        const onScroll = debounce(() => {
            const line = window.scrollY + window.innerHeight * 0.35;
            let current = sections[0];
            sections.forEach((section) => {
                if (section.offsetTop <= line) current = section;
            });
            setActive(current.id);
        }, 100);

        window.addEventListener('scroll', onScroll, { passive: true });
        onScroll();
    }

    /* ======================== 3. 历史事件 3D 封面流 ======================== */

    function initHistoryTimeline() {
        const shell = $('.shell');
        if (!shell) return;

        // 背景铺满整个板块（不只是卡片流那块），标题一起压在背景上
        const backgroundTarget = $('#history') || shell;

        const slider = $('.shell_slider', shell);
        const items = $$('.item', shell);
        if (!slider || items.length === 0) return;

        const prevBtn = $('.prev', shell);
        const nextBtn = $('.next', shell);

        const BACKGROUNDS = [
            { front: './img/安源煤矿工人大罢工.jpg', side: './img/zp2.jpg' },
            { front: './img/南昌起义.jpg', side: './img/zp2.jpg' },
            { front: './img/苏区建设.jpg', side: './img/zp2.jpg' },
            { front: './img/红军长征.jpg', side: './img/zp2.jpg' }
        ];

        const setBackground = (element, src) => {
            if (element && src) element.style.backgroundImage = `url("${src}")`;
        };

        // 背景图只写一次，避免每次切换都重新赋值（原实现写在 move() 里，每帧都在改样式）
        items.forEach((item, i) => {
            const set = BACKGROUNDS[i] || BACKGROUNDS[0];
            setBackground(item.querySelector('.front'), set.front);
            setBackground(item.querySelector('.left'), set.side);
            setBackground(item.querySelector('.right'), set.side);
        });

        // 指示器：由脚本生成，但样式写在 CSS 里（原实现用 cssText 内联，难以维护）
        const indicatorBar = createEl('div', 'history-indicators');
        const indicators = items.map((item, i) => {
            const dot = createEl('button', 'history-indicator');
            dot.type = 'button';
            dot.dataset.index = String(i);
            dot.setAttribute('aria-label', `查看第 ${i + 1} 个历史事件`);
            indicatorBar.append(dot);
            return dot;
        });
        shell.append(indicatorBar);

        const SIDE_MARGIN = 20;   // 与 CSS .item 的左右 margin 保持一致
        const MIN_WIDTH = 250;
        const MAX_WIDTH = 340;

        let index = Math.floor(items.length / 2);

        function measure() {
            const shellWidth = shell.clientWidth || 1200;
            const itemWidth = Math.min(Math.max(shellWidth * 0.24, MIN_WIDTH), MAX_WIDTH);
            const availableHeight = Math.max(shell.clientHeight - 170, 260);
            const itemHeight = Math.round(Math.min(window.innerHeight * 0.5, availableHeight));
            const cardWidth = itemWidth - SIDE_MARGIN * 2;

            slider.style.width = `${itemWidth * items.length}px`;
            items.forEach((item) => {
                item.style.width = `${cardWidth}px`;
                item.style.height = `${itemHeight}px`;
            });
            // 年份字号跟着卡片宽度走，窄屏也不会顶出卡片边框
            shell.style.setProperty('--card-w', `${cardWidth}px`);
        }

        function move(target) {
            index = ((target % items.length) + items.length) % items.length;

            const active = items[index];
            // 关键修正：以「当前卡片中心」对齐「容器中心」。
            // 原实现把 viewport 坐标与元素坐标混算，并在平移量里多加了 shell 的左侧偏移，
            // 宽屏下（容器居中、左右留白）卡片会明显偏右。
            const offset = shell.clientWidth / 2 - (active.offsetLeft + active.offsetWidth / 2);
            slider.style.transform = `translate3d(${offset}px, 0, 0)`;

            items.forEach((item, i) => {
                const frame = item.querySelector('.frame');
                if (!frame) return;
                const diff = i - index;
                item.classList.toggle('item--huoyue', diff === 0);
                const rotateY = diff === 0 ? 0 : (diff > 0 ? 40 : -40);
                frame.style.transform = `perspective(1200px) rotateY(${rotateY}deg)`;
            });

            const front = active.querySelector('.front');
            const backgroundImage = front && front.style.backgroundImage;
            if (backgroundImage) backgroundTarget.style.backgroundImage = backgroundImage;

            indicators.forEach((dot, i) => {
                const activeDot = i === index;
                dot.classList.toggle('is-active', activeDot);
                dot.setAttribute('aria-current', activeDot ? 'true' : 'false');
            });
        }

        const autoplay = createAutoPlayer(() => move(index + 1), 5000);

        if (prevBtn) prevBtn.addEventListener('click', () => { move(index - 1); autoplay.restart(); });
        if (nextBtn) nextBtn.addEventListener('click', () => { move(index + 1); autoplay.restart(); });

        // 指示器用事件委托，新增卡片时无需重新绑定
        indicatorBar.addEventListener('click', (event) => {
            const dot = event.target.closest('.history-indicator');
            if (!dot) return;
            move(Number(dot.dataset.index));
            autoplay.restart();
        });

        shell.addEventListener('mouseenter', () => autoplay.stop());
        shell.addEventListener('mouseleave', () => autoplay.restart());
        shell.addEventListener('focusin', () => autoplay.stop());
        shell.addEventListener('focusout', () => autoplay.restart());

        measure();
        move(index);
        autoplay.start();

        // 字体 / 图片加载完成后尺寸可能变化，重新测量一次
        window.addEventListener('load', () => { measure(); move(index); }, { once: true });
        window.addEventListener('resize', debounce(() => { measure(); move(index); }, 150), { passive: true });
    }

    /* ======================== 4. 英雄人物抽屉式切换 ======================== */

    function initHeroesDrawer() {
        const root = $('.heroes-drawer-container');
        if (!root) return;

        const cards = $$('.heroes-card', root);
        const navItems = $$('.heroes-drawer-item', root);
        const navButtons = $$('.heroes-nav-btn', root);
        const indicator = $('.heroes-track-indicator', root);
        const buttonsWrap = $('.heroes-drawer-buttons', root);
        if (cards.length === 0) return;

        const total = cards.length;
        let current = 0;

        const autoplay = createAutoPlayer(() => go(current + 1), 5000);

        function go(target) {
            current = ((target % total) + total) % total;

            // 所有卡片同步位移：卡片在文档流中纵向堆叠，整体上移 current 屏即可
            const offset = current * -100;
            cards.forEach((card) => {
                card.style.transform = `translateY(${offset}%)`;
            });

            if (indicator) indicator.style.transform = `translateY(${current * 100}%)`;

            navItems.forEach((item, i) => item.classList.toggle('active', i === current));
            navButtons.forEach((btn, i) => {
                const active = i === current;
                btn.classList.toggle('active', active);
                btn.setAttribute('aria-pressed', active ? 'true' : 'false');
            });
        }

        if (buttonsWrap) {
            buttonsWrap.addEventListener('click', (event) => {
                const btn = event.target.closest('.heroes-nav-btn');
                if (!btn || !buttonsWrap.contains(btn)) return;
                const target = Number(btn.dataset.slide);
                if (!Number.isFinite(target)) return;
                go(target - 1);
                autoplay.restart();
            });
        }

        root.addEventListener('mouseenter', () => autoplay.stop());
        root.addEventListener('mouseleave', () => autoplay.restart());
        root.addEventListener('focusin', () => autoplay.stop());
        root.addEventListener('focusout', () => autoplay.restart());

        go(0);
        autoplay.start();
    }

    /* ======================== 5. 红色教育基地手风琴 ======================== */

    /**
     * 手风琴原本完全依赖 :hover 展开，触屏设备没有 hover，键盘也无法触发。
     * 这里补「点击/轻触/回车/空格」切换：命中项加 .is-open，其余收起，
     * CSS 用 :is(:hover, .is-open) 同时兼容三种输入方式。
     */
    function initAccordion() {
        const container = $('.shoufengqin-container');
        if (!container) return;

        const items = $$('.shoufengqin-item', container);
        if (items.length === 0) return;

        // div 默认不可聚焦，补上键盘可达性
        items.forEach((item) => {
            item.tabIndex = 0;
            item.setAttribute('role', 'button');
            item.setAttribute('aria-expanded', 'false');
        });

        function toggle(item) {
            const willOpen = !item.classList.contains('is-open');
            items.forEach((other) => {
                const open = willOpen && other === item;
                other.classList.toggle('is-open', open);
                other.setAttribute('aria-expanded', open ? 'true' : 'false');
            });
        }

        container.addEventListener('click', (event) => {
            const item = event.target.closest('.shoufengqin-item');
            if (!item || !container.contains(item)) return;
            toggle(item);
        });

        container.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const item = event.target.closest('.shoufengqin-item');
            if (!item || event.target !== item) return;
            event.preventDefault();
            toggle(item);
        });
    }

    /* ======================== 6. 红色文化咨询（卡片翻转 + 分类筛选） ======================== */

    function initConsultModule() {
        const grid = $('.consult-cards-grid');
        if (!grid) return;

        const cards = $$('.consult-card', grid);
        const categoryButtons = $$('.consult-category-btn');

        // 让卡片可聚焦、可用键盘操作（div 默认不可聚焦，纯鼠标交互对键盘用户不可达）
        cards.forEach((card) => {
            card.tabIndex = 0;
            card.setAttribute('role', 'button');
            card.setAttribute('aria-expanded', 'false');
        });

        function toggle(card) {
            const flipped = card.classList.toggle('flipped');
            card.setAttribute('aria-expanded', flipped ? 'true' : 'false');
        }

        grid.addEventListener('click', (event) => {
            const card = event.target.closest('.consult-card');
            if (!card || !grid.contains(card)) return;
            // 正在选中文字时不翻转，方便复制背面的解答内容
            if (window.getSelection && String(window.getSelection()).length > 0) return;
            // 原实现让背面点击 stopPropagation，导致卡片翻开后无法再翻回；这里改为可双向切换
            toggle(card);
        });

        grid.addEventListener('keydown', (event) => {
            if (event.key !== 'Enter' && event.key !== ' ') return;
            const card = event.target.closest('.consult-card');
            if (!card || event.target !== card) return;
            event.preventDefault();
            toggle(card);
        });

        function filter(category) {
            cards.forEach((card) => {
                const match = category === 'all' || card.dataset.category === category;
                card.hidden = !match;
                if (!match) card.classList.remove('flipped');
                if (!match) card.setAttribute('aria-expanded', 'false');
            });
        }

        categoryButtons.forEach((button) => {
            button.addEventListener('click', () => {
                categoryButtons.forEach((btn) => {
                    const active = btn === button;
                    btn.classList.toggle('active', active);
                    btn.setAttribute('aria-pressed', active ? 'true' : 'false');
                });
                filter(button.dataset.category || 'all');
            });
        });
    }

    /* ======================== 7. 在线学习（SVG 扇形图） ======================== */

    const STORE_KEY = 'studyProgress';

    /* 页面数据由后端（Node + SQLite）注入；以文件方式直接打开时为空，退回内置内容 */
    const SITE_DATA = window.__SITE_DATA__ || null;
    /*
     * 是否连上了本项目自己的服务。
     * 不能只看协议：GitHub Pages 这类静态托管同样是 https，但没有 /api/progress，
     * 直接判断会导致每次记录进度都打一个 404。有注入数据才算真正在线。
     */
    const ONLINE = Boolean(SITE_DATA) && (location.protocol === 'http:' || location.protocol === 'https:');

    const STATIC_STUDY_DATA = [
        {
            id: 1,
            name: '党史学习',
            color: '#8B0000',
            percentage: 25,
            description: '系统学习中国共产党的发展历程、重要会议和理论成果',
            learningItems: [
                {
                    title: '中共一大到二十大',
                    icon: '📚',
                    description: '全面了解中国共产党历次全国代表大会的重要决策和历史意义',
                    duration: '2小时',
                    type: '视频课程'
                },
                {
                    title: '马克思主义中国化',
                    icon: '🎓',
                    description: '学习毛泽东思想、邓小平理论等重要思想理论体系',
                    duration: '1.5小时',
                    type: '图文教程'
                },
                {
                    title: '党章党规学习',
                    icon: '📖',
                    description: '深入理解中国共产党章程和党内法规制度',
                    duration: '1小时',
                    type: '互动测试'
                }
            ]
        },
        {
            id: 2,
            name: '革命精神',
            color: '#B22222',
            percentage: 20,
            description: '学习井冈山精神、长征精神、延安精神等革命精神内涵',
            learningItems: [
                {
                    title: '井冈山精神解读',
                    icon: '⛰️',
                    description: '了解井冈山革命根据地的创立和井冈山精神的核心要义',
                    duration: '1.5小时',
                    type: '纪录片'
                },
                {
                    title: '长征精神传承',
                    icon: '🚶',
                    description: '跟随长征路线图，学习长征中的英雄事迹和精神内涵',
                    duration: '2小时',
                    type: '互动地图'
                },
                {
                    title: '延安精神学习',
                    icon: '🏛️',
                    description: '延安时期党的建设和革命精神形成过程',
                    duration: '1小时',
                    type: '音频课程'
                }
            ]
        },
        {
            id: 3,
            name: '英雄事迹',
            color: '#DC143C',
            percentage: 18,
            description: '学习革命英雄的光辉事迹和崇高品质',
            learningItems: [
                {
                    title: '江西籍革命英雄',
                    icon: '⭐',
                    description: '方志敏、刘英等江西籍革命先烈的英雄事迹',
                    duration: '1小时',
                    type: '故事集'
                },
                {
                    title: '抗日英雄谱',
                    icon: '🎖️',
                    description: '抗日战争时期涌现的英雄人物和事迹',
                    duration: '1.5小时',
                    type: '图文展'
                },
                {
                    title: '英雄人物访谈录',
                    icon: '🎤',
                    description: '老红军、老战士的口述历史访谈',
                    duration: '45分钟',
                    type: '视频访谈'
                }
            ]
        },
        {
            id: 4,
            name: '红色经典',
            color: '#FF4500',
            percentage: 17,
            description: '阅读红色经典文学作品，观看革命题材影视作品',
            learningItems: [
                {
                    title: '红色经典阅读',
                    icon: '📕',
                    description: '《红岩》、《青春之歌》等经典文学作品导读',
                    duration: '2小时',
                    type: '电子书'
                },
                {
                    title: '革命电影赏析',
                    icon: '🎬',
                    description: '《建党伟业》、《长征》等经典革命电影深度解读',
                    duration: '1.5小时',
                    type: '影视赏析'
                },
                {
                    title: '红色歌曲教唱',
                    icon: '🎵',
                    description: '学习《没有共产党就没有新中国》等经典红歌',
                    duration: '45分钟',
                    type: '音乐课'
                }
            ]
        },
        {
            id: 5,
            name: '实践教育',
            color: '#FF6347',
            percentage: 15,
            description: '虚拟参观红色教育基地，参与在线实践活动',
            learningItems: [
                {
                    title: '虚拟红色旅游',
                    icon: '🏞️',
                    description: '3D虚拟参观井冈山、延安等革命圣地',
                    duration: '1小时',
                    type: 'VR体验'
                },
                {
                    title: '在线知识竞赛',
                    icon: '🏆',
                    description: '参与红色文化知识在线答题竞赛',
                    duration: '30分钟',
                    type: '互动竞赛'
                },
                {
                    title: '学习心得分享',
                    icon: '💬',
                    description: '在线提交学习心得，与其他学员交流讨论',
                    duration: '自由时间',
                    type: '论坛互动'
                }
            ]
        },
        {
            id: 6,
            name: '政策理论',
            color: '#FF7F50',
            percentage: 5,
            description: '学习党的最新政策理论和重要会议精神',
            learningItems: [
                {
                    title: '最新政策解读',
                    icon: '📰',
                    description: '党和国家最新政策文件的深度解读',
                    duration: '1小时',
                    type: '专家讲座'
                },
                {
                    title: '重要会议精神',
                    icon: '🏛️',
                    description: '学习近期重要会议精神和工作部署',
                    duration: '45分钟',
                    type: '图文解析'
                },
                {
                    title: '理论文章选读',
                    icon: '📝',
                    description: '精选重要理论文章和评论员文章',
                    duration: '30分钟',
                    type: '阅读材料'
                }
            ]
        }
    ];

    /* 在线时用数据库里的学习方向，离线时用内置数据 */
    const STUDY_DATA = (SITE_DATA && Array.isArray(SITE_DATA.study) && SITE_DATA.study.length)
        ? SITE_DATA.study
        : STATIC_STUDY_DATA;

    /* 学习进度：在线时写数据库，离线时存浏览器本地 */
    const PROGRESS = Object.assign({}, (SITE_DATA && SITE_DATA.progress) || storage.read(STORE_KEY, {}));

    function readProgress() {
        return PROGRESS;
    }

    function persistProgress(studyId, percent) {
        PROGRESS[studyId] = percent;
        storage.write(STORE_KEY, PROGRESS);
        if (!ONLINE) return;
        fetch('/api/progress', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ studyId: Number(studyId), percent: Number(percent) })
        }).catch(() => { /* 接口异常时保留本地记录 */ });
    }

    function initStudyModule() {
        const chart = $('.study-pie-chart');
        const slicesLayer = $('.study-pie-slices');
        const legendLayer = $('.study-legend');
        if (!chart || !slicesLayer) return;

        renderPie(slicesLayer);
        if (legendLayer) renderLegend(legendLayer);
        bindStudyEvents();
        initProgress();
    }

    /** 按累计百分比绘制扇形（百分比 × 3.6 = 角度，起点减 90° 使 0% 在 12 点方向） */
    function renderPie(layer) {
        const NS = 'http://www.w3.org/2000/svg';
        const radius = 250;
        const centerX = 300;
        const centerY = 300;
        let cumulative = 0;

        layer.textContent = '';

        STUDY_DATA.forEach((item) => {
            const startAngle = cumulative * 3.6;
            const endAngle = startAngle + item.percentage * 3.6;
            const startRad = (startAngle - 90) * Math.PI / 180;
            const endRad = (endAngle - 90) * Math.PI / 180;

            const x1 = centerX + radius * Math.cos(startRad);
            const y1 = centerY + radius * Math.sin(startRad);
            const x2 = centerX + radius * Math.cos(endRad);
            const y2 = centerY + radius * Math.sin(endRad);
            const largeArcFlag = item.percentage > 50 ? 1 : 0;

            const path = document.createElementNS(NS, 'path');
            path.setAttribute('class', 'study-pie-slice');
            path.setAttribute('data-id', String(item.id));
            path.setAttribute('fill', item.color);
            path.setAttribute('tabindex', '0');
            path.setAttribute('role', 'button');
            path.setAttribute('aria-label', `${item.name}，占 ${item.percentage}%，点击查看学习内容`);
            path.setAttribute('d', `M ${centerX} ${centerY} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2} Z`);
            layer.append(path);

            // 百分比文字：pointer-events 交给 CSS 的 pointer-events: none 更稳妥，这里沿用属性写法
            const middleAngle = (startAngle + endAngle) / 2;
            const middleRad = (middleAngle - 90) * Math.PI / 180;
            const textRadius = radius * 0.7;

            const label = document.createElementNS(NS, 'text');
            label.setAttribute('x', String(centerX + textRadius * Math.cos(middleRad)));
            label.setAttribute('y', String(centerY + textRadius * Math.sin(middleRad)));
            label.setAttribute('text-anchor', 'middle');
            label.setAttribute('dy', '5');
            label.setAttribute('fill', 'white');
            label.setAttribute('font-size', '14');
            label.setAttribute('font-weight', 'bold');
            label.setAttribute('pointer-events', 'none');
            label.textContent = `${item.percentage}%`;
            layer.append(label);

            cumulative += item.percentage;
        });
    }

    function renderLegend(layer) {
        const NS = 'http://www.w3.org/2000/svg';
        layer.textContent = '';

        STUDY_DATA.forEach((item, i) => {
            const group = document.createElementNS(NS, 'g');
            group.setAttribute('class', 'study-legend-item');
            group.setAttribute('data-id', String(item.id));
            group.setAttribute('transform', `translate(0, ${i * 30})`);

            const rect = document.createElementNS(NS, 'rect');
            rect.setAttribute('class', 'study-legend-rect');
            rect.setAttribute('width', '15');
            rect.setAttribute('height', '15');
            rect.setAttribute('fill', item.color);

            const text = document.createElementNS(NS, 'text');
            text.setAttribute('class', 'study-legend-text');
            text.setAttribute('x', '25');
            text.setAttribute('y', '12');
            text.textContent = item.name;

            group.setAttribute('tabindex', '0');
            group.setAttribute('role', 'button');
            group.setAttribute('aria-label', `${item.name}，占 ${item.percentage}%`);

            group.append(rect, text);
            layer.append(group);
        });
    }

    function bindStudyEvents() {
        const slicesLayer = $('.study-pie-slices');
        const legendLayer = $('.study-legend');
        const centerCircle = $('.study-center-circle');
        const closeBtn = $('.study-close-btn');
        const dynamicLayer = $('.study-dynamic-content');

        const handleActivate = (event) => {
            const target = event.target.closest('.study-pie-slice, .study-legend-item');
            if (!target) return;
            const id = Number(target.getAttribute('data-id'));
            if (Number.isFinite(id)) showCategory(id);
        };

        if (slicesLayer) {
            slicesLayer.addEventListener('click', handleActivate);
            slicesLayer.addEventListener('keydown', (event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                    const slice = event.target.closest('.study-pie-slice');
                    if (!slice) return;
                    event.preventDefault();
                    showCategory(Number(slice.getAttribute('data-id')));
                }
            });

            // 悬停高亮（用委托，避免为每个 path 单独绑定 mouseenter/leave）
            slicesLayer.addEventListener('mouseover', (event) => {
                const slice = event.target.closest('.study-pie-slice');
                if (slice) setSliceHighlight(slice, true);
            });
            slicesLayer.addEventListener('mouseout', (event) => {
                const slice = event.target.closest('.study-pie-slice');
                if (slice) setSliceHighlight(slice, false);
            });
        }

        if (legendLayer) {
            legendLayer.addEventListener('click', handleActivate);
            legendLayer.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                const item = event.target.closest('.study-legend-item');
                if (!item) return;
                event.preventDefault();
                showCategory(Number(item.getAttribute('data-id')));
            });
        }

        if (centerCircle) centerCircle.addEventListener('click', showDefaultContent);
        if (closeBtn) closeBtn.addEventListener('click', showDefaultContent);

        // 「开始学习」按钮在动态渲染内容里，用委托一次性绑定
        if (dynamicLayer) {
            dynamicLayer.addEventListener('click', (event) => {
                const btn = event.target.closest('.study-item-btn');
                if (!btn) return;
                startLearning(Number(btn.dataset.category), btn.dataset.title);
            });
        }
    }

    function setSliceHighlight(slice, highlighted) {
        if (highlighted) {
            slice.style.filter = 'brightness(1.2) drop-shadow(0 5px 15px rgba(0,0,0,0.2))';
            slice.style.transform = 'scale(1.05)';
        } else {
            slice.style.filter = '';
            slice.style.transform = '';
        }
    }

    function showCategory(categoryId) {
        const category = STUDY_DATA.find((item) => item.id === categoryId);
        const defaultLayer = $('.study-default-content');
        const dynamicLayer = $('.study-dynamic-content');
        if (!category || !defaultLayer || !dynamicLayer) return;

        defaultLayer.style.display = 'none';

        const title = createEl('h3', 'study-category-title', category.name);
        const description = createEl('p', 'study-category-description', category.description);
        const list = createEl('div', 'study-learning-items');

        category.learningItems.forEach((item) => {
            const card = createEl('div', 'study-learning-item');
            const head = createEl('div', 'study-item-title');
            const icon = createEl('span', 'study-item-icon', item.icon);
            icon.setAttribute('aria-hidden', 'true');

            const heading = createEl('h4', null, item.title);
            head.append(icon, heading);

            const meta = createEl('div', 'study-item-meta');
            meta.append(createEl('span', null, item.duration), createEl('span', null, item.type));

            const btn = createEl('button', 'study-item-btn', '开始学习');
            btn.type = 'button';
            btn.dataset.category = String(category.id);
            btn.dataset.title = item.title;
            meta.append(btn);

            card.append(head, createEl('p', 'study-item-description', item.description), meta);
            list.append(card);
        });

        const progress = createEl('div', 'study-progress');
        const progressLabel = createEl('div', 'study-progress-label');
        progressLabel.append(createEl('span', null, '学习进度'));

        const percent = createEl('span', null, '0%');
        percent.id = 'study-progress-percent';
        progressLabel.append(percent);

        const bar = createEl('div', 'study-progress-bar');
        const fill = createEl('div', 'study-progress-fill');
        fill.id = 'study-progress-fill';
        bar.append(fill);
        progress.append(progressLabel, bar);

        dynamicLayer.textContent = '';
        dynamicLayer.append(title, description, list, progress);
        dynamicLayer.classList.add('active');

        highlightCategory(category.id);
        updateProgress(category.id);
    }

    function showDefaultContent() {
        const defaultLayer = $('.study-default-content');
        const dynamicLayer = $('.study-dynamic-content');
        if (defaultLayer) defaultLayer.style.display = 'block';
        if (dynamicLayer) dynamicLayer.classList.remove('active');
        $$('.study-pie-slice').forEach((slice) => setSliceHighlight(slice, false));
    }

    function highlightCategory(categoryId) {
        $$('.study-pie-slice').forEach((slice) => {
            const isTarget = Number(slice.getAttribute('data-id')) === categoryId;
            slice.style.filter = isTarget
                ? 'brightness(1.2) drop-shadow(0 8px 20px rgba(0,0,0,0.3))'
                : '';
            slice.style.transform = isTarget ? 'scale(1.08)' : '';
        });
    }

    function initProgress() {
        const progress = readProgress();
        let changed = false;

        STUDY_DATA.forEach((item) => {
            if (typeof progress[item.id] !== 'number') {
                progress[item.id] = 0;
                changed = true;
            }
        });

        if (changed) storage.write(STORE_KEY, progress);
    }

    function updateProgress(categoryId) {
        const progress = readProgress();
        const value = Number(progress[categoryId]) || 0;

        const fill = document.getElementById('study-progress-fill');
        const percent = document.getElementById('study-progress-percent');

        // 这里同步更新即可：内容在调用前已经写入 DOM，无需原实现的 setTimeout(100)
        if (fill) fill.style.width = `${value}%`;
        if (percent) percent.textContent = `${value}%`;
    }

    function startLearning(categoryId, itemTitle) {
        const category = STUDY_DATA.find((item) => item.id === categoryId);
        if (!category) return;

        const progress = readProgress();
        const current = Number(progress[categoryId]) || 0;

        if (current >= 100) {
            showToast('🎉 恭喜完成！', '您已完成本模块的所有学习内容', 'done');
            return;
        }

        progress[categoryId] = Math.min(current + 5, 100);
        persistProgress(categoryId, progress[categoryId]);
        updateProgress(categoryId);
        showToast('✓ 学习记录已保存', `您正在学习：${itemTitle || category.name}`, '');
    }

    /** 提示条：样式在 end.css 的 .study-toast 中，避免运行时注入 <style> */
    function showToast(title, message, variant) {
        const toast = createEl('div', variant === 'done' ? 'study-toast study-toast--done' : 'study-toast');

        const strong = createEl('strong', null, title);
        const small = createEl('small', null, message);
        toast.append(strong, small);
        document.body.append(toast);

        const remove = () => toast.remove();

        setTimeout(() => {
            toast.classList.add('is-leaving');
            toast.addEventListener('animationend', remove, { once: true });
            setTimeout(remove, 400); // 动画被「减少动效」禁用时的兜底
        }, 3000);
    }

    /* ======================== 8. 整页翻页（一次滑动翻一屏） ======================== */

    /**
     * 每个板块占满一屏（不足一屏由 CSS min-height 补齐），
     * 这里把「板块顶部」换算成停靠点：一次滚轮 / 一次滑动 / 方向键
     * 只前进或后退一个停靠点，形成整页翻页效果。
     *
     * 处理细节：
     *   · 板块内容高于一屏时，按整屏步长补停靠点，长内容也能一屏一屏翻完；
     *   · 卡片背面、学习面板正文这类内部可滚动区域，滚轮优先交给它们自己；
     *   · 留 820ms 锁，避免一次手势触发两次翻页；页面隐藏 / 减少动效时降级；
     *   · 不在触控板惯性滚动中抢事件：累计位移超过阈值才翻页。
     */
    function initPageSnap() {
        const sections = $$('section[id], footer');
        if (sections.length < 2) return;

        const header = $('header');

        let stops = [];
        let lockedUntil = 0;
        let wheelAccum = 0;
        let wheelIdleTimer = 0;

        const reduceMotion = () => prefersReducedMotion();
        const headerHeight = () => (header ? header.offsetHeight : 0);
        const bandHeight = () => Math.max(260, window.innerHeight - headerHeight());
        const maxScroll = () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight);

        /** 事件目标内部是否还有可滚动空间（卡片背面、学习面板正文等） */
        function canScrollInside(target, delta) {
            let node = target instanceof Element ? target : null;
            while (node && node !== document.body) {
                const style = getComputedStyle(node);
                const scrollable = /(auto|scroll)/.test(style.overflowY) && node.scrollHeight > node.clientHeight + 2;
                if (scrollable) {
                    if (delta > 0 && node.scrollTop + node.clientHeight < node.scrollHeight - 2) return true;
                    if (delta < 0 && node.scrollTop > 2) return true;
                }
                node = node.parentElement;
            }
            return false;
        }

        function buildStops() {
            const band = bandHeight();
            const headerH = headerHeight();
            const limit = maxScroll();
            const clampValue = (value) => Math.max(0, Math.min(Math.round(value), limit));
            const raw = [];

            sections.forEach((section) => {
                const rect = section.getBoundingClientRect();
                const top = rect.top + window.scrollY - headerH;
                const height = rect.height;
                raw.push(clampValue(top));

                if (height > band * 1.12) {
                    for (let y = top + band; y <= top + height - band; y += band) {
                        raw.push(clampValue(y));
                    }
                    raw.push(clampValue(top + height - band));
                }
            });

            raw.push(limit);

            const merged = [];
            [...new Set(raw)].sort((a, b) => a - b).forEach((y) => {
                if (!merged.length || y - merged[merged.length - 1] > 8) merged.push(y);
            });
            if (merged.length && limit - merged[merged.length - 1] > 8) merged.push(limit);
            stops = merged;
        }

        /** 沿方向找下一个停靠点（允许用户先拖滚动条，再继续翻页） */
        function nextStopIndex(direction) {
            const y = window.scrollY;
            if (direction > 0) {
                for (let i = 0; i < stops.length; i += 1) {
                    if (stops[i] > y + 6) return i;
                }
                return Math.max(0, stops.length - 1);
            }
            for (let i = stops.length - 1; i >= 0; i -= 1) {
                if (stops[i] < y - 6) return i;
            }
            return 0;
        }

        function goTo(index) {
            const target = stops[index];
            if (typeof target !== 'number') return;
            if (Math.abs(target - window.scrollY) < 2) return;
            lockedUntil = performance.now() + 820;
            window.scrollTo({
                top: target,
                behavior: reduceMotion() ? 'instant' : 'smooth'
            });
        }

        function step(direction) {
            if (performance.now() < lockedUntil) return;
            goTo(nextStopIndex(direction));
        }

        /* ---------- 滚轮：一次手势翻一屏 ---------- */
        function onWheel(event) {
            if (event.ctrlKey || event.metaKey || event.shiftKey) return;
            const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
            if (!delta) return;
            if (canScrollInside(event.target, delta)) return;

            // 接管滚动：不让浏览器在翻页动画期间再叠加原生滚动
            event.preventDefault();

            if (performance.now() < lockedUntil) {
                wheelAccum = 0;
                return;
            }

            wheelAccum += delta;
            clearTimeout(wheelIdleTimer);
            wheelIdleTimer = setTimeout(() => { wheelAccum = 0; }, 240);

            if (Math.abs(wheelAccum) < 24) return;
            const direction = wheelAccum > 0 ? 1 : -1;
            wheelAccum = 0;
            goTo(nextStopIndex(direction));
        }

        /* ---------- 键盘 ---------- */
        function onKeyDown(event) {
            if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

            const target = event.target;
            const tag = target && target.tagName ? target.tagName.toLowerCase() : '';
            if (tag === 'input' || tag === 'textarea' || tag === 'select' || (target && target.isContentEditable)) return;

            switch (event.key) {
                case 'ArrowDown':
                case 'PageDown':
                    if (canScrollInside(target, 60)) return;
                    event.preventDefault();
                    step(1);
                    break;
                case 'ArrowUp':
                case 'PageUp':
                    if (canScrollInside(target, -60)) return;
                    event.preventDefault();
                    step(-1);
                    break;
                case 'Home':
                    event.preventDefault();
                    goTo(0);
                    break;
                case 'End':
                    event.preventDefault();
                    goTo(stops.length - 1);
                    break;
                case ' ':
                case 'Spacebar':
                    // 焦点在按钮 / 卡片上时，空格仍交给它们自己处理
                    if (document.activeElement !== document.body) return;
                    if (canScrollInside(target, 60)) return;
                    event.preventDefault();
                    step(event.shiftKey ? -1 : 1);
                    break;
                default:
                    break;
            }
        }

        /* ---------- 触屏：一次滑动翻一屏 ---------- */
        let touchStartX = 0;
        let touchStartY = 0;
        let touchDeltaY = 0;

        function onTouchStart(event) {
            if (event.touches.length !== 1) return;
            touchStartX = event.touches[0].clientX;
            touchStartY = event.touches[0].clientY;
            touchDeltaY = 0;
        }

        function onTouchMove(event) {
            if (event.touches.length !== 1) return;
            touchDeltaY = touchStartY - event.touches[0].clientY;
        }

        function onTouchEnd(event) {
            if (performance.now() < lockedUntil) return;
            const touch = event.changedTouches && event.changedTouches[0];
            if (!touch) return;
            if (Math.abs(touchDeltaY) < 46) return;
            if (Math.abs(touch.clientX - touchStartX) > Math.abs(touchDeltaY)) return;
            if (canScrollInside(event.target, touchDeltaY)) return;
            goTo(nextStopIndex(touchDeltaY > 0 ? 1 : -1));
        }

        /* ---------- 启动 ---------- */
        buildStops();

        window.addEventListener('wheel', onWheel, { passive: false });
        window.addEventListener('keydown', onKeyDown);
        window.addEventListener('touchstart', onTouchStart, { passive: true });
        window.addEventListener('touchmove', onTouchMove, { passive: true });
        window.addEventListener('touchend', onTouchEnd, { passive: true });
        window.addEventListener('resize', debounce(buildStops, 180), { passive: true });
        window.addEventListener('orientationchange', buildStops);
        window.addEventListener('load', buildStops, { once: true });
    }

    /* ======================== 启动 ======================== */

    function init() {
        syncHeaderHeight();
        initCarousel();
        initNavigation();
        initHistoryTimeline();
        initHeroesDrawer();
        initAccordion();
        initConsultModule();
        initStudyModule();
        initPageSnap();
    }

    // 脚本以 defer 引入，执行时 DOM 已就绪；这里保留兜底判断，便于其他方式引入
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init, { once: true });
    } else {
        init();
    }
})();
