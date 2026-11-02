document.addEventListener('DOMContentLoaded', function () {
    console.log('DOM已加载完成，开始初始化页面功能');

    // 初始化轮播图功能
    initCarousel();

    // 初始化导航和滚动功能
    initNavigation();

    // 检查浏览器兼容性
    checkSmoothScrollSupport();
});

// ============================================
// 轮播图功能模块
// ============================================
function initCarousel() {
    // 获取轮播图相关DOM元素
    const carousel = document.querySelector('.carousel');
    const carouselItems = document.querySelectorAll('.carousel-item');
    const prevBtn = document.querySelector('.carousel-btn.prev');
    const nextBtn = document.querySelector('.carousel-btn.next');
    const indicators = document.querySelectorAll('.indicator');

    if (!carousel || carouselItems.length === 0) {
        console.warn('未找到轮播图元素，跳过轮播图初始化');
        return;
    }

    let currentIndex = 0;
    const totalItems = carouselItems.length;
    let autoSlideInterval;

    console.log(`轮播图初始化完成，共发现 ${totalItems} 个轮播项`);

    function updateCarousel() {
        const translateXValue = -currentIndex * 100;
        carousel.style.transform = `translateX(${translateXValue}%)`;

        console.log(`切换到轮播项 ${currentIndex + 1}/${totalItems}`);

        indicators.forEach((indicator, index) => {
            if (index === currentIndex) {
                indicator.classList.add('huoyue');
            } else {
                indicator.classList.remove('huoyue');
            }
        });
    }

    function nextSlide() {
        currentIndex = (currentIndex + 1) % totalItems;
        updateCarousel();
    }

    function prevSlide() {
        currentIndex = (currentIndex - 1 + totalItems) % totalItems;
        updateCarousel();
    }

    function startAutoSlide() {
        autoSlideInterval = setInterval(nextSlide, 5000);
        console.log('自动轮播已启动，间隔5秒');
    }

    function stopAutoSlide() {
        if (autoSlideInterval) {
            clearInterval(autoSlideInterval);
            console.log('自动轮播已暂停');
        }
    }

    const carouselContainer = document.querySelector('.carousel-container');
    if (carouselContainer) {
        carouselContainer.addEventListener('mouseenter', stopAutoSlide);
        carouselContainer.addEventListener('mouseleave', function () {
            stopAutoSlide();
            startAutoSlide();
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', function () {
            nextSlide();
            stopAutoSlide();
            startAutoSlide();
        });
    }

    if (prevBtn) {
        prevBtn.addEventListener('click', function () {
            prevSlide();
            stopAutoSlide();
            startAutoSlide();
        });
    }

    indicators.forEach((indicator, index) => {
        indicator.addEventListener('click', function () {
            currentIndex = index;
            updateCarousel();
            stopAutoSlide();
            startAutoSlide();
        });
    });

    updateCarousel();
    startAutoSlide();

    console.log('轮播图功能初始化完成');
}

// ============================================
// 导航和滚动功能模块
// ============================================
function initNavigation() {
    const navLinks = document.querySelectorAll('nav a');

    console.log(`找到 ${navLinks.length} 个导航链接`);

    function smoothScrollToAnchor(event) {
        event.preventDefault();

        const targetId = this.getAttribute('href');

        if (targetId === '#' || !targetId.startsWith('#')) {
            console.warn('无效的锚点链接：', targetId);
            return;
        }

        const targetElement = document.querySelector(targetId);

        if (targetElement) {
            console.log(`正在滚动到：${targetId}`);

            updateNavhuoyueState(targetId);
            scrollToElement(targetElement);
        } else {
            console.error(`未找到目标元素：${targetId}`);
        }
    }

    function updateNavhuoyueState(targetId) {
        const allNavLinks = document.querySelectorAll('nav a');

        allNavLinks.forEach(item => {
            item.classList.remove('huoyue');
        });

        const huoyueLink = document.querySelector(`nav a[href="${targetId}"]`);
        if (huoyueLink) {
            huoyueLink.classList.add('huoyue');
            console.log(`导航状态更新：${targetId} 被激活`);
        }
    }

    function scrollToElement(element) {
        const headerHeight = document.querySelector('header').offsetHeight;
        const targetPosition = element.getBoundingClientRect().top + window.pageYOffset - headerHeight;

        console.log(`滚动计算：导航栏高度=${headerHeight}px，目标位置=${targetPosition}px`);

        window.scrollTo({
            top: targetPosition,
            behavior: 'smooth'
        });
    }

    navLinks.forEach(link => {
        link.addEventListener('click', smoothScrollToAnchor);
    });

    // 滚动时自动更新导航状态
    window.addEventListener('scroll', function () {
        updatehuoyueNavOnScroll();
    });

    // 防抖处理滚动事件
    window.addEventListener('scroll', debounce(updatehuoyueNavOnScroll, 50));

    console.log('导航和滚动功能初始化完成');
}

