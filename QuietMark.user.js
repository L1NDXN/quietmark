// ==UserScript==
// @name         QuietMark
// @author       xolinden
// @namespace    quietmark.local
// @version      1.1.2
// @description  Personal keyword highlighting for Discord Web. Rules stay in your userscript manager.
// @description:ru Личная подсветка слов в Discord Web. Правила хранятся в менеджере скриптов.
// @license      LicenseRef-QuietMark-No-Sale-1.0
// @match        https://discord.com/channels/*
// @run-at       document-idle
// @grant        GM_getValue
// @grant        GM_setValue
// @grant        GM_registerMenuCommand
// @noframes
// ==/UserScript==

(() => {
'use strict';
let style;
function removeStyle() {
    style?.remove();
    style = null;
}
function addStyle(css) {
    style = document.createElement('style');
    style.textContent = css;
    document.head.append(style);
}

// Free to use, modify and share for free. No sales. Credit is optional.
// Использование, правки и бесплатное распространение разрешены. Продажа запрещена.
// License / Условия: https://github.com/L1NDXN/quietmark/blob/main/LICENSE
// Original project: QuietMark by Discord @xolinden · https://github.com/L1NDXN/quietmark
// Fixed project ID shared by all copies. Общая метка проекта, не идентификатор пользователя.
const PROJECT_ID = 'QM-30A01D56-2E67-430D';
const NAME = 'QuietMark';
const MESSAGE = '[id^="message-content-"]';
const PALETTE = ['#ffd166', '#65d6b5', '#93baff', '#ffa1bd'];
const isServer = () => /^\/channels\/\d+\/\d+(?:\/|$)/.test(location.pathname);
const key = i => PROJECT_ID + '-group-' + i;
// Add a locale by copying en with a new language code. Keep the keys unchanged.
// Чтобы добавить язык, скопируйте en под новым кодом и переведите только значения.
const LOCALES = {
    "en": {
        "name": "English",
        "author": "Created by @xolinden on Discord",
        "language": "Interface language",
        "auto": "Automatic",
        "examples": [
            "deadline",
            "meeting notes",
            "release",
            "help wanted"
        ],
        "limit": "Limit: 160 lines total, 96 characters per phrase.",
        "unsupported": "QuietMark needs CSS Custom Highlights.",
        "title": "Your keywords",
        "hint": "One phrase per line. Applies to all server channels, excluding direct messages. Rules are saved locally in plain text. Avoid secrets.",
        "whole": " Whole words only (plan skips planet)",
        "group": "Group ",
        "color": "Highlight color",
        "example": "example: ",
        "help": "Up to 160 lines total, 96 characters each. Clear all fields and save to pause highlighting.",
        "save": "Save changes",
        "dirty": "Unsaved changes",
        "failed": "Could not save settings.",
        "saved": "Saved locally.",
        "close": "Close",
        "menu": "QuietMark · Settings"
    },
    "ru": {
        "name": "Русский",
        "author": "Автор в Discord — @xolinden",
        "language": "Язык интерфейса",
        "auto": "Автоматически",
        "examples": [
            "срок сдачи",
            "итоги встречи",
            "обновление",
            "нужна помощь"
        ],
        "limit": "Лимит — 160 строк суммарно, 96 символов на фразу.",
        "unsupported": "Для QuietMark нужна поддержка CSS Custom Highlights.",
        "title": "Ваши ключевые слова",
        "hint": "Одна фраза на строку. Поиск работает на серверах, личные чаты исключены. Правила хранятся на устройстве открытым текстом. Не вводите секретные данные.",
        "whole": " Только целые слова («план» пропустит «планета»)",
        "group": "Группа ",
        "color": "Цвет подсветки",
        "example": "пример — ",
        "help": "До 160 строк суммарно, по 96 символов. Чтобы убрать подсветку, очистите поля и сохраните.",
        "save": "Сохранить изменения",
        "dirty": "Есть несохранённые изменения",
        "failed": "Не удалось сохранить настройки.",
        "saved": "Сохранено локально.",
        "close": "Закрыть",
        "menu": "QuietMark · Настройки"
    }
};
function languageCode(value) {
    return typeof value === 'string' && Object.hasOwn(LOCALES,value) ? value : 'auto';
}
function messages(language) {
    const preferred = languageCode(language);
    const detected = (document.documentElement.lang || globalThis.navigator?.language || 'en')
        .toLowerCase().split(/[-_]/)[0];
    const code = preferred === 'auto' ? (Object.hasOwn(LOCALES,detected) ? detected : 'en') : preferred;
    return {...LOCALES.en,...LOCALES[code],code};
}

// Only rules and presentation preferences belong in storage.
// Никогда не сохраняйте сообщения, адреса каналов или данные участников.
function options(raw = {}) {
    return {
        language: languageCode(raw?.language),
        whole: raw?.whole === true,
        groups: PALETTE.map((fallback, i) => {
            const g = raw?.groups?.[i];
            return {
                color: typeof g?.color === 'string' && /^#[0-9a-f]{6}$/i.test(g.color) ? g.color : fallback,
                words: typeof g?.words === 'string' ? g.words.slice(0, 4096) : ''
            };
        })
    };
}

// Compile once per save. Literal input keeps characters such as + and [ safe.
// Сначала длинные фразы. При совпадении правил приоритет у верхней группы.
function compile(config) {
    const rules = [];
    config.groups.forEach(({words}, group) => {
        for (const line of words.split('\n')) {
            const word = line.trim().replace(/\s+/gu, ' ');
            if (!word) continue;
            if (word.length > 96 || rules.length >= 160)
                throw new Error(messages(config.language).limit);
            rules.push({word, group});
        }
    });
    if (!rules.length) return null;
    rules.sort((a,b) => b.word.length - a.word.length);
    const alternatives = rules.map(({word}) =>
        '(' + word.replace(/[.*+?^$()|[\]\\]/g, '\\$&').replace(/ /g, '\\s+') + ')'
    ).join('|');
    const edge = '[\\p{L}\\p{M}\\p{N}_]';
    const regex = new RegExp((config.whole ? '(?<!' + edge + ')' : '') +
        '(?:' + alternatives + ')' + (config.whole ? '(?!' + edge + ')' : ''), 'giu');
    return function* matches(value) {
        for (const m of value.matchAll(regex)) {
            const index = m.findIndex((v,i) => i > 0 && v !== undefined) - 1;
            yield [m.index, m.index + m[0].length, rules[index].group];
        }
    };
}

class QuietMark {
    start() {
        this.running = true;
        this.config = options(GM_getValue('preferences', null));
        this.match = null;
        try { this.match = compile(this.config); }
        catch (error) { console.warn(NAME, error.message); }
        this.refresh();
    }
    stop() {
        this.running = false;
        this.match = null;
        this.clear();
    }
    onSwitch() {
        if (this.running) this.refresh();
    }
    clear() {
        this.observer?.disconnect();
        this.observer = null;
        cancelAnimationFrame(this.frame);
        this.frame = 0;
        this.queue?.clear();
        this.marks?.clear();
        this.layers?.forEach((layer, i) => {
            layer.clear();
            CSS.highlights.delete(key(i));
        });
        this.layers = null;
        removeStyle();
    }
    refresh() {
        this.clear();
        if (!this.running || !isServer()) return;
        if (!this.match) return;
        if (!globalThis.CSS?.highlights || typeof Highlight !== 'function') {
            console.warn(messages(this.config.language).unsupported);
            return;
        }
        this.queue = new Set();
        this.marks = new Map();
        this.layers = this.config.groups.map((g,i) => {
            const layer = new Highlight();
            CSS.highlights.set(key(i), layer);
            return layer;
        });
        addStyle(this.config.groups.map(({color},i) => {
            const [r,g,b] = color.slice(1).match(/../g).map(x => parseInt(x,16)/255)
                .map(x => x <= 0.04045 ? x/12.92 : ((x+0.055)/1.055)**2.4);
            const ink = 0.2126*r + 0.7152*g + 0.0722*b > 0.179 ? '#000' : '#fff';
            return '::highlight(' + key(i) + '){background-color:' + color + ';color:' + ink + '}';
        }).join('\n'));
        this.observer = new MutationObserver(records => this.changed(records));
        this.observer.observe(document.body, {childList:true, subtree:true, characterData:true, attributeFilter:['id']});
        document.querySelectorAll(MESSAGE).forEach(el => this.queue.add(el));
        this.schedule();
    }
    forget(el) {
        for (const [layer,range] of this.marks.get(el) || []) layer.delete(range);
        this.marks.delete(el);
    }
    changed(records) {
        if (!isServer()) return this.clear();
        for (const record of records) {
            // Сбрасываем подсветку при смене идентификатора сообщения.
            // Discord can reuse a row. Drop ranges before its new ID is rendered.
            if (record.type === 'attributes') {
                this.queue.delete(record.target);
                this.forget(record.target);
                if (record.target.matches(MESSAGE)) this.queue.add(record.target);
                continue;
            }
            const parent = record.target.nodeType === 1 ? record.target : record.target.parentElement;
            const row = parent?.closest(MESSAGE);
            if (row) this.queue.add(row);
            for (const node of record.removedNodes) {
                if (node.nodeType !== 1) continue;
                const drop = el => { this.queue.delete(el); this.forget(el); };
                drop(node);
                node.querySelectorAll(MESSAGE).forEach(drop);
            }
            for (const node of record.addedNodes) {
                if (node.nodeType !== 1) continue;
                if (node.matches(MESSAGE)) this.queue.add(node);
                node.querySelectorAll(MESSAGE).forEach(el => this.queue.add(el));
            }
        }
        this.schedule();
    }
    // Process edits in small batches. Не сканируем весь чат при каждой правке.
    schedule() {
        if (this.frame || !this.queue.size) return;
        this.frame = requestAnimationFrame(() => {
            this.frame = 0;
            if (!isServer()) return this.clear();
            const until = performance.now() + 4;
            for (const el of this.queue) {
                this.queue.delete(el);
                this.paint(el);
                if (performance.now() >= until) break;
            }
            this.schedule();
        });
    }
    paint(el) {
        this.forget(el);
        if (!el.isConnected || !el.matches(MESSAGE) || el.closest('[contenteditable="true"],[role="dialog"]')) return;
        // Ranges leave Discord's DOM intact. Не заменяем текст и не вставляем HTML.
        const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
        const ranges = [];
        for (let node; (node = walker.nextNode());) {
            if (node.parentElement.closest('pre,code,[aria-hidden="true"],[class*="spoiler" i]')) continue;
            for (const [from,to,group] of this.match(node.data)) {
                const range = new Range();
                range.setStart(node,from);
                range.setEnd(node,to);
                this.layers[group].add(range);
                ranges.push([this.layers[group],range]);
                if (ranges.length >= 100) break;
            }
            if (ranges.length >= 100) break;
        }
        if (ranges.length) this.marks.set(el,ranges);
    }
    getSettingsPanel(onLanguage = null) {
        const draft = options(GM_getValue('preferences', null));
        const root = document.createElement('div');
        root.style.cssText = 'display:grid;gap:14px;color:var(--text-normal,inherit);padding:12px';
        const add = (parent, tag, value = '') => {
            const el = document.createElement(tag);
            el.textContent = value;
            parent.append(el);
            return el;
        };
        const languageRow = add(root,'label');
        languageRow.style.cssText = 'display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap';
        const caption = add(languageRow,'span');
        const select = add(languageRow,'select');
        select.style.cssText = 'padding:7px 12px;border-radius:6px;color:inherit;background:var(--background-secondary,#24252a);border:1px solid #888';
        const auto = add(select,'option');
        auto.value = 'auto';
        for (const [code, locale] of Object.entries(LOCALES)) {
            const option = add(select,'option',locale.name);
            option.value = code;
            option.lang = code;
        }
        select.value = draft.language;
        const title = add(root,'strong');
        const hint = add(root,'p');
        const label = add(root,'label');
        const whole = add(label,'input');
        whole.type = 'checkbox';
        whole.checked = draft.whole;
        const wholeLabel = add(label,'span');
        const inputs = draft.groups.map((g,i) => {
            const row = add(root,'div');
            row.style.cssText = 'display:grid;grid-template-columns:52px 1fr;gap:10px;align-items:center';
            const color = add(row,'input');
            color.type = 'color';
            color.value = g.color;
            const field = add(row,'textarea');
            field.rows = 3;
            field.maxLength = 4096;
            field.value = g.words;
            field.spellcheck = false;
            field.style.cssText = 'box-sizing:border-box;width:100%;resize:vertical;padding:9px;border-radius:7px;background:var(--background-secondary,#24252a);color:var(--text-normal,#fff);border:1px solid #808080';
            return {field,color};
        });
        const help = add(root,'small');
        const credit = add(root,'small');
        credit.title = NAME + ' · ' + PROJECT_ID + ' · github.com/L1NDXN/quietmark';
        credit.style.cssText = 'opacity:0.82;text-align:center';
        const save = add(root,'button');
        save.type = 'button';
        save.style.cssText = 'background:#4654c9;color:white;border-radius:7px;padding:10px;cursor:pointer';
        const status = add(root,'div');
        status.setAttribute('role','status');
        // Change only labels so unsaved phrases and colors survive language switches.
        // Меняем только подписи, сохраняя введённые слова и цвета.
        let ui;
        function translate() {
            ui = messages(select.value);
            root.lang = ui.code;
            caption.textContent = ui.language;
            select.setAttribute('aria-label',ui.language);
            auto.textContent = ui.auto;
            title.textContent = ui.title;
            hint.textContent = ui.hint;
            wholeLabel.textContent = ui.whole;
            inputs.forEach(({color,field},i) => {
                const name = ui.group + (i + 1);
                color.title = ui.color + ' · ' + name;
                color.setAttribute('aria-label',color.title);
                field.setAttribute('aria-label',name);
                field.placeholder = name + ' · ' + ui.example + (ui.examples[i] ?? LOCALES.en.examples[i]);
            });
            help.textContent = ui.help;
            credit.textContent = ui.author;
            save.textContent = ui.save;
            if (typeof onLanguage === 'function') onLanguage(ui);
        }
        translate();
        select.onchange = () => { translate(); status.textContent = ui.dirty; };
        root.oninput = () => { status.textContent = ui.dirty; };
        save.onclick = () => {
            const next = options({language:select.value,whole:whole.checked,groups:inputs.map(({field,color}) =>
                ({words:field.value,color:color.value}))});
            let matcher;
            try { matcher = compile(next); } catch (err) { status.textContent = err.message; return; }
            try { GM_setValue('preferences',next); }
            catch { status.textContent = ui.failed; return; }
            this.config = next;
            if (this.running) {
                this.match = matcher;
                this.refresh();
            }
            status.textContent = ui.saved;
        };
        return root;
    }
};

const app = new QuietMark();
let dialog;
function openSettings() {
    if (dialog?.open) return;
    // Keep the editor separate from Discord's layout and keyboard shortcuts.
    // Закрытая тень изолирует оформление, но не заменяет шифрование.
    const host = document.createElement('div');
    const shadow = host.attachShadow({mode:'closed'});
    const box = document.createElement('dialog');
    dialog = box;
    box.style.cssText = 'color-scheme:dark;--text-normal:#f1f3fa;--background-secondary:#24252a;background:#191a21;color:#f1f3fa;font:15px/1.45 system-ui;width:min(480px,85vw);max-height:80vh;overflow:auto;border:1px solid #636578;border-radius:16px;padding:16px';
    box.setAttribute('aria-label',NAME);
    const header = document.createElement('header');
    header.style.cssText = 'display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-weight:700;font-size:19px';
    header.textContent = NAME;
    const close = document.createElement('button');
    close.style.cssText = 'cursor:pointer;border:1px solid #888;border-radius:6px;padding:6px 12px';
    close.onclick = () => box.close();
    header.append(close);
    box.append(header,app.getSettingsPanel(ui => {
        box.lang = ui.code;
        close.textContent = ui.close;
    }));
    for (const event of ['keydown','keyup','keypress','input','click'])
        box.addEventListener(event, e => e.stopPropagation());
    box.onclose = () => { host.remove(); if (dialog === box) dialog = null; };
    shadow.append(box);
    document.body.append(host);
    box.showModal();
}

// Watch navigation even while the highlighter is off. No access to page internals.
// При переходе из личного чата на сервер заново проверяем путь.
let path;
const navigation = new MutationObserver(checkRoute);
function checkRoute() {
    if (path === location.pathname) return;
    path = location.pathname;
    app.onSwitch();
}
function start() {
    path = location.pathname;
    app.start();
    navigation.observe(document.body, {childList:true, subtree:true});
}
// Manager menus are registered once per page load. Меню обновляется при перезагрузке вкладки.
GM_registerMenuCommand(messages(GM_getValue('preferences', null)?.language).menu,openSettings);
window.addEventListener('popstate',checkRoute);
window.addEventListener('pagehide',() => {
    navigation.disconnect();
    dialog?.close();
    app.stop();
    path = undefined;
});
window.addEventListener('pageshow',event => { if (event.persisted) start(); });
start();
})();
