// 화면 설정: 테마(시스템/라이트/다크)와 포인트 색 한 가지만 고릅니다.
// 설정은 이 기기(localStorage)에 저장돼요. index.html 맨 위 스크립트가 같은 값을 먼저 읽어서 깜빡임이 없습니다.
import { local } from './utils.js';
import { requestRender } from './store.js';

// 흰 글자를 올려도 읽히도록(명암비 4.5 이상) 조금 진하게 맞춘 색들이에요.
export const ACCENTS = [
    { id: 'blue', name: '파랑', hex: '#2f6fe4' },
    { id: 'ember', name: '로고 주황', hex: '#d63e08' },
    { id: 'teal', name: '청록', hex: '#0b7f88' },
    { id: 'green', name: '초록', hex: '#0b8a5f' },
    { id: 'purple', name: '보라', hex: '#7b4fc9' },
    { id: 'pink', name: '분홍', hex: '#d6336c' }
];
const UI_KEY = 'classSite_ui';
const BG = { light: '#f2f4f6', dark: '#101215' };

export const ui = local.get(UI_KEY, {}) || {};
// 예전 꾸미기 설정(배경 그라데이션·글자색·글꼴·효과)은 이제 쓰지 않아요.
['bg', 'ink', 'font', 'fx'].forEach(k => delete ui[k]);
local.remove('classSite_look');

export const accentOf = id => ACCENTS.find(a => a.id === id) || ACCENTS[0];
const isDark = () => ui.t === 'dark' || (ui.t !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);

export function applyUI() {
    const r = document.documentElement;
    if (ui.t === 'light' || ui.t === 'dark') r.dataset.theme = ui.t; else delete r.dataset.theme;
    const a = accentOf(ui.a);
    ui.hex = a.hex;
    r.style.setProperty('--accent', a.hex);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', BG[isDark() ? 'dark' : 'light']);
}

function save() {
    applyUI();                // ui.hex를 먼저 채우고
    local.set(UI_KEY, ui);    // 저장해야 다음 방문 때 index.html이 바로 씁니다
    requestRender();
}

export const themeActions = {
    setTheme: el => { ui.t = el.dataset.t; save(); },
    setAccent: el => { ui.a = accentOf(el.dataset.v).id; save(); }
};

matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', applyUI);
