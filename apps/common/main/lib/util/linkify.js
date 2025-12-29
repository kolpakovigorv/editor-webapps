/**
 * Конвертирует текст, содержащий ссылки, в HTML с тегами <a>.
 * Поддерживает Markdown-ссылки, URL, домены без протокола и email.
 * Уже существующие <a>...</a> остаются без изменений.
 *
 * @param {string} input - Исходный текст
 * @param {Object} flags - Флаги для управления обработкой
 * @param {boolean} [flags.markdown=true] - Обрабатывать Markdown-ссылки [label](https://...)
 * @param {boolean} [flags.url=true] - Обрабатывать явные http(s) URL
 * @param {boolean} [flags.domain=true] - Обрабатывать домены без протокола
 * @param {boolean} [flags.email=true] - Обрабатывать email-адреса, превращая их в mailto-ссылки
 * @returns {string} HTML-текст с тегами <a>
 *
 * Правила:
 * - Завершающая пунктуация [.,!?):;] не входит в <a>, а остается в тексте после ссылки.
 * - Уже существующие <a>...</a> не меняются.
 */
function linkifyText(input, flags) {
    const _flags = flags || {};
    const markdown = _flags.markdown !== undefined ? _flags.markdown : true;
    const url = _flags.url !== undefined ? _flags.url : true;
    const domain = _flags.domain !== undefined ? _flags.domain : true;
    const email = _flags.email !== undefined ? _flags.email : true;

    const anchorTagRe = /<a\b[^>]*>[\s\S]*?<\/a>/gi;
    const emailPattern = /(?<email>[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})(?<trail>[.,!?):;]+)?/g;

    function escapeHtml(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function makeAnchor(text, href) {
        const safeText = escapeHtml(text);
        const safeHref = escapeHtml(href);
        return '<a href="' + safeHref + '">' + safeText + '</a>';
    }

    // Собираем паттерн по включённым типам
    function buildPattern() {
        const parts = [];
        if (markdown) {
            parts.push('\\[(?<label>[^\\]]+)\\]\\((?<href>(?:https?:\\/\\/|mailto:)[^\\s)]+)\\)(?<trail>[.,!?):;]+)?');
        }
        if (url) {
            parts.push('(?<autourl>https?:\\/\\/[^\\s<>()\\[\\]{},"\'`]+)(?<trail2>[.,!?):;]+)?');
        }
        if (domain) {
            parts.push('(?<domain>(?:www\\.)?(?:[a-zA-Z0-9-]+\\.)+[a-zA-Z]{2,}(?:\\/[^\\s<>()\\[\\]{},!?:;\'"` ]*)?)(?<trail3>[.,!?):;]+)?');
        }
        if (!parts.length) {
            return null;
        }
        return new RegExp(parts.join('|'), 'g');
    }

    function processWithPattern(text, pattern) {
        if (!pattern) {
            return text;
        }

        let out = '';
        let lastIndex = 0;
        let m;
        pattern.lastIndex = 0;

        while ((m = pattern.exec(text))) {
            const matchStart = m.index;
            const matchText = m[0];
            const g = m.groups || {};
            const label = g.label;
            const href = g.href;
            const trail = g.trail;
            const autourl = g.autourl;
            const trail2 = g.trail2;
            const dom = g.domain;
            const trail3 = g.trail3;

            if (matchStart > lastIndex) {
                out += text.slice(lastIndex, matchStart);
            }

            if (label && href) {
                const isMailto = href.toLowerCase().indexOf('mailto:') === 0;
                if (isMailto && !email) {
                    out += matchText;
                } else {
                    out += makeAnchor(label, href);
                    if (trail) {
                        const keep = trail.replace(/\)+/g, '');
                        if (keep) {
                            out += keep;
                        }
                    }
                }
            } else if (autourl) {
                out += makeAnchor(autourl, autourl);
                if (trail2) {
                    out += trail2;
                }
            } else if (dom) {
                const prevChar = matchStart > 0 ? text[matchStart - 1] : '';
                const prev3 = matchStart >= 3 ? text.slice(matchStart - 3, matchStart) : '';
                if (prevChar === '@' || prev3 === '://') {
                    out += matchText;
                } else {
                    const hrefFinal = dom.indexOf('http://') === 0 || dom.indexOf('https://') === 0 ? dom : 'https://' + dom;
                    out += makeAnchor(dom, hrefFinal);
                    if (trail3) {
                        out += trail3;
                    }
                }
            } else {
                out += matchText;
            }

            lastIndex = matchStart + matchText.length;
        }

        if (lastIndex < text.length) {
            out += text.slice(lastIndex);
        }

        return out;
    }

    function processOutsideAnchor(segment) {
        if (!segment) {
            return '';
        }

        // 1) Email-проход
        let afterEmail = '';
        if (email) {
            let lastIndex = 0;
            let em;
            emailPattern.lastIndex = 0;
            while ((em = emailPattern.exec(segment))) {
                const start = em.index;
                const emailText = (em.groups || {}).email;
                const trail = (em.groups || {}).trail;
                if (start > lastIndex) {
                    afterEmail += segment.slice(lastIndex, start);
                }
                afterEmail += makeAnchor(emailText, 'mailto:' + emailText);
                if (trail) {
                    afterEmail += trail;
                }
                lastIndex = start + em[0].length;
            }
            if (lastIndex < segment.length) {
                afterEmail += segment.slice(lastIndex);
            }
        } else {
            afterEmail = segment;
        }

        // 2) Если markdown выключен, защищаем конструкции [label](...) от внутр. URL-линковки
        const urlDomPattern = buildPattern();
        if (!markdown && urlDomPattern) {
            const mdProtect = /\[[^\]]+\]\([^\s)]+?\)/g;
            let out = '';
            let last = 0;
            let mm;
            mdProtect.lastIndex = 0;
            while ((mm = mdProtect.exec(afterEmail))) {
                const s = mm.index;
                if (s > last) {
                    out += processWithPattern(afterEmail.slice(last, s), urlDomPattern);
                }
                out += mm[0];
                last = s + mm[0].length;
            }
            if (last < afterEmail.length) {
                out += processWithPattern(afterEmail.slice(last), urlDomPattern);
            }
            return out;
        }

        // 3) Обычная обработка
        return processWithPattern(afterEmail, urlDomPattern);
    }

    let result = '';
    let last = 0;
    let m;
    anchorTagRe.lastIndex = 0;

    while ((m = anchorTagRe.exec(input))) {
        const start = m.index;
        const end = start + m[0].length;
        if (start > last) {
            result += processOutsideAnchor(input.slice(last, start));
        }
        result += m[0];
        last = end;
    }
    if (last < input.length) {
        result += processOutsideAnchor(input.slice(last));
    }

    return result;
}

// CommonJS экспорт для Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { linkifyText: linkifyText };
}

// AMD/RequireJS экспорт для браузера
if (typeof define === 'function' && define.amd) {
    define(function () {
        return { linkifyText: linkifyText };
    });
}
