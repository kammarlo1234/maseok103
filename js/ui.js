// 여러 화면이 같이 쓰는 화면 조각 (제목, 닫기 버튼, 세그먼트, 빈 상태)
// 여기로 넘기는 글자는 부르는 쪽에서 이미 esc() 처리한 것이어야 해요.
import { icon } from './icons.js';
import { esc } from './utils.js';

/** 이름 첫 글자를 넣은 동그란 프로필 자리 (이름은 여기서 esc 처리해요) */
export const avatar = (name, cls = '') => `<span class="avatar${cls ? ' ' + cls : ''}" aria-hidden="true">${esc(String(name || '?').trim().charAt(0) || '?')}</span>`;

/** 탭 맨 위의 큰 제목. sub는 제목 위 작은 글씨, aside는 오른쪽에 붙는 버튼 등 */
export const pageHead = (title, sub = '', aside = '') => `<header class="page-head">
    <div class="page-head-text">${sub ? `<p class="page-sub">${sub}</p>` : ''}<h1 class="page-title">${title}</h1></div>${aside}
</header>`;

/** 카드 머리글: 왼쪽 제목, 오른쪽 보조 요소 */
export const cardHead = (title, extra = '') => `<div class="card-head"><h3>${title}</h3>${extra}</div>`;

/** 대화상자 오른쪽 위 닫기 버튼 */
export const closeBtn = id => `<button type="button" class="icon-btn" data-action="closeDialog" data-id="${id}" aria-label="닫기">${icon('x')}</button>`;

/** 대화상자 머리글 */
export const dlgHead = (id, title, sub = '') => `<div class="panel-head"><div><h2>${title}</h2>${sub ? `<p class="m">${sub}</p>` : ''}</div>${closeBtn(id)}</div>`;

/** 회색 트랙 위에 흰 알약이 움직이는 선택 줄. items = [[값, 이름], ...] */
export const segs = (items, cur, action, label, attr = 'data-v') => `<div class="segs" role="group" aria-label="${label}">${items.map(([k, name]) =>
    `<button type="button" class="${cur === k ? 'on' : ''}" data-action="${action}" ${attr}="${k}" aria-pressed="${cur === k}">${name}</button>`).join('')}</div>`;

/** 비어 있을 때 보여 주는 안내 */
export const empty = text => `<p class="empty">${text}</p>`;