// ============================================
// 根据滚动位置更新导航栏状态
// ============================================
function updatehuoyueNavOnScroll() {
    const scrollPosition = window.pageYOffset + 100;
    const headerHeight = document.querySelector('header').offsetHeight;

    // 获取所有页面模块（section元素）
    const sections = document.querySelectorAll('section[id]');
    let currenthuoyueId = '#home';

    // 遍历所有模块，检查哪个模块在当前视口中
    sections.forEach(section => {
        const sectionId = '#' + section.id;
        const sectionTop = section.offsetTop - headerHeight - 50;
        const sectionBottom = sectionTop + section.offsetHeight;

        if (scrollPosition >= sectionTop && scrollPosition < sectionBottom) {
            currenthuoyueId = sectionId;
        }
    });

    // 更新导航栏huoyue状态
    const navLinks = document.querySelectorAll('nav a');
    navLinks.forEach(link => {
        link.classList.remove('huoyue');
        if (link.getAttribute('href') === currenthuoyueId) {
            link.classList.add('huoyue');
        }
    });
}

// ============================================
// 性能优化函数
// ============================================
function debounce(func, wait) {
    let timeout;

    return function () {
        const context = this;
        const args = arguments;

        clearTimeout(timeout);

        timeout = setTimeout(function () {
            func.apply(context, args);
        }, wait);
    };
}

// ============================================
// 浏览器兼容性检查
// ============================================
function checkSmoothScrollSupport() {
    if ('scrollBehavior' in document.documentElement.style) {
        console.log('浏览器支持原生平滑滚动');
        return true;
    } else {
        console.warn('浏览器不支持原生平滑滚动，将使用降级方案');
        return false;
    }
}

// ============================================
// 错误处理
// ============================================
function handleError(message, error) {
    console.error(`[错误] ${message}:`, error);
}

window.addEventListener('error', function (event) {
    handleError('未捕获的JavaScript错误', {
        message: event.message,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        error: event.error
    });
});

window.addEventListener('unhandledrejection', function (event) {
    handleError('未处理的Promise拒绝', event.reason);
});

// ============================================
// 时间线轮播图功能
// ============================================
document.addEventListener('DOMContentLoaded', function () {
    // 为每个item设置不同的图片
    var items = document.getElementsByClassName('item');

    // 图片数组 - 为每个item设置不同的图片
    var imageSets = [
        { front: './img/安源煤矿工人大罢工.jpg', left: './img/zp2.jpg', right: './img/zp2.jpg' },
        { front: './img/南昌起义.jpg', left: './img/zp2.jpg', right: './img/zp2.jpg' },
        { front: './img/苏区建设.jpg', left: './img/zp2.jpg', right: './img/zp2.jpg' },
        { front: './img/红军长征.jpg', left: './img/zp2.jpg', right: './img/zp2.jpg' }
    ];

    // 遍历每个item
    for (var i = 0; i < items.length; i++) {
        var item = items[i];
        var frontBox = item.getElementsByClassName('front')[0];
        var leftBox = item.getElementsByClassName('left')[0];
        var rightBox = item.getElementsByClassName('right')[0];

        var imageSet = imageSets[i] || imageSets[0];
        frontBox.style.backgroundImage = `url(${imageSet.front})`;
        leftBox.style.backgroundImage = `url(${imageSet.left})`;
        rightBox.style.backgroundImage = `url(${imageSet.right})`;
    }

    // 初始化历史事件轮播图
    initHistoryCarousel();
});

