/* =================================
   세계관 아트북 : 읽는 위치에 따라 삽화와 목차 전환
================================= */
(() => {
    const page = document.querySelector('.artbook-page');
    const layer = document.querySelector('.artbook-decor');
    if (!page || !layer) return;

    const chapters = [...page.querySelectorAll('.content-section')];
    const decree = document.getElementById('royal-decree');
    const ornaments = [...layer.querySelectorAll('[data-scene]')];
    const links = [...page.querySelectorAll('.sub-nav-list a, .mobile-sub-nav-list a')];
    const mobileNav = page.querySelector('.mobile-sub-nav');
    if (!chapters.length) return;

    let framePending = false;
    page.classList.add('artbook-ready');

    function render() {
        framePending = false;
        const readingLine = window.innerHeight * .38;
        let chapter = '';
        for (const section of chapters) {
            if (section.getBoundingClientRect().top <= readingLine) chapter = section.id;
            else break;
        }
        if (!chapter && chapters[0].getBoundingClientRect().top < window.innerHeight * .8) {
            chapter = chapters[0].id;
        }
        // 임금의 명령을 읽을 때 금빛 구름이 한 겹 더 쌓임 (매화 제거)
        const showDecree = chapter === 'hejong' && decree &&
            decree.getBoundingClientRect().top <= window.innerHeight * .8;

        for (const ornament of ornaments) {
            const scene = ornament.dataset.scene;
            ornament.classList.toggle('is-visible', scene === 'decree' ? Boolean(showDecree) : scene === chapter);
        }
        for (const link of links) {
            if (link.hash === '#' + (chapter || chapters[0].id)) link.setAttribute('aria-current', 'location');
            else link.removeAttribute('aria-current');
        }
    }
    function scheduleRender() {
        if (framePending) return;
        framePending = true;
        requestAnimationFrame(render);
    }

    ['scroll', 'resize', 'load', 'pageshow', 'hashchange'].forEach(event => {
        window.addEventListener(event, scheduleRender, { passive: true });
    });
    // 모바일에서 목차 선택 후 접기
    if (mobileNav) mobileNav.addEventListener('click', event => {
        if (event.target.closest('a')) mobileNav.open = false;
    });
    if (document.fonts) document.fonts.ready.then(scheduleRender);
    if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(scheduleRender);
        chapters.forEach(section => observer.observe(section));
    }
    // 첫 프레임에서 숨김 상태를 그린 뒤 등장 효과 시작
    requestAnimationFrame(() => requestAnimationFrame(render));
})();
