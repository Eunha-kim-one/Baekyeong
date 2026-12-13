import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-auth.js';
import { getFirestore, doc, getDocFromServer, runTransaction, serverTimestamp }
    from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-firestore.js';

// 1. Firebase 연결: 웹 앱 공개 설정값. 실제 수정 권한은 Security Rules에서 검사한다.
const firebaseConfig = {
    apiKey: 'AIzaSyBJd3QBzhXL3bM90oJxqZcTo6SyiSttgd4',
    authDomain: 'baekyeong-42b58.firebaseapp.com',
    projectId: 'baekyeong-42b58',
    storageBucket: 'baekyeong-42b58.firebasestorage.app',
    messagingSenderId: '1025866074425',
    appId: '1:1025866074425:web:fc2717ab3dac6ada7a80e8'
};
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });
const editMode = new URLSearchParams(location.search).get('edit') === '1';
const IDS = ['01', '02'];
const FIELDS = ['name', 'portrait', 'profileUrl'];
const MAX_PORTRAIT = 205000; // Rules의 210000자 제한보다 여유를 둔다.
const $ = id => document.getElementById(id);
const grid = $('npc-grid');
const authStatus = $('npc-auth-status');
const loadStatus = $('npc-load-status');
let adminUid = null;
let generation = 0;
let busyCount = 0;
const cards = new Map();
function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
}
function button(cls, text) {
    const node = el('button', cls, text);
    node.type = 'button';
    return node;
}
function validProfile(value) {
    if (!value || value.length > 2048) return '';
    try {
        const url = new URL(value);
        if (url.origin === 'https://docs.google.com' && !url.username && !url.password
            && url.pathname.startsWith('/document/d/') && url.pathname.length > '/document/d/'.length) {
            return url.href;
        }
    } catch (_) { /* 등록되지 않은 주소 */ }
    return '';
}
function validPortrait(value) {
    return typeof value === 'string' && value.length <= 210000 && /^data:image\/(webp|jpeg);base64,[A-Za-z0-9+/=]+$/.test(value);
}
function connectProfile(link, npc) {
    link.href = validProfile(npc.profileUrl);
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    link.setAttribute('aria-label', npc.name + ' 프로필 새 탭에서 열기');
}
function canEdit() { return !!adminUid && auth.currentUser?.uid === adminUid; }
function dirty() { return [...cards.values()].some(card => card.isDirty()); }
function confirmDiscard() { return !dirty() || confirm('저장하지 않은 수정 내용이 있습니다. 버리시겠습니까?'); }
function setBusy(delta) {
    busyCount += delta;
    $('npc-logout').disabled = $('npc-reload').disabled = busyCount > 0;
}
window.addEventListener('beforeunload', event => {
    if (dirty() || busyCount) { event.preventDefault(); event.returnValue = ''; }
});

// 2. 공개 조회: Rules에서 list를 금지하므로 지정된 두 문서만 직접 조회한다.
async function loadCards() {
    const ticket = ++generation;
    closeCrop();
    grid.replaceChildren();
    cards.clear();
    loadStatus.textContent = '조력자 정보를 불러오는 중입니다.';
    const results = await Promise.allSettled(IDS.map(id => getDocFromServer(doc(db, 'npcs', id))));
    if (ticket !== generation) return;
    let failed = false;
    results.forEach((result, index) => {
        const id = IDS[index];
        const ok = result.status === 'fulfilled' && result.value.exists();
        const data = ok ? result.value.data() : {};
        if (!ok) failed = true;
        const npc = { id, name: typeof data.name === 'string' && data.name ? data.name : `조력자 ${index + 1}`,
            portrait: typeof data.portrait === 'string' ? data.portrait : '',
            profileUrl: typeof data.profileUrl === 'string' ? data.profileUrl : '' };
        makeCard(npc, ok && canEdit());
    });
    loadStatus.textContent = failed ? '일부 인물 정보를 불러오지 못했습니다. 새로고침 후 다시 확인해 주세요.' : '';
}