function initHistoryCarousel() {
    // 获取历史事件轮播图相关元素
    var shell = document.getElementsByClassName('shell')[0];
    var slider = shell.getElementsByClassName('shell_slider')[0];
    var items = shell.getElementsByClassName('item');
    var prevBtn = shell.getElementsByClassName('prev')[0];
    var nextBtn = shell.getElementsByClassName('next')[0];

    // 创建并添加指示器
    createIndicators(shell, items.length);
    var indicators = shell.querySelectorAll('.history-indicator');

    var width, height, totalWidth, margin = 20,
        currIndex = Math.floor(items.length / 2),
        interval, intervalTime = 5000; // 改为5秒切换

    // 初始化
    function init() {
        resize();
        move(currIndex);
        bindEvents();
        timer();
        updateIndicators();
    }

    // 调整尺寸
    function resize() {
        width = Math.max(window.innerWidth * 0.20, 275);
        height = window.innerHeight * 0.5;
        totalWidth = width * items.length;

        slider.style.width = totalWidth + "px";

        for (var i = 0; i < items.length; i++) {
            let item = items[i];
            item.style.width = (width - (margin * 2)) + "px";
            item.style.height = height + "px";
        }

        // 重新定位
        move(currIndex);
    }

    // 绑定事件
    function bindEvents() {
        window.addEventListener('resize', resize);

        // 使用顶部轮播图一致的按钮点击事件
        prevBtn.addEventListener('click', () => {
            prev();
            // 重置定时器
            resetTimer();
        });

        nextBtn.addEventListener('click', () => {
            next();
            // 重置定时器
            resetTimer();
        });

        // 鼠标悬停时暂停自动轮播
        shell.addEventListener('mouseenter', () => {
            clearInterval(interval);
        });

        shell.addEventListener('mouseleave', () => {
            timer();
        });

        // 为指示器添加点击事件
        indicators.forEach((indicator, index) => {
            indicator.addEventListener('click', function () {
                moveToIndex(index);
                resetTimer();
            });
        });
    }

    // 移动函数
    function move(index) {
        if (index < 0) index = items.length - 1;
        if (index >= items.length) index = 0;

        currIndex = index;

        // 获取shell的宽度和位置
        var shellRect = shell.getBoundingClientRect();
        var shellCenter = shellRect.left + shellRect.width / 2;

        // 计算当前激活item应该居中的位置
        // 每个item占据 width + 2*margin 的空间
        var itemSpace = width + margin * 2;
        var currentItemCenter = index * itemSpace + width / 2;

        // 计算需要平移的距离，使当前item的中心对齐shell容器的中心
        var translateX = shellCenter - currentItemCenter;

        slider.style.transform = `translate3d(${translateX}px, 0, 0)`;

        for (var i = 0; i < items.length; i++) {
            let item = items[i];
            let frame = item.getElementsByClassName('frame')[0];

            item.classList.remove('item--huoyue');

            var diff = i - index;

            if (diff === 0) {
                item.classList.add('item--huoyue');
                frame.style.transform = "perspective(1200px) rotateY(0deg)";
            } else {
                var rotateY = diff > 0 ? 40 : -40;
                frame.style.transform = `perspective(1200px) rotateY(${rotateY}deg)`;
            }
        }

        // 恢复背景图片设置
        var frontBox = items[currIndex].getElementsByClassName('front')[0];
        if (frontBox.style.backgroundImage) {
            shell.style.backgroundImage = frontBox.style.backgroundImage;
            shell.style.backgroundSize = "cover";
            shell.style.backgroundPosition = "center";
            shell.style.backgroundAttachment = "fixed";
        }

        // 更新指示器
        updateIndicators();
    }

    // 移动到指定索引
    function moveToIndex(index) {
        if (index >= 0 && index < items.length) {
            move(index);
        }
    }

    // 定时器
    function timer() {
        clearInterval(interval);
        interval = setInterval(() => {
            next();
        }, intervalTime);
    }

    // 重置定时器
    function resetTimer() {
        clearInterval(interval);
        timer();
    }

    // 上一张
    function prev() {
        move(currIndex - 1);
    }

    // 下一张
    function next() {
        move(currIndex + 1);
    }

    // 创建指示器
    function createIndicators(container, count) {
        // 创建指示器容器
        var indicatorContainer = document.createElement('div');
        indicatorContainer.className = 'history-indicators';
        indicatorContainer.style.cssText = `
            display: flex;
            justify-content: center;
            margin-top: 30px;
            position: absolute;
            bottom: 80px;
            left: 0;
            right: 0;
            z-index: 100;
        `;

        // 创建指示器小圆点
        for (var i = 0; i < count; i++) {
            var indicator = document.createElement('div');
            indicator.className = 'history-indicator';
            indicator.setAttribute('data-index', i);
            indicator.style.cssText = `
                width: 12px;
                height: 12px;
                background-color: #ccc;
                border-radius: 50%;
                margin: 0 8px;
                cursor: pointer;
                transition: background-color 0.3s ease;
            `;

            indicatorContainer.appendChild(indicator);
        }

        container.appendChild(indicatorContainer);
    }

    // 更新指示器状态
    function updateIndicators() {
        indicators.forEach((indicator, index) => {
            if (index === currIndex) {
                indicator.style.backgroundColor = '#8B0000'; // 使用红色作为激活状态
            } else {
                indicator.style.backgroundColor = '#ccc';
            }
        });
    }

    // 初始化
    init();
}
// ============================================
// 英雄人物抽屉式轮播图功能
// ============================================

