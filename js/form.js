
// ==========================================
// 백영 러닝폼 이미지 생성기
// ==========================================


// 1. HTML 요소 연결

const canvas = document.getElementById("running-canvas");
const ctx = canvas.getContext("2d");

const portraitInput = document.getElementById("portrait");
const zoomInput = document.getElementById("zoom");

const nameInput = document.getElementById("character-name");
const hanjaInput = document.getElementById("hanja-name");
const genderInput = document.getElementById("gender");
const heightInput = document.getElementById("height");
const ageInput = document.getElementById("age");

const saveButton = document.getElementById("save-image");
const statusText = document.getElementById("running-status");

const positionX = document.getElementById("position-x");
const positionY = document.getElementById("position-y");
const resetPosition = document.getElementById("reset-position");
const blendInput = document.getElementById("image-blend");
const blendValue = document.getElementById("image-blend-value");

const quoteInput =
    document.getElementById("character-quote");

// 2. 캔버스 및 이미지 설정

const W = 1600;
const H = 900;

// 사진이 들어갈 왼쪽 영역의 너비
const PHOTO_W = 960;

const FONT = '"GabiaCheongyeon", serif';
const HANJA_FONT = '"Yuji Boku", "GabiaCheongyeon", serif';

canvas.width = W;
canvas.height = 800;

let portrait = null;
let background = null;
let logo = null;
let blossom = null;

let zoom = 1;
let offsetX = 0;
let offsetY = 0;

let dragging = false;
let activePointer = null;
let blend = Number(blendInput.value) / 100;
let lastX = 0;
let lastY = 0;

let validSize = false;
let fontReady = false;
let fileError = "";
let renderError = "";
console.info("백영 form.js — 20261213-r8");
let loadId = 0;
// 선택된 사진과 실제 적용된 사진을 분리합니다.
let pendingPhoto = null;
let previewURL = null;
let selectionLoading = false;
let selectionDirty = false;
const portraitPanel = document.getElementById("portrait-panel");
const portraitPreview = document.getElementById("portrait-preview");
const portraitInfo = document.getElementById("portrait-info");
const portraitMessage = document.getElementById("portrait-message");
const changePortrait = document.getElementById("change-portrait");
const deletePortrait = document.getElementById("delete-portrait");
const applyPortrait = document.getElementById("apply-portrait");


// 사진 합성용 임시 캔버스

const photoCanvas = document.createElement("canvas");

photoCanvas.width = PHOTO_W;
photoCanvas.height = H;

const photoCtx = photoCanvas.getContext("2d");


// ==========================================
// 3. 기존 백영 이미지 불러오기
// ==========================================

function loadImage(src) {

    return new Promise((resolve, reject) => {

        const img = new Image();

        img.onload = () => resolve(img);
        img.onerror = () => reject(new Error(src));

        img.src = src;
    });
}


// 이미지 비율을 유지하며 영역 채우기

function drawCover(target, img, x, y, w, h) {

    const scale = Math.max(
        w / img.width,
        h / img.height
    );

    const dw = img.width * scale;
    const dh = img.height * scale;

    target.drawImage(
        img,
        x + (w - dw) / 2,
        y + (h - dh) / 2,
        dw,
        dh
    );
}


// ==========================================
// 4. 인장 색보정
// ==========================================

function colorGrade(img) {

    const temp = document.createElement("canvas");

    // 지나치게 큰 이미지의 처리 부담 감소
    const scale = Math.min(
        1,
        2200 / Math.max(img.width, img.height)
    );

    temp.width = Math.max(1, Math.round(img.width * scale));
    temp.height = Math.max(1, Math.round(img.height * scale));

    const t = temp.getContext("2d");

    t.drawImage(img, 0, 0, temp.width, temp.height);

    const pixels = t.getImageData(
        0, 0, temp.width, temp.height
    );

    const data = pixels.data;

    for (let i = 0; i < data.length; i += 4) {

        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // 픽셀의 밝기 계산
        const gray =
            r * 0.299 +
            g * 0.587 +
            b * 0.114;

        // 채도 감소 및 청회색 색감 적용
        data[i]     = r * 0.38 + gray * 0.62 - 5;
        data[i + 1] = g * 0.38 + gray * 0.62;
        data[i + 2] = b * 0.38 + gray * 0.62 + 10;
    }

    t.putImageData(pixels, 0, 0);

    return temp;
}


