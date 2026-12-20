// 내 정보 시트: 프로필, 화면 설정(테마·포인트 색), 특별 배너 켜기/끄기, 비밀번호, 로그아웃
import { S, RN } from '../store.js';
import { $, esc, patch } from '../utils.js';
import { openDialog, isOpen } from '../dialog.js';
import { bannersVisible } from './banners.js';
import { ACCENTS, ui, accentOf } from '../theme.js';
import { icon } from '../icons.js';
import { closeBtn, segs, avatar } from '../ui.js';

const swatches = () => {
    const cur = accentOf(ui.a).id;
    return `<div class="sw-row" role="group" aria-label="포인트 색">${ACCENTS.map(a =>
        `<button type="button" class="sw${cur === a.id ? ' on' : ''}" style="--c:${a.hex}" data-action="setAccent" data-v="${a.id}" data-key="accent-${a.id}" aria-label="${a.name}" title="${a.name}" aria-pressed="${cur === a.id}">${cur === a.id ? icon('check') : ''}</button>`).join('')}</div>`;
};

const bodyHtml = () => {
    const on = bannersVisible();
    return `<p class="group-label">화면</p>
    <div class="group">
        <div class="group-row col"><span class="row-label">${icon('sun')}테마</span>${segs([['system', '시스템'], ['light', '라이트'], ['dark', '다크']], ui.t || 'system', 'setTheme', '테마', 'data-t')}</div>
        <div class="group-row col"><span class="row-label">${icon('spark')}포인트 색 <small class="m">${esc(accentOf(ui.a).name)}</small></span>${swatches()}</div>
        <button type="button" class="group-row" data-action="toggleBanners" role="switch" aria-checked="${on}">
            <span class="row-label">${icon('mega')}특별 배너 보기</span><span class="switch${on ? ' on' : ''}" aria-hidden="true"><i></i></span>
        </button>
    </div>
    <p class="group-label">계정</p>
    <div class="group">
        <button type="button" class="group-row" data-action="openPassword"><span class="row-label">${icon('lock')}비밀번호 변경</span><span class="m">${icon('chev')}</span></button>
        <button type="button" class="group-row danger" data-action="logout"><span class="row-label">${icon('out')}로그아웃</span></button>
    </div>`;
};

export function openMe() {
    openDialog('me-dlg', `<div class="panel">
        <div class="panel-head profile-head">${avatar(S.me.name, 'lg')}<div><h2>${esc(S.me.name)}</h2><p class="m">${esc(RN[S.me.role] || '')}${S.me.duty ? ` · ${esc(S.me.duty)}` : ''}</p></div>${closeBtn('me-dlg')}</div>
        <div id="me-body"></div>
    </div>`);
    refreshMe();
}

export function refreshMe() {
    if (isOpen('me-dlg')) patch($('#me-body'), bodyHtml());
}

export const actions = { openMe };
