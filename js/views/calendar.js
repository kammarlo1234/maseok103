// 📅 캘린더, 🏆 대항전, 수행평가 사진
import { S, isLeader, requestRender } from '../store.js';
import { $, esc, today, dday, ddayLabel, uid, isDate, safeImg, cldT, patch, clearFields, compressImage, atNoon, WEEKDAYS } from '../utils.js';
import { db, refs, runTransaction, uploadImage } from '../firebase.js';
import { openDialog, isOpen } from '../dialog.js';
import { icon } from '../icons.js';
import { cardHead, dlgHead, empty } from '../ui.js';

const byDate = (a, b) => a.date.localeCompare(b.date);
const photoCount = e => (Array.isArray(e.photos) ? e.photos.filter(p => safeImg(p?.url)).length : 0);

export const upcoming = days => S.events.filter(e => {
    const n = dday(e.date);
    return n >= 0 && n <= days;
}).sort(byDate);

// 일정 배열은 트랜잭션으로 고칩니다. 두 사람이 동시에 추가해도 한쪽이 사라지지 않아요.
async function mutateEvents(fn) {
    await runTransaction(db, async tx => {
        const snap = await tx.get(refs.state);
        const list = Array.isArray(snap.data()?.events) ? snap.data().events : [];
        tx.set(refs.state, { events: fn(list) }, { merge: true });
    });
}

// 일정 종류: 새 종류가 필요하면 여기와 style.css의 --exam 같은 색 변수만 더하면 돼요.
export const EVENT_TYPES = { assess: '수행평가', exam: '지필평가', match: '대항전' };
const typeClass = t => (t === 'match' ? ' is-match' : t === 'exam' ? ' is-exam' : '');

export function evRow(e, withDelete = false) {
    const assess = e.type === 'assess';
    const n = dday(e.date);
    const d = atNoon(e.date);
    const meta = [`${d.getMonth() + 1}/${d.getDate()}(${WEEKDAYS[d.getDay()]})`, EVENT_TYPES[e.type] || '', e.detail || ''].filter(Boolean).map(esc).join(' · ');
    const inner = `<span class="ev-dday${n === 0 ? ' is-today' : n < 0 ? ' is-past' : ''}">${ddayLabel(n)}</span>
        <span class="ev-text"><b>${esc(e.title)}</b><small>${meta}${assess && photoCount(e) ? ` · 사진 ${photoCount(e)}장` : ''}</small></span>
        ${assess ? `<span class="ev-go" aria-hidden="true">${icon('chev')}</span>` : ''}`;
    const main = assess
        ? `<button type="button" class="ev-main" data-action="openAssess" data-id="${esc(e.id)}">${inner}</button>`
        : `<div class="ev-main">${inner}</div>`;
    const del = withDelete && isLeader()
        ? `<button type="button" class="text-btn danger" data-action="delEvent" data-id="${esc(e.id)}">삭제</button>`
        : '';
    return `<div class="ev${typeClass(e.type)}">${main}${del}</div>`;
}

const eventForm = type => !isLeader() ? '' : `<section class="card">${cardHead(`<span class="h-ic">${icon('plus')}</span>일정 추가`)}
    <form class="form-grid" data-submit="addEvent">
        <select id="ev-type" aria-label="일정 종류" data-keep>${Object.entries(EVENT_TYPES).map(([k, label]) => `<option value="${k}" ${type === k ? 'selected' : ''}>${label}</option>`).join('')}</select>
        <input id="ev-date" type="date" value="${esc(S.sel)}" aria-label="날짜" data-keep>
        <input id="ev-title" class="span-2" maxlength="60" placeholder="제목 (예: 국어 발표)" aria-label="제목" data-keep>
        <input id="ev-detail" class="span-2" maxlength="120" placeholder="세부 내용 (시간·장소·준비물)" aria-label="세부 내용" data-keep>
        <button class="span-2">추가</button>
    </form></section>`;