// ==========================================
// 5. 먹 번짐 마스크 불러오기
// ==========================================

let inkMask = null;

async function loadInkMask() {

    const img = await loadImage(
        "assets/images/form/ink-mask-soft.png"
    );

    const mask = document.createElement("canvas");

    mask.width = PHOTO_W;
    mask.height = H;

    const m = mask.getContext("2d");

    // 기존 사진 영역에 맞춰 마스크 배치
    m.drawImage(img, 0, 0, PHOTO_W, H);

    const pixels = m.getImageData(
        0, 0, PHOTO_W, H
    );

    const data = pixels.data;

    // 먹의 농도를 투명도로 변환
    for (let i = 0; i < data.length; i += 4) {

        const gray =
            data[i] * 0.299 +
            data[i + 1] * 0.587 +
            data[i + 2] * 0.114;

        const density = Math.max(
            0,
            Math.min(1, (230 - gray) / 150)
        );

        data[i + 3] = Math.round(
            data[i + 3] * density
        );

        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
    }

    m.putImageData(pixels, 0, 0);

    return mask;
}


// ==========================================
// 6. 사진의 크기 및 이동 범위 계산
// ==========================================

function getPhotoSize() {

    const scale = Math.max(
        PHOTO_W / portrait.width,
        H / portrait.height
    ) * zoom;

    return {
        width: portrait.width * scale,
        height: portrait.height * scale
    };
}

function clampOffset() {

    offsetX = Math.max(-450, Math.min(450, offsetX));
    offsetY = Math.max(-450, Math.min(450, offsetY));

    positionX.value = offsetX;
    positionY.value = offsetY;
}


// ==========================================
// 7. 사진과 먹 번짐 마스크 합성
// ==========================================

function drawPortrait() {
    if (!portrait) return;

    if (!inkMask) {
        throw new Error("먹 번짐 마스크를 불러오지 못했습니다.");
    }

    clampOffset();
    const size = getPhotoSize();
    const x = (PHOTO_W - size.width) / 2 + offsetX;
    const y = (H - size.height) / 2 + offsetY;

    photoCtx.save();
    try {
        photoCtx.globalCompositeOperation = "source-over";
        photoCtx.clearRect(0, 0, PHOTO_W, H);
        photoCtx.drawImage(portrait, x, y, size.width, size.height);

        // 남색 보정 레이어: 사진 픽셀에만 적용 (투명 영역은 그대로).
        photoCtx.globalCompositeOperation = "source-atop";
        photoCtx.fillStyle = `rgba(23, 37, 58, ${blend * 0.72})`;
        photoCtx.fillRect(0, 0, PHOTO_W, H);

        // 원본 사진 사각형의 경계와 고정 먹 마스크를 순서대로 적용.
        photoCtx.globalCompositeOperation = "destination-in";
        const fx = Math.min(90, size.width / 2);
        const fy = Math.min(90, size.height / 2);
        for (const edge of [
            [x, 0, x + fx, 0],
            [x + size.width, 0, x + size.width - fx, 0],
            [0, y, 0, y + fy],
            [0, y + size.height, 0, y + size.height - fy]
        ]) {
            const gradient = photoCtx.createLinearGradient(...edge);
            gradient.addColorStop(0, "transparent");
            gradient.addColorStop(1, "white");
            photoCtx.fillStyle = gradient;
            photoCtx.fillRect(0, 0, PHOTO_W, H);
        }
        photoCtx.drawImage(inkMask, 0, 0);
    } finally {
        photoCtx.restore();
    }
    ctx.drawImage(photoCanvas, 0, 0);
}