// 等待DOM加载完成后初始化
document.addEventListener('DOMContentLoaded', function () {
    // 延迟初始化，确保DOM完全加载
    setTimeout(initHeroesDrawerSlider, 100);
});

// 定义英雄人物轮播变量
let heroesCurrentSlide = 1;
let heroesSlideOffset = 0;
let heroesIndicatorOffset = 0;
let heroesSlideInterval;

function initHeroesDrawerSlider() {
    console.log('初始化英雄人物抽屉式轮播图');

    // 启动轮播
    heroesStartSlide();

    // 获取所有导航按钮，添加点击事件
    const heroesNavBtns = document.querySelectorAll('.heroes-nav-btn');
    heroesNavBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            clearInterval(heroesSlideInterval);
            heroesStartSlide();
        });
    });

    // 鼠标悬停效果
    const heroesContent = document.querySelector('.heroes-drawer-content');
    heroesContent.addEventListener('mouseenter', () => {
        clearInterval(heroesSlideInterval);
    });

    heroesContent.addEventListener('mouseleave', () => {
        heroesStartSlide();
    });
}

// 切换到指定幻灯片
function heroesSlideTo(slideNumber) {
    // 更新状态
    heroesToggleDrawerItem(heroesCurrentSlide, slideNumber);
    heroesToggleNavButton(heroesCurrentSlide, slideNumber);

    // 计算偏移量
    heroesSlideOffset += (slideNumber - heroesCurrentSlide) * (-100);
    heroesIndicatorOffset += (slideNumber - heroesCurrentSlide) * 100;

    // 更新当前幻灯片编号
    heroesCurrentSlide = slideNumber;

    // 应用动画
    heroesMoveIndicator(heroesIndicatorOffset);
    heroesMoveSlides(heroesSlideOffset);
}

// 切换抽屉项状态
function heroesToggleDrawerItem(prevNumber, currentNumber) {
    const drawerItems = document.querySelectorAll('.heroes-drawer-item');
    if (drawerItems[prevNumber - 1]) {
        drawerItems[prevNumber - 1].classList.remove('active');
    }
    if (drawerItems[currentNumber - 1]) {
        drawerItems[currentNumber - 1].classList.add('active');
    }
}

// 切换导航按钮状态
function heroesToggleNavButton(prevNumber, currentNumber) {
    const navButtons = document.querySelectorAll('.heroes-nav-btn');
    if (navButtons[prevNumber - 1]) {
        navButtons[prevNumber - 1].classList.remove('active');
    }
    if (navButtons[currentNumber - 1]) {
        navButtons[currentNumber - 1].classList.add('active');
    }
}

// 移动指示器
function heroesMoveIndicator(offset) {
    const indicator = document.querySelector('.heroes-track-indicator');
    if (indicator) {
        indicator.style.transform = `translateY(${offset}%)`;
    }
}

// 移动幻灯片
function heroesMoveSlides(offset) {
    const slides = document.querySelectorAll('.heroes-card');
    slides.forEach(slide => {
        slide.style.transform = `translateY(${offset}%)`;
    });
}

// 启动自动轮播
function heroesStartSlide() {
    clearInterval(heroesSlideInterval);
    heroesSlideInterval = setInterval(() => {
        const nextSlide = heroesCurrentSlide % 4 + 1;
        heroesSlideTo(nextSlide);
    }, 5000); // 5秒切换一次
}
/*卡牌效果*/
document.addEventListener('DOMContentLoaded', function () {
    initConsultModule();
});

