const { linkifyText } = require('../../apps/common/main/lib/util/linkify.js');

describe('linkifyText', () => {
    describe('Markdown Links', () => {
        test('базовая', () => {
            const input = '[Example](https://example.com)';
            const expected = '<a href="https://example.com">Example</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('label = URL', () => {
            const input = '[https://example.com/path?x=1#y](https://example.com/path?x=1#y)';
            const expected = '<a href="https://example.com/path?x=1#y">https://example.com/path?x=1#y</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('label без протокола', () => {
            const input = '[www.example.com/docs](https://www.example.com/docs)';
            const expected = '<a href="https://www.example.com/docs">www.example.com/docs</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('запятая вне <a>', () => {
            const input = 'Посмотри [docs](https://example.com/docs), пожалуйста.';
            const expected = 'Посмотри <a href="https://example.com/docs">docs</a>, пожалуйста.';
            expect(linkifyText(input)).toBe(expected);
        });

        test('скобки в URL (ограничение парсинга)', () => {
            const input = 'Сервис [label](https://example.com/path_(v2)) работает';
            // Из-за упрощённого regex в href теряется завершающая ')'
            const expected = 'Сервис <a href="https://example.com/path_(v2">label</a> работает';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('URL Links', () => {
        test('http', () => {
            const input = 'Перейти: http://example.com';
            const expected = 'Перейти: <a href="http://example.com">http://example.com</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('c query и hash (экранирование &)', () => {
            const input = 'Смотри https://example.com/a/b?c=1&d=2#frag';
            const expected = 'Смотри <a href="https://example.com/a/b?c=1&amp;d=2#frag">https://example.com/a/b?c=1&amp;d=2#frag</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('в скобках с пунктуацией', () => {
            const input = '(https://example.com/page), ок?';
            const expected = '(<a href="https://example.com/page">https://example.com/page</a>), ок?';
            expect(linkifyText(input)).toBe(expected);
        });

        test('IP и порт', () => {
            const input = 'Тест https://127.0.0.1:8080/status';
            const expected = 'Тест <a href="https://127.0.0.1:8080/status">https://127.0.0.1:8080/status</a>';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('Domain Links', () => {
        test('простой', () => {
            const input = 'Открой example.org';
            const expected = 'Открой <a href="https://example.org">example.org</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('www + путь', () => {
            const input = 'Смотри www.example.com/path-to_page';
            const expected = 'Смотри <a href="https://www.example.com/path-to_page">www.example.com/path-to_page</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('запятая вне <a>', () => {
            const input = 'example.ru/docs, продолжим';
            const expected = '<a href="https://example.ru/docs">example.ru/docs</a>, продолжим';
            expect(linkifyText(input)).toBe(expected);
        });

        test('в скобках', () => {
            const input = '(example.net)';
            const expected = '(<a href="https://example.net">example.net</a>)';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('Email Links', () => {
        test('базовый', () => {
            const input = 'Напиши на test@example.com';
            const expected = 'Напиши на <a href="mailto:test@example.com">test@example.com</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('плюс и TLD2', () => {
            const input = 'Контакты: support+ru@example.co.uk.';
            const expected = 'Контакты: <a href="mailto:support+ru@example.co.uk">support+ru@example.co.uk</a>.';
            expect(linkifyText(input)).toBe(expected);
        });

        test('несколько', () => {
            const input = 'Два адреса: a.b-c@example.com и x_y.z@example.io';
            const expected = 'Два адреса: <a href="mailto:a.b-c@example.com">a.b-c@example.com</a> и <a href="mailto:x_y.z@example.io">x_y.z@example.io</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('поддомен + пунктуация', () => {
            const input = 'name@sub.example.com, спасибо';
            const expected = '<a href="mailto:name@sub.example.com">name@sub.example.com</a>, спасибо';
            expect(linkifyText(input)).toBe(expected);
        });

        test('негативный (@example.com)', () => {
            const input = 'Негативный: @example.com без имени пользователя';
            const expected = 'Негативный: @example.com без имени пользователя';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('Mixed Content', () => {
        test('email + domain', () => {
            const input = 'Почта test@example.com и сайт example.com рядом';
            const expected = 'Почта <a href="mailto:test@example.com">test@example.com</a> и сайт <a href="https://example.com">example.com</a> рядом';
            expect(linkifyText(input)).toBe(expected);
        });

        test('URL затем Markdown', () => {
            const input = 'Сначала https://example.com, затем [label](https://example.com)';
            const expected = 'Сначала <a href="https://example.com">https://example.com</a>, затем <a href="https://example.com">label</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('domain, URL, email + пунктуация', () => {
            const input = 'Микс: www.example.com, https://example.com/a, test@example.com!';
            const expected = 'Микс: <a href="https://www.example.com">www.example.com</a>, <a href="https://example.com/a">https://example.com/a</a>, <a href="mailto:test@example.com">test@example.com</a>!';
            expect(linkifyText(input)).toBe(expected);
        });

        test('без пробела после скобки', () => {
            const input = 'URL в тексте(https://example.com/path),и без пробела.';
            const expected = 'URL в тексте(<a href="https://example.com/path">https://example.com/path</a>),и без пробела.';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('Existing Anchor Tags', () => {
        test('Existing <a> + URL', () => {
            const input = 'Смотри <a href="https://kept.com">наш сайт</a> и https://example.com';
            const expected = 'Смотри <a href="https://kept.com">наш сайт</a> и <a href="https://example.com">https://example.com</a>';
            expect(linkifyText(input)).toBe(expected);
        });

        test('Existing <a> + Markdown + Domain + Email', () => {
            const input = '<a href="https://a.com">A</a>[B](https://b.com) www.c.com test@d.com';
            const expected = '<a href="https://a.com">A</a><a href="https://b.com">B</a> <a href="https://www.c.com">www.c.com</a> <a href="mailto:test@d.com">test@d.com</a>';
            expect(linkifyText(input)).toBe(expected);
        });
    });

    describe('Flags', () => {
        test('только URL', () => {
            const input = 'Только URL: https://only-url.com и example.org';
            const flags = { markdown: false, domain: false, url: true, email: true };
            const expected = 'Только URL: <a href="https://only-url.com">https://only-url.com</a> и example.org';
            expect(linkifyText(input, flags)).toBe(expected);
        });

        test('только домены', () => {
            const input = 'Только домены: www.only-domains.com и https://skip.me';
            const flags = { url: false, markdown: true, domain: true, email: true };
            const expected = 'Только домены: <a href="https://www.only-domains.com">www.only-domains.com</a> и https://skip.me';
            expect(linkifyText(input, flags)).toBe(expected);
        });

        test('email off', () => {
            const input = 'Email-офф: test@example.com и example.com';
            const flags = { email: false, markdown: true, url: true, domain: true };
            const expected = 'Email-офф: test@example.com и <a href="https://example.com">example.com</a>';
            expect(linkifyText(input, flags)).toBe(expected);
        });

        test('markdown off', () => {
            const input = 'Markdown-офф: [Ex](https://example.com) и https://ok.com';
            const flags = { markdown: false, url: true, domain: true, email: true };
            const expected = 'Markdown-офф: [Ex](https://example.com) и <a href="https://ok.com">https://ok.com</a>';
            expect(linkifyText(input, flags)).toBe(expected);
        });
    });

    describe('Edge Cases', () => {
        test('Quotes + comma', () => {
            const input = 'Кавычки: "https://example.com/index", ок';
            const expected = 'Кавычки: "<a href="https://example.com/index">https://example.com/index</a>", ок';
            expect(linkifyText(input)).toBe(expected);
        });

        test('Trailing ).', () => {
            const input = 'Косая пунктуация: https://example.com/path).';
            const expected = 'Косая пунктуация: <a href="https://example.com/path">https://example.com/path</a>).';
            expect(linkifyText(input)).toBe(expected);
        });

        test('@ перед доменом (не линковать)', () => {
            const input = 'Перед доменом символ @: @example.org — не домен, а часть никнейма';
            const expected = 'Перед доменом символ @: @example.org — не домен, а часть никнейма';
            expect(linkifyText(input)).toBe(expected);
        });

        test('URL в бэктиках', () => {
            const input = 'Код: `https://example.com` в бэктиках';
            const expected = 'Код: `<a href="https://example.com">https://example.com</a>` в бэктиках';
            expect(linkifyText(input)).toBe(expected);
        });
    });
});