// ==========================================
// 8. 세로쓰기 텍스트
// ==========================================

function drawVertical(
    text, x, centerY,
    maxSize, maxHeight,
    font = FONT
) {

    const chars = Array.from(text);

    if (chars.length === 0) return;

    const spacing = 0.84;

    const size = Math.min(
        maxSize,
        maxHeight / (
            1 + (chars.length - 1) * spacing
        )
    );

    // 전체 글자 배열의 높이 계산
    const totalHeight =
        size + (chars.length - 1) * size * spacing;

    // 중심 좌표를 기준으로 시작점 계산
    const startY =
        centerY - totalHeight / 2 + size / 2;

    ctx.font = `${size}px ${font}`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    chars.forEach((char, index) => {

        ctx.fillText(
            char,
            x,
            startY + index * size * spacing
        );
    });
}

// ==========================================
// 9. 전체 러닝폼 렌더링
// ==========================================

// 세로 열에 "가로 묶음"을 위에서 아래로 쌓는다. 묶음마다 글꼴을 따로 지정한다.
// tokens: [[글자, 글꼴], ...]
function drawVerticalTokens(tokens, x, centerY, size) {
    const spacing = 0.84;
    const totalHeight = size + (tokens.length - 1) * size * spacing;
    const startY = centerY - totalHeight / 2 + size / 2;

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    tokens.forEach(([text, font], index) => {
        ctx.font = `${size}px ${font}`;
        ctx.fillText(text, x, startY + index * size * spacing);
    });
}

function render() {
    try {
        renderFrame();
    } catch (error) {
        renderError = `화면 합성 오류: ${error.message}`;
        saveButton.disabled = true;
        statusText.textContent = renderError;
        console.error("화면 합성 실패", error);
    }
}

function renderFrame() {

    ctx.clearRect(0, 0, W, H);

    // 기본 배경

    ctx.fillStyle = "#18202c";
    ctx.fillRect(0, 0, W, H);


    // 기존 백영 산수화

    if (background) {

        drawCover(ctx, background, 0, 0, W, H);
    }

    // 배경 명도 낮추기

    ctx.fillStyle = "rgba(12,18,28,0.24)";
    ctx.fillRect(0, 0, W, H);


    // 인장 합성

    // 사진 합성에 실패해도 로고와 텍스트는 계속 그린다.
    renderError = "";
    try {
        drawPortrait();
    } catch (error) {
        renderError = `사진 합성 오류: ${error.message}`;
        console.error("사진 합성 실패", error);
    }

    // 백영 한자 로고를 인장 위에 출력

    if (logo) {

        ctx.save();

        ctx.globalAlpha = 0.78;

        const ratio = Math.min(
            320 / logo.width,
            650 / logo.height
        );

        ctx.drawImage(
            logo,
            18,
            24,
            logo.width * ratio,
            logo.height * ratio
        );

        ctx.restore();
    }

    // 오른쪽 정보 영역을 어둡게 처리

    const shade = ctx.createLinearGradient(
        820, 0, W, 0
    );

    shade.addColorStop(0, "rgba(13,17,24,0)");
    shade.addColorStop(1, "rgba(13,17,24,0.40)");

    ctx.fillStyle = shade;
    ctx.fillRect(820, 0, W - 820, H);


    // 우측 상단 벚꽃 장식: PNG에 함께 합성. 기존 달과 위치를 맞춘다.
    if (blossom) {
        ctx.save();
        ctx.globalAlpha = 0.78;
        const width = 500;
        ctx.drawImage(blossom, 1095, 0, width,
            width * blossom.height / blossom.width);
        ctx.restore();
    }

    // 세로 조판: 세 열의 중심을 하나로 맞춘다.
    const infoCenterY = 420;
    ctx.fillStyle = "#e4dfd4";

    drawVertical(
        nameInput.value.trim() || "성명",
        1045, infoCenterY, 155, 420, FONT
    );

    drawVertical(
        hanjaInput.value.trim() || "姓名",
        1190, infoCenterY, 52, 300, HANJA_FONT
    );

    const gender = genderInput.value || "男·女";
    const heightValue = Number(heightInput.value);
    const ageValue = Number(ageInput.value);
    const heightText = heightValue > 0 ? `${heightValue}cm` : "—";
    const ageText = ageValue > 0 ? String(ageValue) : "—";

    // 성별·신장·나이를 한 열에 쌓는다. 숫자는 가비아청연체.
    drawVerticalTokens([
        [gender, HANJA_FONT],
        ["·", HANJA_FONT],
        [heightText, FONT],
        ["·", HANJA_FONT],
        [`${ageText} 세`, FONT]
    ], 1300, infoCenterY, 39);

    // 한마디만 가로쓰기, 이름 아래 전용 영역에 배치.
    drawQuote(quoteInput?.value || "");

    updateStatus();
}

