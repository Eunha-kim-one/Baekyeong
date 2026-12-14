
/* =================================
   운영규칙 목차 스크롤 연동
================================= */

(() => {

    // 운영규칙 페이지 가져오기
    const page = document.querySelector('.system-page');

    if (!page) return;


    // 본문의 각 섹션 가져오기
    const sections = [
        ...page.querySelectorAll('.content-section[id]')
    ];


    // PC 및 모바일 목차 링크 가져오기
    const links = page.querySelectorAll(
        '.sub-nav-list a, .mobile-sub-nav-list a'
    );

    if (!sections.length || !links.length) return;


    // 현재 활성화된 섹션
    let currentId = null;


    /* 목차 활성화 함수 */

    function setActive(id) {

        if (currentId === id) return;

        currentId = id;

        links.forEach(link => {

            if (link.getAttribute('href') === `#${id}`) {

                link.setAttribute(
                    'aria-current',
                    'location'
                );

            } else {

                link.removeAttribute('aria-current');

            }
        });
    }


    /* 현재 읽고 있는 섹션 확인 */

    function updateActiveSection() {

        // 화면 상단에서 38% 내려온 지점
        const readingLine = window.innerHeight * 0.38;

        let activeSection = sections[0];


        // 각 섹션의 위치 검사
        for (const section of sections) {

            const rect = section.getBoundingClientRect();

            if (rect.top <= readingLine) {

                activeSection = section;

            } else {

                break;
            }
        }


        // 페이지 끝에 도달하면 마지막 목차 활성화
        const root = document.documentElement;

        if (
            root.scrollHeight > window.innerHeight &&
            window.scrollY + window.innerHeight
            >= root.scrollHeight - 5
        ) {

            activeSection = sections[sections.length - 1];
        }


        setActive(activeSection.id);
    }


    /* 스크롤 이벤트 최적화 */

    let ticking = false;

    function requestUpdate() {

        if (ticking) return;

        ticking = true;

        requestAnimationFrame(() => {

            updateActiveSection();

            ticking = false;

        });
    }


    // 스크롤 및 화면 크기 변경 감지
    window.addEventListener(
        'scroll',
        requestUpdate,
        { passive: true }
    );

    window.addEventListener('resize', requestUpdate);
    window.addEventListener('load', requestUpdate);
    window.addEventListener('hashchange', requestUpdate);
    window.addEventListener('pageshow', requestUpdate);


    // 이미지 및 본문 크기가 바뀔 때 재계산
    if ('ResizeObserver' in window) {

        const observer = new ResizeObserver(requestUpdate);

        sections.forEach(section => {

            observer.observe(section);

        });
    }


    // 웹폰트 로딩 후 위치 재계산
    if (document.fonts) {

        document.fonts.ready.then(requestUpdate);
    }


    /* 모바일 목차 클릭 시 자동 닫기 */

    const mobileNav = page.querySelector('.mobile-sub-nav');

    if (mobileNav) {

        mobileNav.querySelectorAll('a').forEach(link => {

            link.addEventListener('click', () => {

                mobileNav.open = false;

            });
        });
    }


    // 페이지 최초 실행
    requestUpdate();

})();

// 모바일 운영체제에 따른 디스코드 설치 버튼

function setupDiscordInstall() {

    const installBox =
        document.getElementById("discord-install");

    const storeLink =
        document.getElementById("discord-store-link");

    if (!installBox || !storeLink) return;

    const ua = navigator.userAgent;

    // 안드로이드 기기 판별
    const isAndroid = /Android/i.test(ua);

    // 아이폰 및 아이패드 판별
    const isIOS =
        /iPhone|iPad|iPod/i.test(ua)
        || (
            /Macintosh/i.test(ua)
            && navigator.maxTouchPoints > 1
        );

    if (isAndroid) {

        storeLink.href =
            "https://play.google.com/store/apps/details?id=com.discord";

        storeLink.textContent = "Google Play에서 설치하기";

        installBox.hidden = false;

    } else if (isIOS) {

        storeLink.href =
            "https://apps.apple.com/kr/app/discord/id985746746";

        storeLink.textContent = "App Store에서 설치하기";

        installBox.hidden = false;

    } else {

        installBox.hidden = true;

    }
}

// HTML 로딩 완료 후 실행
if (document.readyState === "loading") {
    document.addEventListener(
        "DOMContentLoaded",
        setupDiscordInstall
    );
} else {
    setupDiscordInstall();
}