// 3. 카드 생성: 일반 방문자에게는 기존 인장과 링크만 보여준다.
function makeCard(npc, editable) {
    let original = { ...npc };
    let pendingPortrait = npc.portrait;
    let saving = false;
    const card = el('article', 'npc-card');
    const wrap = el('div', 'npc-portrait');
    const face = el('div', 'npc-face');
    const img = el('img');
    img.hidden = true;
    img.addEventListener('error', () => { img.hidden = true; });
    img.addEventListener('load', () => { img.hidden = false; });
    face.append(img); wrap.append(face);
    const heading = el('h2', 'npc-name');
    const profile = el('div');
    card.append(wrap, heading, profile);
    grid.append(card);
    function showPortrait(value, name) {
        img.alt = name + ' 인장';
        img.hidden = true;
        if (validPortrait(value)) {
            if (img.getAttribute('src') === value && img.complete && img.naturalWidth) img.hidden = false;
            else img.src = value;
        } else img.removeAttribute('src');
    }
    function showPublished() {
        heading.textContent = original.name;
        showPortrait(original.portrait, original.name);
        wrap.querySelector('.npc-portrait-link')?.remove();
        profile.replaceChildren();
        if (validProfile(original.profileUrl)) {
            const link = el('a', 'hero-enter npc-profile-link', '인물 정보 열람  ›');
            connectProfile(link, original); profile.append(link);
            if (!editable) {
                const overlay = el('a', 'npc-portrait-link');
                connectProfile(overlay, original); wrap.append(overlay);
            }
        } else {
            const disabled = button('hero-enter npc-profile-link', '프로필 준비 중');
            disabled.disabled = true; profile.append(disabled);
        }
    }
    showPublished();
    if (!editable) return;

    const file = el('input'); file.type = 'file'; file.accept = 'image/*'; file.hidden = true;
    const add = button('npc-add', '+'); add.setAttribute('aria-label', npc.name + ' 이미지 선택');
    const remove = button('npc-remove', '×');
    remove.setAttribute('aria-label', npc.name + ' 이미지 제거');
    remove.title = '이미지 제거';
    remove.hidden = true;
    wrap.append(file, add, remove);
    const editor = el('fieldset', 'npc-editor');
    editor.append(el('legend', '', '총괄 편집'));
    const name = el('input'); name.type = 'text'; name.maxLength = 30; name.value = npc.name;
    const url = el('input'); url.type = 'url'; url.maxLength = 2048; url.value = npc.profileUrl;
    url.placeholder = 'https://docs.google.com/document/d/…';
    for (const [label, input] of [['인물 이름', name], ['공개용 Google Docs 주소', url]]) {
        const row = el('label', '', label); row.append(input); editor.append(row);
    }
    const actions = el('div', 'npc-actions');
    const reset = button('npc-export', '수정 취소');
    const save = button('npc-export', 'DB 저장');
    actions.append(reset, save); editor.append(actions);
    const status = el('p', 'npc-note'); status.setAttribute('role', 'status'); editor.append(status);
    card.append(editor);
    const isDirty = () => name.value !== original.name || url.value !== original.profileUrl || pendingPortrait !== original.portrait;
    function refreshControls() {
        save.disabled = saving || editor.disabled || !isDirty();
        remove.hidden = !pendingPortrait;
        remove.disabled = saving || editor.disabled || !canEdit();
    }
    cards.set(npc.id, { isDirty });
    refreshControls();
    for (const input of [name, url]) input.addEventListener('input', () => { refreshControls(); status.textContent = '아직 저장되지 않았습니다.'; });
    add.addEventListener('click', () => { if (!saving && canEdit()) { file.value = ''; file.click(); } });
    file.addEventListener('change', async () => {
        if (!file.files[0] || saving || !canEdit()) return;
        add.disabled = true; editor.disabled = true; refreshControls();
        const ticket = generation;
        try {
            await openCrop(file.files[0], value => {
                if (ticket !== generation || !canEdit()) return;
                pendingPortrait = value;
                showPortrait(value, name.value || original.name);
                status.textContent = '이미지 적용 완료 · DB 저장을 눌러야 공개됩니다.';
            }, () => { add.disabled = false; editor.disabled = false; refreshControls(); },
            () => ticket === generation && canEdit());
        } catch (error) {
            status.textContent = error.message || '이미지를 읽을 수 없습니다.';
            add.disabled = false; editor.disabled = false; refreshControls();
        }
    });
    remove.addEventListener('click', () => {
        if (saving || editor.disabled || !canEdit() || !pendingPortrait) return;
        pendingPortrait = ''; showPortrait('', name.value || original.name); refreshControls();
        add.focus();
        status.textContent = '이미지 제거 예정 · 아직 저장되지 않았습니다.';
    });
    reset.addEventListener('click', () => {
        name.value = original.name; url.value = original.profileUrl; pendingPortrait = original.portrait;
        showPublished(); refreshControls(); status.textContent = '수정을 취소했습니다.';
    });

    // 4. 저장: 인물별 트랜잭션. 편집을 시작한 뒤 다른 총괄이 수정했다면 덮어쓰지 않는다.
    save.addEventListener('click', async () => {
        if (!canEdit() || saving || !isDirty()) return;
        const uid = adminUid;
        const cleanName = name.value.trim();
        const rawUrl = url.value.trim();
        const cleanUrl = validProfile(rawUrl);
        if (!cleanName || cleanName.length > 30) { status.textContent = '인물 이름을 1~30자로 입력해 주세요.'; return; }
        if (rawUrl && (!cleanUrl || cleanUrl.length > 2048)) { status.textContent = '올바른 Google Docs 문서 주소를 입력해 주세요.'; return; }
        if (pendingPortrait && !validPortrait(pendingPortrait)) { status.textContent = '이미지를 다시 선택해 주세요.'; return; }
        const next = { name: cleanName, portrait: pendingPortrait, profileUrl: cleanUrl };
        saving = true; editor.disabled = true; add.disabled = true; refreshControls(); setBusy(1);
        status.textContent = '저장 중…';
        try {
            const ref = doc(db, 'npcs', npc.id);
            await runTransaction(db, async transaction => {
                if (!canEdit() || adminUid !== uid) throw new Error('관리자 인증 상태가 변경되었습니다.');
                const current = await transaction.get(ref);
                if (!current.exists()) throw new Error('조력자 문서가 없습니다.');
                const data = current.data();
                if (FIELDS.some(key => data[key] !== original[key])) {
                    throw new Error('다른 총괄이 먼저 수정했습니다. 새로 불러온 뒤 다시 편집해 주세요.');
                }
                transaction.update(ref, { ...next, updatedAt: serverTimestamp(), updatedBy: uid });
            });
            original = { id: npc.id, ...next };
            name.value = original.name; url.value = original.profileUrl; pendingPortrait = original.portrait;
            showPublished(); status.textContent = 'DB 저장 완료 · 공개 화면에 반영됩니다.';
        } catch (error) {
            console.error(error);
            status.textContent = error.code === 'permission-denied' ? '저장 거부: 관리자 권한과 Rules를 확인해 주세요.' : `저장 실패: ${error.message}`;
        } finally {
            saving = false; editor.disabled = false; add.disabled = false; setBusy(-1); refreshControls();
        }
    });
}