function drawQuote(text) {
    text = text.trim();
    if (!text) return;

    ctx.save();
    ctx.fillStyle = "#e4dfd4";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const maxWidth = 550;
    const maxHeight = 115;
    const centerY = 705;
    const content = `“${text}”`;
    let size = 32;
    let lines;
    let lineHeight;

    // 대사 영역 안에 들어가도록 자동 줄바꿈 및 크기 조정.
    do {
        ctx.font = `${size}px ${FONT}`;
        lineHeight = size * 1.3;
        lines = [];
        let line = "";
        for (const char of Array.from(content)) {
            if (char === "\n") {
                lines.push(line);
                line = "";
                continue;
            }
            if (line && ctx.measureText(line + char).width > maxWidth) {
                lines.push(line);
                line = char;
            } else {
                line += char;
            }
        }
        if (line) lines.push(line);
        if (lines.length * lineHeight <= maxHeight || size <= 10) break;
        size -= 1;
    } while (true);

    // 지나친 수동 줄바꿈이 있어도 다른 정보와 겹치지 않게 제한.
    const maxLines = Math.max(1, Math.floor(maxHeight / lineHeight));
    if (lines.length > maxLines) {
        lines = lines.slice(0, maxLines);
        lines[maxLines - 1] += "…";
    }

    const startY = centerY - (lines.length - 1) * lineHeight / 2;
    lines.forEach((value, index) => {
        ctx.fillText(value, 1260, startY + index * lineHeight, maxWidth);
    });
    ctx.restore();
}


// ==========================================
// 10. 제출 조건 검사
// ==========================================

function updateStatus() {

    const complete =
        nameInput.value.trim() &&
        hanjaInput.value.trim() &&
        genderInput.value &&
        Number(heightInput.value) > 0 &&
        Number(ageInput.value) > 0;

    saveButton.disabled = !(
        portrait &&
        !renderError &&
        !selectionLoading &&
        !selectionDirty &&
        validSize &&
        complete &&
        background &&
        logo &&
        inkMask &&
        fontReady
    );

    if (renderError) {

        statusText.textContent = renderError;

    } else if (fileError) {

        statusText.textContent = fileError;

    } else if (selectionLoading) {

        statusText.textContent = "인장 이미지를 불러오는 중입니다.";

    } else if (selectionDirty) {

        statusText.textContent = "원본 미리보기를 확인하고 러닝폼에 적용해 주십시오.";

    } else if (!portrait) {

        statusText.textContent =
            "인장 이미지를 선택해 주십시오.";

    } else if (!validSize) {

        statusText.textContent =
            "가로·세로 각각 700px 이상의 이미지가 필요합니다.";

    } else if (!background || !logo) {

        statusText.textContent =
            "배경 또는 로고 파일 경로를 확인해 주십시오.";

    } else if (!inkMask) {

        statusText.textContent = "먹 마스크 파일을 확인해 주십시오: assets/images/form/ink-mask-soft.png";

    } else if (!fontReady) {

        statusText.textContent =
            "청연체를 불러오지 못했습니다.";

    } else if (!complete) {

        statusText.textContent =
            "인물 정보를 모두 입력해 주십시오.";

    } else {

        statusText.textContent =
            "러닝폼을 저장할 수 있습니다.";
    }
}