function initConsultModule() {
    console.log('初始化红色文化咨询模块');

    const consultCards = document.querySelectorAll('.consult-card');
    const categoryButtons = document.querySelectorAll('.consult-category-btn');

    // 卡片点击翻转功能
    consultCards.forEach(card => {
        card.addEventListener('click', function () {
            this.classList.toggle('flipped');
        });

        // 防止卡片内容点击时触发翻转
        const backContent = card.querySelector('.consult-card-back');
        if (backContent) {
            backContent.addEventListener('click', function (e) {
                e.stopPropagation();
            });
        }
    });

    // 分类筛选功能
    categoryButtons.forEach(button => {
        button.addEventListener('click', function () {
            // 更新按钮激活状态
            categoryButtons.forEach(btn => btn.classList.remove('active'));
            this.classList.add('active');

            const category = this.getAttribute('data-category');
            filterCards(category);
        });
    });
}

// 筛选卡片函数（仅按分类筛选）
function filterCards(category) {
    const cards = document.querySelectorAll('.consult-card');

    cards.forEach(card => {
        const cardCategory = card.getAttribute('data-category');
        const categoryMatch = category === 'all' || cardCategory === category;

        if (categoryMatch) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}
// ============================================
// 在线学习模块 - 交互扇形图功能
// ============================================

document.addEventListener('DOMContentLoaded', function () {
    // 初始化在线学习模块
    studyInitPieChart();
});

// 学习数据定义
const studyData = [
    {
        id: 1,
        name: "党史学习",
        color: "#8B0000",
        percentage: 25,
        description: "系统学习中国共产党的发展历程、重要会议和理论成果",
        learningItems: [
            {
                title: "中共一大到二十大",
                icon: "📚",
                description: "全面了解中国共产党历次全国代表大会的重要决策和历史意义",
                duration: "2小时",
                type: "视频课程",
                link: "#"
            },
            {
                title: "马克思主义中国化",
                icon: "🎓",
                description: "学习毛泽东思想、邓小平理论等重要思想理论体系",
                duration: "1.5小时",
                type: "图文教程",
                link: "#"
            },
            {
                title: "党章党规学习",
                icon: "📖",
                description: "深入理解中国共产党章程和党内法规制度",
                duration: "1小时",
                type: "互动测试",
                link: "#"
            }
        ]
    },
    {
        id: 2,
        name: "革命精神",
        color: "#B22222",
        percentage: 20,
        description: "学习井冈山精神、长征精神、延安精神等革命精神内涵",
        learningItems: [
            {
                title: "井冈山精神解读",
                icon: "⛰️",
                description: "了解井冈山革命根据地的创立和井冈山精神的核心要义",
                duration: "1.5小时",
                type: "纪录片",
                link: "#"
            },
            {
                title: "长征精神传承",
                icon: "🚶",
                description: "跟随长征路线图，学习长征中的英雄事迹和精神内涵",
                duration: "2小时",
                type: "互动地图",
                link: "#"
            },
            {
                title: "延安精神学习",
                icon: "🏛️",
                description: "延安时期党的建设和革命精神形成过程",
                duration: "1小时",
                type: "音频课程",
                link: "#"
            }
        ]
    },
    {
        id: 3,
        name: "英雄事迹",
        color: "#DC143C",
        percentage: 18,
        description: "学习革命英雄的光辉事迹和崇高品质",
        learningItems: [
            {
                title: "江西籍革命英雄",
                icon: "⭐",
                description: "方志敏、刘英等江西籍革命先烈的英雄事迹",
                duration: "1小时",
                type: "故事集",
                link: "#"
            },
            {
                title: "抗日英雄谱",
                icon: "🎖️",
                description: "抗日战争时期涌现的英雄人物和事迹",
                duration: "1.5小时",
                type: "图文展",
                link: "#"
            },
            {
                title: "英雄人物访谈录",
                icon: "🎤",
                description: "老红军、老战士的口述历史访谈",
                duration: "45分钟",
                type: "视频访谈",
                link: "#"
            }
        ]
    },
    {
        id: 4,
        name: "红色经典",
        color: "#FF4500",
        percentage: 17,
        description: "阅读红色经典文学作品，观看革命题材影视作品",
        learningItems: [
            {
                title: "红色经典阅读",
                icon: "📕",
                description: "《红岩》、《青春之歌》等经典文学作品导读",
                duration: "2小时",
                type: "电子书",
                link: "#"
            },
            {
                title: "革命电影赏析",
                icon: "🎬",
                description: "《建党伟业》、《长征》等经典革命电影深度解读",
                duration: "1.5小时",
                type: "影视赏析",
                link: "#"
            },
            {
                title: "红色歌曲教唱",
                icon: "🎵",
                description: "学习《没有共产党就没有新中国》等经典红歌",
                duration: "45分钟",
                type: "音乐课",
                link: "#"
            }
        ]
    },
    {
        id: 5,
        name: "实践教育",
        color: "#FF6347",
        percentage: 15,
        description: "虚拟参观红色教育基地，参与在线实践活动",
        learningItems: [
            {
                title: "虚拟红色旅游",
                icon: "🏞️",
                description: "3D虚拟参观井冈山、延安等革命圣地",
                duration: "1小时",
                type: "VR体验",
                link: "#"
            },
            {
                title: "在线知识竞赛",
                icon: "🏆",
                description: "参与红色文化知识在线答题竞赛",
                duration: "30分钟",
                type: "互动竞赛",
                link: "#"
            },
            {
                title: "学习心得分享",
                icon: "💬",
                description: "在线提交学习心得，与其他学员交流讨论",
                duration: "自由时间",
                type: "论坛互动",
                link: "#"
            }
        ]
    },
    {
        id: 6,
        name: "政策理论",
        color: "#FF7F50",
        percentage: 5,
        description: "学习党的最新政策理论和重要会议精神",
        learningItems: [
            {
                title: "最新政策解读",
                icon: "📰",
                description: "党和国家最新政策文件的深度解读",
                duration: "1小时",
                type: "专家讲座",
                link: "#"
            },
            {
                title: "重要会议精神",
                icon: "🏛️",
                description: "学习近期重要会议精神和工作部署",
                duration: "45分钟",
                type: "图文解析",
                link: "#"
            },
            {
                title: "理论文章选读",
                icon: "📝",
                description: "精选重要理论文章和评论员文章",
                duration: "30分钟",
                type: "阅读材料",
                link: "#"
            }
        ]
    }
];

// 初始化扇形图
function studyInitPieChart() {
    console.log('初始化在线学习扇形图模块');

    // 创建扇形图
    studyCreatePieChart();

    // 创建图例
    studyCreateLegend();

    // 绑定事件
    studyBindEvents();

    // 初始化学习进度
    studyInitProgress();
}

// 创建扇形图
function studyCreatePieChart() {
    const pieSlices = document.querySelector('.study-pie-slices');
    if (!pieSlices) return;

    pieSlices.innerHTML = '';

    let cumulativePercentage = 0;
    const radius = 250;
    const centerX = 300;
    const centerY = 300;

    // 为每个数据项创建扇形
    studyData.forEach((item, index) => {
        const startAngle = cumulativePercentage * 3.6; // 转换为角度（3.6 = 360/100）
        const endAngle = startAngle + (item.percentage * 3.6);

        // 计算扇形路径
        const startRad = (startAngle - 90) * Math.PI / 180;
        const endRad = (endAngle - 90) * Math.PI / 180;

        const x1 = centerX + radius * Math.cos(startRad);
        const y1 = centerY + radius * Math.sin(startRad);
        const x2 = centerX + radius * Math.cos(endRad);
        const y2 = centerY + radius * Math.sin(endRad);

        // 大弧标志（角度大于180度）
        const largeArcFlag = item.percentage > 50 ? 1 : 0;

        // 创建扇形路径
        const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
        path.setAttribute("class", "study-pie-slice");
        path.setAttribute("data-id", item.id);
        path.setAttribute("fill", item.color);
        path.setAttribute("d", `
            M ${centerX} ${centerY}
            L ${x1} ${y1}
            A ${radius} ${radius} 0 ${largeArcFlag} 1 ${x2} ${y2}
            Z
        `);

        // 添加鼠标悬停效果
        path.addEventListener('mouseenter', function () {
            studyHighlightSlice(this, true);
        });

        path.addEventListener('mouseleave', function () {
            studyHighlightSlice(this, false);
        });

        pieSlices.appendChild(path);

        // 添加百分比文本
        const middleAngle = (startAngle + endAngle) / 2;
        const middleRad = (middleAngle - 90) * Math.PI / 180;
        const textRadius = radius * 0.7;
        const textX = centerX + textRadius * Math.cos(middleRad);
        const textY = centerY + textRadius * Math.sin(middleRad);

        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("x", textX);
        text.setAttribute("y", textY);
        text.setAttribute("text-anchor", "middle");
        text.setAttribute("dy", "5");
        text.setAttribute("fill", "white");
        text.setAttribute("font-size", "14");
        text.setAttribute("font-weight", "bold");
        text.setAttribute("pointer-events", "none");
        text.textContent = `${item.percentage}%`;

        pieSlices.appendChild(text);

        cumulativePercentage += item.percentage;
    });
}

// 创建图例
function studyCreateLegend() {
    const legend = document.querySelector('.study-legend');
    if (!legend) return;

    legend.innerHTML = '';

    studyData.forEach((item, index) => {
        const legendGroup = document.createElementNS("http://www.w3.org/2000/svg", "g");
        legendGroup.setAttribute("class", "study-legend-item");
        legendGroup.setAttribute("data-id", item.id);
        legendGroup.setAttribute("transform", `translate(0, ${index * 30})`);

        // 图例颜色方块
        const rect = document.createElementNS("http://www.w3.org/2000/svg", "rect");
        rect.setAttribute("class", "study-legend-rect");
        rect.setAttribute("x", "0");
        rect.setAttribute("y", "0");
        rect.setAttribute("width", "15");
        rect.setAttribute("height", "15");
        rect.setAttribute("fill", item.color);

        // 图例文本
        const text = document.createElementNS("http://www.w3.org/2000/svg", "text");
        text.setAttribute("class", "study-legend-text");
        text.setAttribute("x", "25");
        text.setAttribute("y", "12");
        text.textContent = item.name;

        legendGroup.appendChild(rect);
        legendGroup.appendChild(text);
        legend.appendChild(legendGroup);

        // 添加点击事件
        legendGroup.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            studyShowCategoryContent(id);
        });
    });
}