// 5. 이미지 크롭: 800×800 Canvas, 원형 미리보기, 드래그/확대, WebP 또는 JPEG 압축.
const dialog = $('npc-crop-dialog');
const canvas = $('npc-crop-canvas');
const ctx = canvas.getContext('2d');
const zoomInput = $('npc-crop-zoom');
let crop = null;
function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
function cropGeometry() {
    const { bitmap, zoom } = crop;
    const scale = 800 / Math.min(bitmap.width, bitmap.height) * zoom;
    const width = bitmap.width * scale, height = bitmap.height * scale;
    return { width, height, maxX: Math.max(0, (width - 800) / 2), maxY: Math.max(0, (height - 800) / 2) };
}
function drawCrop() {
    if (!crop) return;
    const g = cropGeometry();
    crop.x = clamp(crop.x, -g.maxX, g.maxX);
    crop.y = clamp(crop.y, -g.maxY, g.maxY);
    ctx.clearRect(0, 0, 800, 800);
    ctx.fillStyle = '#111722'; ctx.fillRect(0, 0, 800, 800);
    ctx.drawImage(crop.bitmap, (800 - g.width) / 2 + crop.x, (800 - g.height) / 2 + crop.y, g.width, g.height);
}
function closeCrop() {
    const current = crop; crop = null;
    if (dialog.open) dialog.close();
    if (current) { current.bitmap.close(); current.onClose(); }
}
async function openCrop(file, apply, onClose, stillValid) {
    if (file.size > 20 * 1024 * 1024) throw new Error('20MB 이하 이미지를 선택해 주세요.');
    const bitmap = await createImageBitmap(file);
    if (!stillValid()) { bitmap.close(); onClose(); return; }
    closeCrop();
    crop = { bitmap, apply, onClose, zoom: 1, x: 0, y: 0, pointer: null };
    zoomInput.value = '1'; $('npc-crop-status').textContent = '';
    try { drawCrop(); dialog.showModal(); } catch (error) { closeCrop(); throw error; }
}
zoomInput.addEventListener('input', () => {
    if (!crop) return;
    const zoom = Number(zoomInput.value), factor = zoom / crop.zoom;
    crop.x *= factor; crop.y *= factor; crop.zoom = zoom; drawCrop();
});
canvas.addEventListener('pointerdown', event => {
    if (!crop || crop.pointer !== null || event.button !== 0) return;
    crop.pointer = event.pointerId; crop.lastX = event.clientX; crop.lastY = event.clientY;
    canvas.setPointerCapture(event.pointerId);
});
canvas.addEventListener('pointermove', event => {
    if (!crop || crop.pointer !== event.pointerId) return;
    const rect = canvas.getBoundingClientRect();
    crop.x += (event.clientX - crop.lastX) * 800 / rect.width;
    crop.y += (event.clientY - crop.lastY) * 800 / rect.height;
    crop.lastX = event.clientX; crop.lastY = event.clientY; drawCrop();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(type, event => {
    if (crop?.pointer === event.pointerId) crop.pointer = null;
});
$('npc-crop-reset').addEventListener('click', () => {
    if (!crop) return;
    crop.zoom = 1; crop.x = crop.y = 0; zoomInput.value = '1'; drawCrop();
});
$('npc-crop-cancel').addEventListener('click', closeCrop);
dialog.addEventListener('cancel', event => { event.preventDefault(); closeCrop(); });
function compressPortrait() {
    // Base64 문자열 길이로 제한한다. 800px 우선, 필요하면 품질과 해상도를 내린다.
    for (const size of [800, 640, 480, 320]) {
        const output = document.createElement('canvas'); output.width = output.height = size;
        output.getContext('2d').drawImage(canvas, 0, 0, size, size);
        for (const quality of [0.92, 0.82, 0.72, 0.60, 0.45, 0.30]) {
            let data = output.toDataURL('image/webp', quality);
            if (!data.startsWith('data:image/webp;')) data = output.toDataURL('image/jpeg', quality);
            if (validPortrait(data) && data.length <= MAX_PORTRAIT) return data;
        }
    }
    throw new Error('이미지 압축에 실패했습니다. 다른 이미지를 선택해 주세요.');
}
$('npc-crop-apply').addEventListener('click', () => {
    if (!crop) return;
    try { const data = compressPortrait(); crop.apply(data); closeCrop(); }
    catch (error) { $('npc-crop-status').textContent = error.message; }
});

// 6. 로그인은 편집 URL에서만 표시한다. UID 문서 조회로 인가를 확인한다.
$('npc-admin').hidden = !editMode;
if (editMode) {
    $('npc-login').addEventListener('click', async () => {
        $('npc-login').disabled = true;
        try { await signInWithPopup(auth, provider); }
        catch (error) { authStatus.textContent = `로그인 실패: ${error.code || error.message}`; }
        finally { $('npc-login').disabled = false; }
    });
    $('npc-logout').addEventListener('click', async () => {
        if (busyCount || !confirmDiscard()) return;
        try { await signOut(auth); }
        catch (error) { authStatus.textContent = `로그아웃 실패: ${error.code || error.message}`; }
    });
    $('npc-reload').addEventListener('click', () => {
        if (!busyCount && confirmDiscard()) loadCards();
    });
    let authSequence = 0;
    onAuthStateChanged(auth, async user => {
        const sequence = ++authSequence;
        adminUid = null; ++generation; closeCrop(); grid.replaceChildren(); cards.clear();
        $('npc-login').hidden = !!user;
        $('npc-logout').hidden = !user;
        $('npc-reload').hidden = true;
        if (!user) authStatus.textContent = '총괄 Google 계정으로 로그인해 주세요.';
        else {
            authStatus.textContent = '관리자 권한 확인 중…';
            try {
                const snapshot = await getDocFromServer(doc(db, 'admins', user.uid));
                if (sequence !== authSequence) return;
                if (snapshot.exists()) {
                    adminUid = user.uid;
                    authStatus.textContent = `${user.displayName || '총괄'} · 관리자 편집 모드`;
                    $('npc-reload').hidden = false;
                } else authStatus.textContent = '관리자 권한이 없습니다. 일반 열람만 가능합니다.';
            } catch (error) {
                if (sequence !== authSequence) return;
                authStatus.textContent = `관리자 권한 확인 실패: ${error.code || error.message}`;
            }
        }
        if (sequence === authSequence) await loadCards();
    });
} else {
    // Firebase의 초기 인증 상태가 정리된 뒤 공개 문서를 읽는다.
    onAuthStateChanged(auth, () => loadCards());
}
