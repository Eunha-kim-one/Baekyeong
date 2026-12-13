// 두 인물의 공개 정보. 실제 성명 및 프로필은 총괄 확인 후 작성.
const NPCS = [
    { id: '01', name: '조력자', hanja: '', role: '', intro: '', personality: '', other: '' },
    { id: '02', name: '조력자', hanja: '', role: '', intro: '', personality: '', other: '' }
];
const params = new URLSearchParams(location.search);
const localEdit = params.get('edit') === '1'; // 편의 모드일 뿐, 인증/권한이 아님
const assetRoot = 'assets/images/npc/';
function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
}
function portrait(npc, edit = false, linked = false) {
    const wrap = el('div','npc-portrait');
    const face = el('div','npc-face');
    const img = el('img'); img.alt = npc.name + ' 인장';
    img.addEventListener('error',()=>{img.hidden=true;});
    img.addEventListener('load',()=>{img.hidden=false;});
    img.src = assetRoot + 'mpc-' + npc.id + '.png'; face.append(img); wrap.append(face);
    const ring = el('img','npc-ring'); ring.src=assetRoot+'gold-ring.png'; ring.alt=''; ring.setAttribute('aria-hidden','true');wrap.append(ring);
    if (linked) {const link=el('a','npc-portrait-link');link.href='npc-profile.html?id='+npc.id;link.setAttribute('aria-label',npc.name+' 프로필 열람');wrap.append(link);}
    const tools=el('div');
    if (edit) {
        const input=el('input');input.type='file';input.accept='image/*';input.hidden=true;
        const add=el('button','npc-add','+');add.type='button';add.setAttribute('aria-label',npc.name+' 이미지 선택');
        const save=el('button','npc-export','배포용 이미지 저장');save.type='button';save.hidden=true;
        const status=el('p','npc-note');status.setAttribute('aria-live','polite');
        let pending=null;
        add.addEventListener('click',()=>input.click());
        input.addEventListener('change',async()=>{
            const file=input.files[0];if(!file)return;pending=null;save.hidden=true;
            try {
                const bitmap=await createImageBitmap(file);const canvas=document.createElement('canvas');canvas.width=canvas.height=800;
                const side=Math.min(bitmap.width,bitmap.height);
                canvas.getContext('2d').drawImage(bitmap,(bitmap.width-side)/2,(bitmap.height-side)/2,side,side,0,0,800,800);bitmap.close();
                const data=canvas.toDataURL('image/png');img.src=data;pending=data;save.hidden=false;status.textContent='미리보기 완료 · 아직 공개되지 않았습니다.';
            } catch (e) {status.textContent='이미지를 읽을 수 없습니다.';}
        });
        save.addEventListener('click',()=>{if(!pending)return;const a=el('a');a.href=pending;a.download='mpc-'+npc.id+'.png';a.click();status.textContent='저장한 파일을 assets/images/npc/에 넣고 Git으로 배포해 주세요.';});
        wrap.append(input,add);tools.append(save,status);
    }
    return {wrap,tools};
}
const grid=document.getElementById('npc-grid');
if(grid){
    document.getElementById('npc-edit-notice').hidden=!localEdit;
    for(const npc of NPCS){const card=el('article','npc-card');const p=portrait(npc,localEdit,true);card.append(p.wrap,el('h2','npc-name',npc.name));const link=el('a','npc-profile-link','인물 정보 열람 →');link.href='npc-profile.html?id='+npc.id;card.append(link,p.tools);grid.append(card);}
}
const detail=document.getElementById('npc-detail');
if(detail){
    const npc=NPCS.find(n=>n.id===params.get('id'));
    if(!npc){detail.append(el('p','npc-note','해당 조력자를 찾을 수 없습니다. 목록으로 돌아가 주세요.'));}
    else {document.title=npc.name+' | 조선기담 : 백영';const head=el('section','npc-detail-head');const info=el('div');info.append(el('h1','npc-name',npc.name));if(npc.hanja)info.append(el('p',null,npc.hanja));if(npc.role)info.append(el('p',null,npc.role));head.append(portrait(npc).wrap,info);detail.append(head);const body=el('article','npc-detail-body');for(const [key,label] of [['intro','소개'],['personality','성격'],['other','기타']]){if(npc[key])body.append(el('h2',null,label),el('p',null,npc[key]));}if(!body.children.length)body.append(el('p','npc-note','공개 프로필 준비 중입니다.'));detail.append(body);}
}