// 绑定事件
function studyBindEvents() {
    // 扇形点击事件
    document.querySelectorAll('.study-pie-slice').forEach(slice => {
        slice.addEventListener('click', function () {
            const id = parseInt(this.getAttribute('data-id'));
            studyShowCategoryContent(id);
        });
    });

    // 中心圆点击事件
    document.querySelector('.study-center-circle').addEventListener('click', function () {
        studyShowDefaultContent();
    });

    // 关闭按钮事件
    document.querySelector('.study-close-btn').addEventListener('click', function () {
        studyShowDefaultContent();
    });

    // 图例点击事件已经在studyCreateLegend中绑定
}

// 高亮扇形
function studyHighlightSlice(slice, isHighlight) {
    if (isHighlight) {
        slice.style.filter = 'brightness(1.2) drop-shadow(0 5px 15px rgba(0,0,0,0.2))';
        slice.style.transform = 'scale(1.05)';
        slice.style.transformOrigin = 'center';
    } else {
        slice.style.filter = '';
        slice.style.transform = '';
    }
}

// 显示分类内容
function studyShowCategoryContent(categoryId) {
    const category = studyData.find(item => item.id === categoryId);
    if (!category) return;

    // 隐藏默认内容，显示动态内容
    document.querySelector('.study-default-content').style.display = 'none';
    document.querySelector('.study-dynamic-content').classList.add('active');

    // 更新动态内容
    const dynamicContent = document.querySelector('.study-dynamic-content');
    dynamicContent.innerHTML = `
        <h3 class="study-category-title">${category.name}</h3>
        <p class="study-category-description">${category.description}</p>
        
        <div class="study-learning-items">
            ${category.learningItems.map(item => `
                <div class="study-learning-item">
                    <div class="study-item-title">
                        <span class="study-item-icon">${item.icon}</span>
                        <h5>${item.title}</h5>
                    </div>
                    <p class="study-item-description">${item.description}</p>
                    <div class="study-item-meta">
                        <span>${item.duration}</span>
                        <span>${item.type}</span>
                        <button class="study-item-btn" onclick="studyStartLearning(${categoryId}, '${item.title}')">开始学习</button>
                    </div>
                </div>
            `).join('')}
        </div>
        
        <div class="study-progress">
            <div class="study-progress-label">
                <span>学习进度</span>
                <span id="study-progress-percent">0%</span>
            </div>
            <div class="study-progress-bar">
                <div class="study-progress-fill" id="study-progress-fill"></div>
            </div>
        </div>
    `;

    // 更新学习进度
    studyUpdateProgress(categoryId);

    // 高亮对应的扇形
    studyHighlightCategorySlice(categoryId);
}

