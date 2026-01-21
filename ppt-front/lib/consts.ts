export const defaultHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>聚智｜氛围编程助手</title>
    <style>
        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        :root {
            /* 深色主题（默认） */
            --primary: #6366f1;
            --primary-light: #818cf8;
            --secondary: #10b981;
            --dark: #0f172a;
            --darker: #020617;
            --light: #f1f5f9;
            --gray: #94a3b8;
            --card-bg: rgba(30, 41, 59, 0.7);
            --transition: all 0.3s ease;
            
            /* 主题相关的颜色变量 */
            --bg-gradient-from: var(--darker);
            --bg-gradient-to: var(--dark);
            --text-color: var(--light);
            --text-muted: var(--gray);
            --floating-opacity: 0.1;
        }

        /* 浅色主题 */
        .light {
            --primary: #4f46e5;
            --primary-light: #6366f1;
            --secondary: #059669;
            --dark: #f8fafc;
            --darker: #ffffff;
            --light: #1e293b;
            --gray: #475569;
            --card-bg: rgba(248, 250, 252, 0.8);
            
            /* 浅色主题的背景和文字 */
            --bg-gradient-from: #f8fafc;
            --bg-gradient-to: #e2e8f0;
            --text-color: #1e293b;
            --text-muted: #64748b;
            --floating-opacity: 0.05;
        }

        /* 支持系统主题偏好 */
        @media (prefers-color-scheme: light) {
            :root:not(.dark) {
                --primary: #4f46e5;
                --primary-light: #6366f1;
                --secondary: #059669;
                --dark: #f8fafc;
                --darker: #ffffff;
                --light: #1e293b;
                --gray: #475569;
                --card-bg: rgba(248, 250, 252, 0.8);
                
                --bg-gradient-from: #f8fafc;
                --bg-gradient-to: #e2e8f0;
                --text-color: #1e293b;
                --text-muted: #64748b;
                --floating-opacity: 0.05;
            }
        }

        body {
            background: linear-gradient(135deg, var(--bg-gradient-from), var(--bg-gradient-to));
            color: var(--text-color);
            font-family: 'Noto Sans SC', sans-serif;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
            padding: 2rem 1.5rem;
            position: relative;
            overflow-x: hidden;
            transition: var(--transition);
        }

        /* 装饰元素 */
        .bg-pattern {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-image: 
                radial-gradient(circle at 10% 20%, rgba(99, 102, 241, 0.1) 0%, transparent 20%),
                radial-gradient(circle at 90% 80%, rgba(16, 185, 129, 0.1) 0%, transparent 20%);
            z-index: -1;
        }

        .floating {
            position: absolute;
            border-radius: 50%;
            background: linear-gradient(135deg, var(--primary), var(--secondary));
            opacity: var(--floating-opacity);
            filter: blur(50px);
            z-index: -1;
            transition: var(--transition);
        }

        .floating:nth-child(1) {
            width: 300px;
            height: 300px;
            top: -100px;
            left: -100px;
        }

        .floating:nth-child(2) {
            width: 200px;
            height: 200px;
            bottom: -50px;
            right: -50px;
        }

        /* 头部样式 */
        header {
            text-align: center;
            max-width: 800px;
            margin-left: auto;
            margin-right: auto;
            padding-top: 1rem;
            position: relative;
        }

        .logo-container {
            display: flex;
            justify-content: center;
            align-items: center;
            margin-bottom: 1.5rem;
        }

        .logo {
            height: 80px;
            width: auto;
            margin-right: 1rem;
            filter: drop-shadow(0 0 10px rgba(99, 102, 241, 0.5));
            animation: float 6s ease-in-out infinite;
        }

        .title {
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        h1 {
            font-size: 2.8rem;
            font-weight: 700;
            margin-bottom: 0.5rem;
            background: linear-gradient(90deg, var(--primary-light), var(--secondary));
            -webkit-background-clip: text;
            background-clip: text;
            color: transparent;
            letter-spacing: -0.5px;
            line-height: 1.2;
        }

        .subtitle {
            font-size: 1.2rem;
            color: var(--text-muted);
            font-weight: 300;
            margin-bottom: 1.5rem;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
            transition: var(--transition);
        }

        .p-subtitle {
            font-size: 1.2rem;
            color: var(--text-muted);
            font-weight: 300;
            margin-bottom: 1.5rem;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
            transition: var(--transition);
        }

        /* 轮播图部分 */
        .carousel-container {
            width: 100%;
            max-width: 600px;
            margin: 0 auto;
            position: relative;
        }

        .carousel-wrapper {
            width: 100%;
            overflow: hidden;
            position: relative;
            padding: 10px 0;
        }

        .carousel {
            display: flex;
            transition: transform 0.5s ease;
            width: 100%;
        }

        .carousel-item {
            flex: 0 0 100%;
            width: 100%;
            border-radius: 12px;
            overflow: hidden;
            position: relative;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.2);
            transition: var(--transition);
            cursor: pointer;
            padding: 0 10px;
        }

        /* 浅色主题下的阴影调整 */
        .light .carousel-item {
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        }

        .carousel-item:hover {
            transform: translateY(-10px);
            box-shadow: 0 15px 40px rgba(0, 0, 0, 0.3);
        }

        .light .carousel-item:hover {
            box-shadow: 0 15px 40px rgba(0, 0, 0, 0.15);
        }

        .carousel-item img {
            width: 100%;
            height: auto;
            display: block;
            object-fit: cover;
            border-radius: 8px;
        }

        /* 标签样式 - 覆盖图片底部 */
        .image-label {
            position: absolute;
            bottom: 8px;
            left: 20px;
            right: 20px;
            background: linear-gradient(
                to right,
                rgba(20, 0, 100, 0.7),
                rgba(30, 60, 200, 0.7)
            );
            color: white;
            padding: 15px;
            font-size: 1.3rem;
            font-weight: 500;
            text-align: center;
            transition: var(--transition);
            border-radius: 8px;
        }

        .carousel-item:hover .image-label {
            background: linear-gradient(
                to right,
                rgba(20, 0, 100, 0.9),
                rgba(30, 60, 200, 0.9)
            );
        }

        .carousel-nav {
            display: flex;
            justify-content: center;
            gap: 1rem;
            margin-top: 1.5rem;
        }

        .nav-btn {
            background: rgba(255, 255, 255, 0.1);
            border: none;
            width: 12px;
            height: 12px;
            border-radius: 50%;
            cursor: pointer;
            transition: var(--transition);
        }

        /* 浅色主题下的导航按钮 */
        .light .nav-btn {
            background: rgba(30, 41, 59, 0.2);
        }

        .nav-btn.active {
            background: var(--primary);
            transform: scale(1.2);
        }

        /* 动画 */
        @keyframes float {
            0% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-15px);
            }
            100% {
                transform: translateY(0px);
            }
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(20px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .fade-in {
            animation: fadeIn 1s ease forwards;
        }

        .delay-1 {
            animation-delay: 0.2s;
        }

        .delay-2 {
            animation-delay: 0.4s;
        }

        .delay-3 {
            animation-delay: 0.6s;
        }

        /* 响应式设计 */
        @media (max-width: 1200px) {
            .carousel-item {
                padding: 0 8px;
            }
        }

        @media (max-width: 992px) {
            h1 {
                font-size: 2.4rem;
            }
            
            .image-label {
                font-size: 1.1rem;
                padding: 12px;
            }
        }

        @media (max-width: 768px) {
            h1 {
                font-size: 2rem;
            }
            
            .subtitle {
                font-size: 1rem;
            }
            
            .carousel-item {
                padding: 0 5px;
            }
            
            .image-label {
                font-size: 1rem;
                padding: 10px;
            }
            
            .logo {
                height: 60px;
            }
        }

        @media (max-width: 576px) {
            body {
                padding: 1.5rem 1rem;
            }
            
            h1 {
                font-size: 1.8rem;
            }
            
            .logo {
                height: 50px;
            }
        }
    </style>
    <script>
        // 主题检测和应用
        (function() {
            // 检查父文档的主题类
            function applyTheme() {
                try {
                    const parentTheme = window.parent?.document?.documentElement?.classList?.contains('dark');
                    const currentTheme = document.documentElement.classList.contains('dark');
                    
                    if (parentTheme && !currentTheme) {
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                    } else if (!parentTheme && currentTheme) {
                        document.documentElement.classList.remove('dark');
                        document.documentElement.classList.add('light');
                    } else if (!parentTheme && !document.documentElement.classList.contains('light')) {
                        // 如果父文档是浅色主题且当前没有主题类，添加light类
                        document.documentElement.classList.add('light');
                    }
                } catch (e) {
                    // 如果无法访问父文档，使用系统主题
                    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
                        document.documentElement.classList.add('light');
                        document.documentElement.classList.remove('dark');
                    } else {
                        document.documentElement.classList.add('dark');
                        document.documentElement.classList.remove('light');
                    }
                }
            }
            
            // 初始应用主题
            applyTheme();
            
            // 监听主题变化
            if (window.parent && window.parent !== window) {
                const observer = new MutationObserver(applyTheme);
                try {
                    observer.observe(window.parent.document.documentElement, {
                        attributes: true,
                        attributeFilter: ['class']
                    });
                } catch (e) {
                    console.log('无法监听父文档主题变化');
                }
            }
            
            // 监听系统主题变化
            if (window.matchMedia) {
                window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', applyTheme);
            }
        })();
    </script>
