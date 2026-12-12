
// =================================
// 홍룡 Live Illustration
// PixiJS 8 기반 메시 애니메이션
// =================================

(async () => {

    const dragon = document.querySelector(".dragon");
    const image = dragon?.querySelector(".dragon-static");

    // 필수 요소 및 라이브러리 확인
    if (!dragon || !image || !window.PIXI) {
        return;
    }

    // 모션 최소화 설정 사용자는 정지 이미지 유지
    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    );

    if (reducedMotion.matches) {
        return;
    }

    try {

        // =================================
        // 1. 투명한 그래픽 캔버스 생성
        // =================================

        const app = new PIXI.Application();

        await app.init({

            width: 1,
            height: 1,

            backgroundAlpha: 0,

            preference: "webgl",

            antialias: true,

            resolution: 1,

            autoStart: false
        });

        app.canvas.classList.add("dragon-canvas");


        // =================================
        // 2. 기존 홍룡 이미지 불러오기
        // =================================

        const texture = await PIXI.Assets.load(image.src);


        // =================================
        // 3. 이미지 위에 메시 생성
        // =================================

        const mesh = new PIXI.MeshPlane({

            texture: texture,

            verticesX: 32,
            verticesY: 24
        });

        app.stage.addChild(mesh);


        // 메시 꼭짓점의 좌표 데이터
        const { buffer } =
            mesh.geometry.getAttribute("aPosition");

        // 변형 이전의 원본 좌표 보관
        const original = Float32Array.from(buffer.data);


        // =================================
        // 4. 반응형 이미지 배치
        // =================================

        function resizeDragon() {

            const width = dragon.clientWidth;
            const height = dragon.clientHeight;

            if (!width || !height) return;

            app.renderer.resize(width, height);

            // 원본 이미지의 비율 유지
            const scale = Math.min(
                width / texture.width,
                height / texture.height
            );

            mesh.scale.set(scale);

            mesh.position.set(

                width - texture.width * scale,

                (height - texture.height * scale) / 2
            );

            app.render();
        }

        dragon.appendChild(app.canvas);

        resizeDragon();


        // =================================
        // 5. 애니메이션 설정값
        // =================================

        let time = 0;

        // 몸통 움직임 강도
        const bodyMotion = 5;

        // 꼬리 움직임 강도
        const tailMotion = 12;

        // 한 번 숨 쉬는 주기 (초)
        const cycle = 6;

        // 모바일 성능을 위한 프레임 제한
        app.ticker.maxFPS = 30;

        const clamp = value =>
            Math.max(0, Math.min(1, value));


        // =================================
        // 6. 매 프레임 메시 좌표 변형
        // =================================

        app.ticker.add((ticker) => {

            time += Math.min(ticker.deltaMS, 50) / 1000;

            const phase = time * Math.PI * 2 / cycle;

            for (let i = 0; i < original.length; i += 2) {

                const x = original[i];
                const y = original[i + 1];

                // 이미지 내부의 상대 위치
                const nx = x / texture.width;
                const ny = y / texture.height;


                // 오른쪽 위 머리 부분의 움직임 제한
                const head =
                    clamp((nx - 0.55) / 0.3) *
                    clamp((0.5 - ny) / 0.35);

                // 이미지 하단 꼬리 부분의 움직임 증가
                const tail =
                    clamp((ny - 0.6) / 0.4);


                // 부위별 움직임 강도 계산
                const strength =
                    (bodyMotion + tailMotion * tail) *
                    (1 - head * 0.9);


                // 좌우 방향의 부드러운 파동
                buffer.data[i] = x +

                    Math.sin(
                        phase + ny * 3 - nx * 2
                    ) * strength * 0.65;


                // 상하 방향의 부드러운 파동
                buffer.data[i + 1] = y +

                    Math.sin(
                        phase + nx * 4
                    ) * strength;
            }

            // 수정된 좌표를 그래픽 엔진에 전달
            buffer.update();
        });


        // =================================
        // 7. 홍룡 챕터에서만 애니메이션 실행
        // =================================

        let contextLost = false;

        function syncAnimation() {

            const enabled =
                !contextLost &&
                !reducedMotion.matches;

            dragon.classList.toggle(
                "mesh-ready", enabled
            );

            app.canvas.style.display =
                enabled ? "block" : "none";

            if (
                enabled &&
                dragon.classList.contains("is-visible") &&
                !document.hidden
            ) {

                app.start();

            } else {

                app.stop();
            }
        }


        // 기존 artbook.js의 클래스 변경 감지
        const observer = new MutationObserver(syncAnimation);

        observer.observe(dragon, {

            attributes: true,
            attributeFilter: ["class"]
        });


        // 화면 크기가 변경되면 캔버스 재배치
        window.addEventListener("resize", resizeDragon);

        // 다른 브라우저 탭으로 이동하면 정지
        document.addEventListener(
            "visibilitychange",
            syncAnimation
        );

        reducedMotion.addEventListener(
            "change",
            syncAnimation
        );


        // WebGL 문제가 발생하면 정지 이미지로 복귀
        app.canvas.addEventListener("webglcontextlost", () => {

            contextLost = true;

            syncAnimation();
        });

        syncAnimation();

        console.log("홍룡 메시 애니메이션 준비 완료");


    } catch (error) {

        // 실패하더라도 원본 이미지 유지
        dragon.classList.remove("mesh-ready");

        dragon.querySelector(".dragon-canvas")?.remove();

        console.warn("홍룡 메시 초기화 실패:", error);
    }

})();
