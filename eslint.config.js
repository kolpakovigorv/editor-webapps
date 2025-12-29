const globals = require('globals');
const { defineConfig } = require('eslint/config');
const stylistic = require('@stylistic/eslint-plugin');

module.exports = defineConfig([{
    plugins: {
        '@stylistic': stylistic,
    },
    languageOptions: {
        globals: {
            ...globals.browser,
            ...globals.commonjs,
            ...globals.jest,
            ...globals.jquery,
            Asc: 'writable',
            AscCommonExcel: 'writable',
            AscCommon: 'writable',
            DE: 'writable',
            jest: 'readonly',
            expect: 'readonly',
            describe: 'readonly',
            it: 'readonly',
            require: 'readonly',
            window: 'readonly',
            console: 'readonly',
            afterEach: 'readonly',
            module: 'readonly',
            define: 'readonly',
            SSE: 'readonly',
            Common: 'readonly',
            Backbone: 'readonly',
            _: 'readonly',
        }
    }, 
    rules: {
        // Possible Errors
        // http://eslint.org/docs/rules/#possible-errors
        'eol-last': ['warn', 'always'], // Должна быть пустая строка в конце файла
        'for-direction': 'warn', // корректное направление в цикле for
        'no-debugger': 'warn', // запрет debugger в коде
        'no-dupe-args': 'warn', // запрет дублирования имен аргументов
        'no-dupe-keys': 'warn', // запрет дублирования ключей в объекте
        'no-duplicate-case': 'warn', // запрет одинаковых case в switch
        'no-empty-character-class': 'warn', // пустые классы в RegExp запрещены
        'no-ex-assign': 'warn', // запрет присваивания в catch параметр
        'no-extra-semi': 'warn', // лишние точки с запятой запрещены
        'no-func-assign': 'warn', // запрет переопределения объявленных функций
        'no-invalid-regexp': 'warn', // недопустимые регулярные выражения запрещены
        'no-irregular-whitespace': 'warn', // недопустимые пробелы запрещены
        'no-obj-calls': 'warn', // запрет вызова глобальных объектов как функций
        'no-unreachable': 'warn', // код после return/throw/break не достижим
        'no-unsafe-negation': 'warn', // небезопасная отрицательная проверка запрещена
        'no-proto': 'warn', // запрет __proto__
        'no-redeclare': 'warn', // запрет повторного объявления переменных
        'no-self-assign': 'warn', // запрет самоприсваивания
        'no-unused-labels': 'warn', // запрет неиспользуемых меток
        'no-useless-return': 'warn', // запрет лишних return без значения
        'no-delete-var': 'warn', // запрет delete для переменных
        // 'linebreak-style': ['warn', 'unix'], // стиль перевода строк: Unix (\n)
        'no-unused-vars': 'warn', // запрет неиспользуемых переменных
        'no-undef': 'warn', // запрет использования необъявленных переменных
        'no-param-reassign': 'warn', // запрет переназначения аргументов функции
        'no-const-assign': 'warn', // запрет присваивания константам
        '@stylistic/brace-style': 'warn', // фигурная скобка на той же строке
        '@stylistic/max-len': [ // максимальная длина строки
            'warn',
            {
                'code': 200, // пока так, иначе слишком много ошибок
                'ignoreComments': true,
                'ignoreUrls': true,
                'ignoreStrings': true,
            }
        ],
        'curly': ['warn', 'all'], // операторы блоков заключаются в фигурные скобки
        'no-nested-ternary': 'warn', // запрет вложенных тернарных операторов
        '@stylistic/indent': ['warn', 4], // отступы в 4 пробела
        'yoda': 'warn', // запрет условий в стиле Йоды (константа слева)
        'no-shadow': 'warn', // запрет затенения переменных внешней области видимости
        'no-magic-numbers': [ // запрет «магических чисел» в коде
            'warn',
            {
                ignore: [-1, 0, 0.5, 1, 2, 60, 100, 1000],
                ignoreArrayIndexes: true,
                ignoreDefaultValues: true,
                ignoreClassFieldInitialValues: true,
            }
        ],
    },
}]);