</head>
<body>
    <!-- 背景装饰元素 -->
    <div class="bg-pattern"></div>
    <div class="floating"></div>
    <div class="floating"></div>

    <header style="margin-top: 20vh">
        <div class="logo-container fade-in">
            <img class="logo" src="/agentV2/general-agent/ppt/logo.png" alt="聚智 Logo">
            <div class="title">
                <h1>聚智｜VibeDesign PPT助手</h1>
                <p class="p-subtitle fade-in delay-1">专属模板·AI智能编排·多模态呈现</p>
            </div>
        </div>
    </header>

    <div class="carousel-container">
        <div class="carousel-wrapper">
            <div class="carousel">
                <div class="carousel-item fade-in delay-1" data-template-id="cmit">
                    <img src="/agentV2/general-agent/ppt/ppt-templates/cmit/cmit.png" alt="中国移动经典模板">
                    <div class="image-label">中国移动经典模板</div>
                </div>
                
                <div class="carousel-item fade-in delay-2" data-template-id="beta">
                    <img src="/agentV2/general-agent/ppt/ppt-templates/beta/beta.png" alt="聚智beta模板">
                    <div class="image-label">聚智beta模板</div>
                </div>
                
                <div class="carousel-item fade-in delay-3" data-template-id="tech">
                    <img src="/agentV2/general-agent/ppt/ppt-templates/tech/tech.png" alt="中国移动科技模板">
                    <div class="image-label">中国移动科技模板</div>
                </div>
                
                <div class="carousel-item fade-in delay-3" data-template-id="simple">
                    <img src="/agentV2/general-agent/ppt/ppt-templates/simple/simple.png" alt="中国移动简约模板">
                    <div class="image-label">中国移动简约模板</div>
                </div>
            </div>
        </div>
        
        <div class="carousel-nav">
            <button class="nav-btn active"></button>
            <button class="nav-btn"></button>
            <button class="nav-btn"></button>
            <button class="nav-btn"></button>
        </div>
    </div>

    <script>
        document.addEventListener('DOMContentLoaded', function() {
            const carousel = document.querySelector('.carousel');
            const carouselItems = document.querySelectorAll('.carousel-item');
            const navButtons = document.querySelectorAll('.nav-btn');
            
            let currentIndex = 0;
            const itemCount = carouselItems.length;
            
            // 初始化轮播图
            function updateCarousel() {
                carousel.style.transform = \`translateX(-\${currentIndex * 100}%)\`;

                
                // 更新导航按钮状态
                navButtons.forEach((btn, index) => {
                    btn.classList.toggle('active', index === currentIndex);
                });
            }
            
            // 导航按钮点击事件
            navButtons.forEach((button, index) => {
                button.addEventListener('click', () => {
                    currentIndex = index;
                    updateCarousel();
                });
            });
            
            // 轮播图项点击事件 - 选择模板
            carouselItems.forEach((item) => {
                item.addEventListener('click', (e) => {
                    const templateId = item.getAttribute('data-template-id');
                    if (templateId && window.parent) {
                        // 向父窗口发送模板选择消息
                        window.parent.postMessage({
                            type: 'SELECT_TEMPLATE',
                            templateId: templateId
                        }, '*');
                    }
                });
            });
            
            // 自动轮播
            let autoPlay = setInterval(() => {
                currentIndex = (currentIndex + 1) % itemCount;
                updateCarousel();
            }, 5000);
            
            // 鼠标悬停时暂停自动轮播
            carousel.addEventListener('mouseenter', () => {
                clearInterval(autoPlay);
            });
            
            carousel.addEventListener('mouseleave', () => {
                autoPlay = setInterval(() => {
                    currentIndex = (currentIndex + 1) % itemCount;
                    updateCarousel();
                }, 5000);
            });
            
            // 渐显动画
            const observer = new IntersectionObserver((entries) => {
                entries.forEach(entry => {
                    if (entry.isIntersecting) {
                        entry.target.classList.add('fade-in');
                        observer.unobserve(entry.target);
                    }
                });
            }, { threshold: 0.1 });
            
            document.querySelectorAll('.carousel-item, .logo-container, .subtitle').forEach(el => {
                observer.observe(el);
            });
        });
    </script>
</body>
</html>
`;