export function calView(filter = 'all') {
    const evs = filter === 'all' ? S.events : S.events.filter(e => e.type === filter);
    const y = S.calY, m = S.calM;
    const first = new Date(y, m, 1).getDay();
    const days = new Date(y, m + 1, 0).getDate();
    const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
    const td = today();
    const map = new Map();
    for (const e of evs) {
        if (!e.date.startsWith(ym)) continue;
        if (!map.has(e.date)) map.set(e.date, []);
        map.get(e.date).push(e);
    }
    let cells = '<div class="cal-blank" aria-hidden="true"></div>'.repeat(first);
    for (let d = 1; d <= days; d++) {
        const s = `${ym}-${String(d).padStart(2, '0')}`;
        const list = map.get(s) || [];
        // 칸 안에는 점(휴대폰)이나 짧은 제목(큰 화면)만 보여 주고, 눌러서 아래 목록에서 자세히 봅니다.
        const chips = list.slice(0, 3).map(e => `<span class="chip${typeClass(e.type)}">${esc(e.title)}</span>`).join('')
            + (list.length > 3 ? `<span class="chip-more">+${list.length - 3}</span>` : '');
        const wd = (first + d - 1) % 7;
        const label = `${m + 1}월 ${d}일${list.length ? `, 일정 ${list.length}개` : ''}`;
        cells += `<button type="button" class="cal-cell${s === td ? ' is-today' : ''}${s === S.sel ? ' is-sel' : ''}${wd === 0 ? ' is-sun' : wd === 6 ? ' is-sat' : ''}" data-action="pick" data-date="${s}" aria-label="${label}" aria-pressed="${s === S.sel}"><span class="cal-num">${d}</span><span class="chips">${chips}</span></button>`;
    }
    const monthList = evs.filter(e => e.date.startsWith(ym)).sort(byDate);
    const sd = S.sel.split('-').map(Number);
    const selLabel = `${sd[1]}월 ${sd[2]}일 ${WEEKDAYS[new Date(sd[0], sd[1] - 1, sd[2]).getDay()]}요일`;
    const dayList = evs.filter(e => e.date === S.sel).sort(byDate);
    return `<div class="split">
        <section class="card cal-card">
            <div class="cal-head"><b>${y}년 ${m + 1}월</b><span class="cal-nav"><button type="button" class="icon-btn" data-action="calMove" data-d="-1" aria-label="이전 달">${icon('left')}</button><button type="button" class="icon-btn" data-action="calMove" data-d="1" aria-label="다음 달">${icon('chev')}</button></span></div>
            <div class="cal-grid">${[...WEEKDAYS].map((w, i) => `<div class="cal-w${i === 0 ? ' is-sun' : i === 6 ? ' is-sat' : ''}">${w}</div>`).join('')}${cells}</div>
            <p class="legend"><span class="legend-i"><i class="dot"></i>수행평가</span><span class="legend-i"><i class="dot is-exam"></i>지필평가</span><span class="legend-i"><i class="dot is-match"></i>대항전</span></p>
        </section>
        <div class="split-side">
            <section class="card">${cardHead(selLabel)}<div class="list">${dayList.map(e => evRow(e, true)).join('') || empty('이 날은 일정이 없어요.')}</div></section>
            ${eventForm(EVENT_TYPES[filter] ? filter : 'assess')}
        </div>
    </div>
    <section class="card">${cardHead(`${m + 1}월 전체 일정`, monthList.length ? `<span class="count">${monthList.length}개</span>` : '')}<div class="list">${monthList.map(e => evRow(e, true)).join('') || empty('이 달에는 일정이 없어요.')}</div></section>`;
}

export function matchView() {
    const list = S.events.filter(e => e.type === 'match').sort(byDate);
    const next = list.filter(e => dday(e.date) >= 0);
    const past = list.filter(e => dday(e.date) < 0).reverse();
    return `<section class="card">${cardHead(`<span class="h-ic">${icon('flag')}</span>다가오는 경기`)}<div class="list">${next.map(e => evRow(e, true)).join('') || empty('예정된 경기가 없어요.')}</div></section>
        ${eventForm('match')}
        <section class="card">${cardHead('지난 경기')}<div class="list">${past.map(e => evRow(e, true)).join('') || empty('지난 경기가 없어요.')}</div></section>`;
}

function pick(el) {
    S.sel = el.dataset.date;
    const f = $('#ev-date');
    if (f) {
        f.value = S.sel;
        f.dataset.dirty = '1';
    }
    requestRender();
}

function calMove(el) {
    let m = S.calM + Number(el.dataset.d);
    let y = S.calY;
    if (m < 0) { m = 11; y--; }
    if (m > 11) { m = 0; y++; }
    S.calM = m;
    S.calY = y;
    requestRender();
}

async function addEvent(form) {
    const picked = $('#ev-type')?.value;
    const type = Object.hasOwn(EVENT_TYPES, picked) ? picked : 'assess';
    const date = $('#ev-date')?.value;
    const title = ($('#ev-title')?.value || '').trim();
    const detail = ($('#ev-detail')?.value || '').trim();
    if (!isDate(date) || !title) return alert('날짜와 제목을 입력해 주세요.');
    const btn = form.querySelector('button');
    btn.disabled = true;
    try {
        await mutateEvents(list => [...list, { id: uid(), type, date, title, detail }]);
        S.sel = date;
        clearFields($('#ev-title'), $('#ev-detail'));
        requestRender();
    } catch (e) {
        alert(e.message || '일정을 저장하지 못했습니다.');
    } finally {
        btn.disabled = false;
    }
}