// ==========================================
// 11. 이미지 업로드 이벤트
// ==========================================

// 선택한 파일은 원본 미리보기에만 표시합니다.
function releasePreview() {
    portraitPreview.removeAttribute("src");
    if (previewURL) URL.revokeObjectURL(previewURL);
    previewURL = null;
}

function resetPhotoPosition() {
    zoom = 1;
    offsetX = 0;
    offsetY = 0;
    zoomInput.value = 1;
    positionX.value = 0;
    positionY.value = 0;
}

portraitInput.addEventListener("change", async () => {
    const file = portraitInput.files[0];
    if (!file) return;
    const id = ++loadId;
    releasePreview();
    pendingPhoto = null;
    selectionLoading = true;
    selectionDirty = true;
    fileError = "";
    portraitPanel.hidden = false;
    portraitPreview.hidden = true;
    applyPortrait.disabled = true;
    portraitInfo.textContent = "이미지를 불러오는 중입니다.";
    portraitMessage.textContent = "";
    let url = null;
    try {
        render();
        url = URL.createObjectURL(file);
        const img = await loadImage(url);
        if (id !== loadId) return;
        pendingPhoto = img;
        previewURL = url;
        portraitPreview.src = url;
        portraitPreview.hidden = false;
        portraitInfo.textContent = `${file.name} · ${img.naturalWidth} × ${img.naturalHeight}px`;
        if (img.naturalWidth < 700 || img.naturalHeight < 700) {
            portraitMessage.textContent = "700 × 700px 미만: 미리보기는 가능하지만 PNG 저장은 제한됩니다.";
        }
        applyPortrait.disabled = false;
    } catch (error) {
        if (id !== loadId) return;
        fileError = "이미지를 불러올 수 없습니다. 다른 파일을 선택해 주십시오.";
        portraitInfo.textContent = fileError;
        console.error("인장 로드 실패", error);
    } finally {
        if (url && previewURL !== url) URL.revokeObjectURL(url);
        if (id === loadId) {
            selectionLoading = false;
            render();
        }
    }
});

// 변경: 파일 선택 창만 열고 취소하면 기존 사진을 유지합니다.
changePortrait.addEventListener("click", () => {
    portraitInput.value = "";
    portraitInput.click();
});

// 적용: 이때만 색보정 및 캔버스 합성을 실행합니다.
applyPortrait.addEventListener("click", () => {
    if (!pendingPhoto || selectionLoading) return;
    try {
        const graded = colorGrade(pendingPhoto);
        portrait = graded;
        validSize = pendingPhoto.naturalWidth >= 700 && pendingPhoto.naturalHeight >= 700;
        selectionDirty = false;
        fileError = "";
        resetPhotoPosition();
        applyPortrait.disabled = true;
        portraitMessage.textContent = validSize ? "러닝폼에 적용되었습니다." : "미리보기 적용 완료. 700 × 700px 미만은 저장할 수 없습니다.";
    } catch (error) {
        fileError = `사진 처리 오류: ${error.message}`;
        console.error("사진 처리 실패", error);
    }
    render();
});

// 삭제: 진행 중인 로드도 무효화하고 인장만 제거합니다.
deletePortrait.addEventListener("click", () => {
    ++loadId;
    releasePreview();
    pendingPhoto = null;
    portrait = null;
    validSize = false;
    selectionLoading = false;
    selectionDirty = false;
    dragging = false;
    activePointer = null;
    fileError = "";
    portraitInput.value = "";
    portraitPanel.hidden = true;
    portraitPreview.hidden = true;
    portraitInfo.textContent = "";
    portraitMessage.textContent = "";
    applyPortrait.disabled = true;
    resetPhotoPosition();
    render();
});