// 显示默认内容
function studyShowDefaultContent() {
    document.querySelector('.study-default-content').style.display = 'block';
    document.querySelector('.study-dynamic-content').classList.remove('active');

    // 移除所有扇形的高亮
    document.querySelectorAll('.study-pie-slice').forEach(slice => {
        slice.style.filter = '';
        slice.style.transform = '';
    });
}

// 高亮对应分类的扇形
function studyHighlightCategorySlice(categoryId) {
    // 先移除所有高亮
    document.querySelectorAll('.study-pie-slice').forEach(slice => {
        slice.style.filter = '';
        slice.style.transform = '';
    });

    // 高亮选中的扇形
    const selectedSlice = document.querySelector(`.study-pie-slice[data-id="${categoryId}"]`);
    if (selectedSlice) {
        selectedSlice.style.filter = 'brightness(1.2) drop-shadow(0 8px 20px rgba(0,0,0,0.3))';
        selectedSlice.style.transform = 'scale(1.08)';
        selectedSlice.style.transformOrigin = 'center';
    }
}

// 初始化学习进度
function studyInitProgress() {
    // 从本地存储获取学习进度
    let studyProgress = JSON.parse(localStorage.getItem('studyProgress')) || {};

    // 如果没有进度数据，初始化为0
    studyData.forEach(category => {
        if (!studyProgress[category.id]) {
            studyProgress[category.id] = 0;
        }
    });

    localStorage.setItem('studyProgress', JSON.stringify(studyProgress));
}