async function delEvent(el) {
    if (!isLeader() || !confirm('이 일정을 삭제할까요?')) return;
    const id = el.dataset.id;
    try {
        await mutateEvents(list => list.filter(e => e.id !== id));
    } catch (e) {
        alert(e.message || '일정을 삭제하지 못했습니다.');
    }
}

// ----- 수행평가 사진 -----
let assessId = null;
const canUploadAssess = () => ['pres', 'vice', 'dev'].includes(S.me?.role);   // 반장·부반장·개발자

function assessPhotosHtml(e) {
    const photos = (Array.isArray(e.photos) ? e.photos : []).filter(p => safeImg(p?.url));
    const grid = photos.map((p, i) => {
        const name = p.name || `사진 ${i + 1}`;
        return `<a class="photo-card" href="${esc(p.url)}" target="_blank" rel="noopener"><img src="${esc(cldT(p.url, 'w_400,h_300,c_fill,q_auto,f_auto'))}" alt="${esc(name)}" loading="lazy" decoding="async"><span>${esc(name)}</span></a>`;
    }).join('');
    return `<h3 class="sub-h">자료 사진 <span class="count">${photos.length}</span></h3>${grid ? `<div class="photo-grid">${grid}</div>` : empty('아직 등록된 사진이 없어요.')}`;
}

function openAssess(el) {
    const e = S.events.find(x => x.id === el.dataset.id && x.type === 'assess');
    if (!e) return;
    assessId = e.id;
    openDialog('assess-dlg', `<div class="panel">
        ${dlgHead('assess-dlg', esc(e.title), `${esc(e.date)} · 수행평가 · ${ddayLabel(dday(e.date))}`)}
        <p class="detail-box">${esc(e.detail || '등록된 세부 내용이 없어요.')}</p>
        <div id="assess-photos"></div>
        ${canUploadAssess() ? `<div class="upload-box"><h3 class="sub-h">사진 추가 <span class="m">반장·부반장·개발자</span></h3>
        <p class="m">JPG, PNG, WEBP · 자동으로 줄여서 올려요</p>
        <div class="row"><input id="assess-files" type="file" accept="image/jpeg,image/png,image/webp" multiple aria-label="올릴 사진 선택"><button type="button" data-action="uploadAssess" data-id="${esc(e.id)}">업로드</button></div>
        <p id="assess-status" class="m" aria-live="polite"></p></div>` : ''}
    </div>`, { onClose: () => { assessId = null; } });
    refreshAssess();
}

export function refreshAssess() {
    if (!assessId || !isOpen('assess-dlg')) return;
    const e = S.events.find(x => x.id === assessId);
    patch($('#assess-photos'), e ? assessPhotosHtml(e) : empty('이 일정은 삭제되었어요.'));
}

async function uploadAssess(el) {
    if (!canUploadAssess()) return alert('반장, 부반장, 개발자만 사진을 업로드할 수 있습니다.');
    const id = el.dataset.id;
    const input = $('#assess-files');
    const status = $('#assess-status');
    const files = [...(input?.files || [])];
    if (!files.length) return alert('업로드할 사진을 선택해 주세요.');
    if (files.some(f => !['image/jpeg', 'image/png', 'image/webp'].includes(f.type) || f.size > 25 * 1024 * 1024))
        return alert('25MB 이하의 JPG, PNG, WEBP 사진만 올릴 수 있습니다.');
    el.disabled = true;
    try {
        const added = [];
        for (const f of files) {
            status.textContent = `${f.name} 업로드 중...`;
            const out = await compressImage(f);
            if (out.size > 8 * 1024 * 1024) throw new Error(`${f.name}을(를) 8MB 이하로 줄이지 못했습니다.`);
            const r = await uploadImage(out, `maseok103/assessmentPhotos/${id}`);
            added.push({ ...r, name: f.name, uploadedBy: S.me.id, uploadedAt: new Date().toISOString() });
        }
        await mutateEvents(list => list.map(x => x.id === id
            ? { ...x, photos: [...(Array.isArray(x.photos) ? x.photos : []), ...added] }
            : x));
        input.value = '';
        status.textContent = `사진 ${added.length}장을 올렸어요.`;
    } catch (err) {
        console.error(err);
        status.textContent = '업로드에 실패했습니다.';
        alert(err.message || '사진을 업로드하지 못했습니다.');
    } finally {
        el.disabled = false;
    }
}

export const actions = { pick, calMove, addEvent, delEvent, openAssess, uploadAssess };