// ==========================================
// 12. 입력값 실시간 반영
// ==========================================

[
    nameInput,
    hanjaInput,
    genderInput,
    heightInput,
    ageInput

].forEach(input => {

    input.addEventListener("input", render);
});

// 한마디를 입력할 때 미리보기를 바로 갱신.
quoteInput?.addEventListener("input", render);

// Canvas는 웹폰트가 로딩된 뒤 다시 그려야 함.
document.fonts.addEventListener("loadingdone", render);

function refreshHanjaFont() {
    document.fonts.load('52px "Yuji Boku"',
        (hanjaInput.value.trim() || "姓名") + "男女一二三四五六七八九十零〇尺寸"
    ).then(render).catch(console.error);
}

hanjaInput.addEventListener("input", refreshHanjaFont);

zoomInput.addEventListener("input", () => {

    zoom = Number(zoomInput.value);

    render();
});

blendInput.addEventListener("input", () => {
    blend = Number(blendInput.value) / 100;
    blendValue.textContent = `${blendInput.value}%`;
    render();
});

positionX.addEventListener("input", () => {

    offsetX = Number(positionX.value);
    render();
});

positionY.addEventListener("input", () => {

    offsetY = Number(positionY.value);
    render();
});

resetPosition.addEventListener("click", () => {

    zoom = 1;
    offsetX = 0;
    offsetY = 0;

    zoomInput.value = 1;
    positionX.value = 0;
    positionY.value = 0;

    render();
});


// ==========================================
// 13. 사진 드래그 이동
// ==========================================

canvas.addEventListener("pointerdown", event => {
    if (!portrait || activePointer !== null || !event.isPrimary ||
        (event.pointerType === "mouse" && event.button !== 0)) return;

    const rect = canvas.getBoundingClientRect();
    const x = (event.clientX - rect.left) * W / rect.width;
    if (x > PHOTO_W) return;

    event.preventDefault();
    activePointer = event.pointerId;
    dragging = true;
    lastX = event.clientX;
    lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", event => {
    if (!dragging || event.pointerId !== activePointer) return;
    const rect = canvas.getBoundingClientRect();
    offsetX += (event.clientX - lastX) * W / rect.width;
    offsetY += (event.clientY - lastY) * canvas.height / rect.height;
    lastX = event.clientX;
    lastY = event.clientY;
    render();
});

function endDrag(event) {
    if (event.pointerId !== activePointer) return;
    dragging = false;
    activePointer = null;
}

canvas.addEventListener("pointerup", endDrag);
canvas.addEventListener("pointercancel", endDrag);
canvas.addEventListener("lostpointercapture", endDrag);


// ==========================================
// 14. PNG 이미지 저장
// ==========================================