// 更新学习进度显示
function studyUpdateProgress(categoryId) {
    const studyProgress = JSON.parse(localStorage.getItem('studyProgress')) || {};
    const progress = studyProgress[categoryId] || 0;

    // 更新进度条
    const progressFill = document.getElementById('study-progress-fill');
    const progressPercent = document.getElementById('study-progress-percent');

    if (progressFill && progressPercent) {
        // 使用setTimeout确保DOM已更新
        setTimeout(() => {
            progressFill.style.width = `${progress}%`;
            progressPercent.textContent = `${progress}%`;
        }, 100);
    }
}

// 开始学习
function studyStartLearning(categoryId, itemTitle) {
    console.log(`开始学习: 分类ID=${categoryId}, 项目=${itemTitle}`);

    // 更新学习进度
    let studyProgress = JSON.parse(localStorage.getItem('studyProgress')) || {};
    let currentProgress = studyProgress[categoryId] || 0;

    // 每次学习增加5%进度，最多100%
    if (currentProgress < 100) {
        studyProgress[categoryId] = Math.min(currentProgress + 5, 100);
        localStorage.setItem('studyProgress', JSON.stringify(studyProgress));

        // 更新进度显示
        studyUpdateProgress(categoryId);

        // 显示学习提示
        studyShowLearningNotification(itemTitle);
    } else {
        studyShowCompletionNotification();
    }
}

// 显示学习通知
function studyShowLearningNotification(itemTitle) {
    // 创建通知元素
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(to right, #8B0000, #B22222);
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: studySlideIn 0.3s ease;
        max-width: 300px;
    `;

    notification.innerHTML = `
        <strong>✓ 学习记录已保存</strong><br>
        <small>您正在学习: ${itemTitle}</small>
    `;

    document.body.appendChild(notification);

    // 3秒后移除通知
    setTimeout(() => {
        notification.style.animation = 'studySlideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// 显示完成通知
function studyShowCompletionNotification() {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        background: linear-gradient(to right, #28a745, #20c997);
        color: white;
        padding: 15px 25px;
        border-radius: 8px;
        box-shadow: 0 5px 15px rgba(0,0,0,0.2);
        z-index: 10000;
        animation: studySlideIn 0.3s ease;
        max-width: 300px;
    `;

    notification.innerHTML = `
        <strong>🎉 恭喜完成！</strong><br>
        <small>您已完成本模块的所有学习内容</small>
    `;

    document.body.appendChild(notification);

    // 3秒后移除通知
    setTimeout(() => {
        notification.style.animation = 'studySlideOut 0.3s ease';
        setTimeout(() => {
            if (notification.parentNode) {
                notification.parentNode.removeChild(notification);
            }
        }, 300);
    }, 3000);
}

// 添加CSS动画
const style = document.createElement('style');
style.textContent = `
    @keyframes studySlideIn {
        from { transform: translateX(100%); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    
    @keyframes studySlideOut {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(100%); opacity: 0; }
    }
`;
document.head.appendChild(style);

// 在页面加载完成后初始化
window.addEventListener('load', function () {
    // 确保其他模块已加载
    setTimeout(() => {
        if (document.querySelector('#learning')) {
            studyInitPieChart();
        }
    }, 500);
});