saveButton.addEventListener("click", () => {

    if (saveButton.disabled) return;

    canvas.toBlob(blob => {

        if (!blob) {

            statusText.textContent =
                "이미지 저장에 실패했습니다.";

            return;
        }

        const link = document.createElement("a");

        const url = URL.createObjectURL(blob);

        const safeName = nameInput.value.trim()
            .replace(/[\\/:*?"<>|]/g, "_");

        link.download = `백영_${safeName}.png`;

        link.href = url;

        document.body.appendChild(link);

        link.click();

        link.remove();

        setTimeout(() => {

            URL.revokeObjectURL(url);

        }, 10000);

    }, "image/png");
});


// ==========================================
// 15. 최초 실행
// ==========================================


async function init() {

    const results = await Promise.allSettled([

        loadImage(
            "assets/images/decor/gold-landscape.webp"
        ),

        loadImage(
            "assets/images/world/흐르는_붓결의_백영_로고.png"
        ),

        document.fonts.load(
            '100px "GabiaCheongyeon"',
            "서희빈"
        ),

        // 새 먹 번짐 마스크 불러오기
        loadInkMask(),

        document.fonts.load('52px "Yuji Boku"',
            "姓名男女一二三四五六七八九十零〇尺寸"),

        loadImage("assets/images/form/blossom-overlay.png")

    ]);

    if (results[0].status === "fulfilled") {

        background = results[0].value;
    }

    if (results[1].status === "fulfilled") {

        logo = results[1].value;
    }

    fontReady =
        results[2].status === "fulfilled" &&
        results[2].value.length > 0;

    // 불러온 마스크 저장
    if (results[3].status === "fulfilled") {

        inkMask = results[3].value;

    } else {

        console.error(
            "먹 마스크 로드 실패",
            results[3].reason
        );
    }

    if (results[5].status === "fulfilled") {
        blossom = results[5].value;
    } else {
        console.warn("벚꽃 장식 로드 실패: 기본 러닝폼은 계속 사용 가능합니다.", results[5].reason);
    }

    render();
}


// ==========================================
// 한자 변환 기능
// ==========================================

const convertButton = document.getElementById("convert-hanja");
const candidates = document.getElementById("hanja-candidates");
const hanjaStatus = document.getElementById("hanja-status");

let hanjaDictionary = null;


// 한자 사전 불러오기

async function loadHanjaDictionary() {

    if (hanjaDictionary) return hanjaDictionary;

    const response = await fetch("assets/data/hanja.txt");

    if (!response.ok) {
        throw new Error("한자 사전 로드 실패");
    }

    const text = await response.text();

    const dictionary = new Map();

    for (const line of text.split(/\r?\n/)) {

        if (!line || line.startsWith("#")) continue;

        const [reading, hanja, meaning] = line.split(":");

        // 한 글자짜리 한자만 저장
        if (!reading || reading.length !== 1 ||
            !hanja || Array.from(hanja).length !== 1) {
            continue;
        }

        if (!dictionary.has(reading)) {
            dictionary.set(reading, []);
        }

        dictionary.get(reading).push({
            hanja,
            meaning
        });
    }

    hanjaDictionary = dictionary;

    return dictionary;
}


// 변환 버튼 클릭

convertButton.addEventListener("click", async () => {

    const name = nameInput.value.trim();

    if (!name || !/^[가-힣]+$/.test(name)) {

        hanjaStatus.textContent =
            "변환할 한글 성명을 입력해 주십시오.";

        return;
    }

    convertButton.disabled = true;

    hanjaStatus.textContent = "한자 사전 불러오는 중...";

    try {

        const dictionary = await loadHanjaDictionary();

        // 로딩 도중 성명이 변경된 경우
        if (nameInput.value.trim() !== name) {

            hanjaStatus.textContent =
                "성명이 변경되었습니다. 다시 변환해 주십시오.";

            return;
        }

        candidates.replaceChildren();

        const selects = [];

        for (const char of name) {

            const label = document.createElement("label");
            label.textContent = char;

            const select = document.createElement("select");

            select.add(new Option("한자 선택", ""));

            const entries = dictionary.get(char) || [];

            for (const entry of entries) {

                select.add(new Option(
                    `${entry.hanja} ${entry.meaning || ""}`,
                    entry.hanja
                ));
            }

            selects.push(select);

            select.addEventListener("change", () => {

                if (selects.every(item => item.value)) {

                    hanjaInput.value = selects
                        .map(item => item.value)
                        .join("");

                    render();
                    refreshHanjaFont();
                }
            });

            label.appendChild(select);
            candidates.appendChild(label);
        }

        hanjaStatus.textContent =
            "각 글자에 해당하는 한자를 선택해 주십시오.";

    } catch (error) {

        hanjaStatus.textContent =
            "사전을 불러오지 못했습니다. 직접 입력해 주십시오.";

        console.error(error);

    } finally {

        convertButton.disabled = false;
    }
});

nameInput.addEventListener("input", () => {

    candidates.replaceChildren();
    hanjaStatus.textContent = "";
});

// 모든 이벤트와 변수 선언이 준비된 뒤 최초 렌더링
init().catch(error => {
    statusText.textContent = `초기화 오류: ${error.message}`;
    console.error(error);
});
