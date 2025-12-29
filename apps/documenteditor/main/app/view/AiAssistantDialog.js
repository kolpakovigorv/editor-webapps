/* eslint-disable no-irregular-whitespace */
/**
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantDialogTemplate} AiAssistantDialogTemplate
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantDialogProps} AiAssistantDialogProps
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantDialogIcons} AiAssistantDialogIcons
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantMessageType} AiAssistantMessageType
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantMessage} AiAssistantMessage
 * @typedef {import('./AiAssistantDialog.types.js').AiTextStyles} AiTextStyles
 * @typedef {import('./AiAssistantDialog.types.js').AiLanguages} AiLanguages
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantDialogHandlerKey} AiAssistantDialogHandler
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantLastAction} AiAssistantLastAction
 * @typedef {import('./AiAssistantDialog.types.js').AiAssistantAPI} AiAssistantAPI
 * @typedef {import('./AiAssistantDialog.types.js').DocumentProcessingType} DocumentProcessingType
 * @typedef {import('./AiAssistantDialog.types.js').CorrectedTextWithExplanations} CorrectedTextWithExplanations
 */

if (window.Common === undefined) {
    window.Common = {};
}

const WIDTH = 700;
const WIDTH_XL = 960;
/** @type {AiAssistantDialogTemplate[]} */
const TEMPLATES = [
    'actions',
    'actionsForEmptyParapgraph',
    'loading',
    'error',
    'result',
    'resultForEmptyParapgraph',
    'spellCheckResult',
    'spellCheckWithExplanations',
    'spellCheckWithoutCorrections',
];
const NEW_LINE_SYMBOL_CLIENT = '\r';
const NEW_LINE_SYMBOL_SERVER = '\n';
const TAB_SYMBOL = '\t';

/**
 * Диалог Ассистента
 * @param {string} template - html шаблон
 * @param {AiAssistantDialogIcons} icons - объект с SVG-иконками
 * @param {AiAssistantAPI} AiAssistantAPI - класс для работы с API
 */
const aiAssistantDialog = (template, icons, AiAssistantAPI) => ({

    /**
     * API для работы с ИИ
     * @type {AiAssistantAPI}
     */
    api: undefined,

    /**
     * Объект с SVG-иконками
     * @type {AiAssistantDialogIcons}
     */
    icons: undefined,

    /**
     * Текущий параграф
     * @type {ApiParagraph}
     */
    selectedParagraph: null,

    /**
     * Следующий параграф
     * @type {ApiParagraph}
     */
    nextParagraph: null,

    /**
     * Исправленный текст
     */
    correctedText: '',

    /**
     * Чат с ИИ
     * @type {AiAssistantMessage[]}
     */
    chat: [],

    /**
     * Идентификатор задачи ИИ, по которой был получен исправленный текст
     */
    taskId: '',

    /**
     * Текущий шаблон
     * @type {AiAssistantDialogTemplate}
     */
    currentTemplate: null,

    /**
     * Отображение подробных исправлений
     */
    withExplanations: false,

    /**
     * Обьяснения для исправлений текущего параграфа
     * @type {Explanation[]}
     */
    explanations: [],

    /**
     * Индекс выбранного обьяснения
     */
    currentExplanationIndex: 0,

    /**
     * Доступные языки для перевода
     * @type {AiLanguages}
     */
    languages: undefined,

    /**
     * Доступные действия
     * @type {Map<AiAssistantDialogHandler, Function>}
     */
    handlers: undefined,
    
    /**
     * Последнее выполненное действие
     * @type {AiAssistantLastAction}
     */
    lastAction: undefined,

    options: {
        width: WIDTH,
        cls: 'modal-dlg',
        id: 'window-aiassistant',
        header: false,
    },

    initialize: function(options) {

        this.options = _.extend({}, this.options, { scope: this }, options);

        this.icons = icons;
        this.languages = Object.freeze({
            en: this.i18nEnglish,
            de: this.i18nGerman,
            fr: this.i18nFrench,
            it: this.i18nItalian,
            es: this.i18nSpanish,
            pt: this.i18nPortuguese,
        });

        /**
         * Доступные действия
         * @type {Map<AiAssistantDialogHandler, Function>}
         */
        this.handlers = new Map([
            ['check-spelling', this.checkParagraph],
            ['close', this.close],
            ['copy', this.copyToClipboard],
            ['copy-misspelled-paragraph', this.copyMisspelledParagraph],
            ['insert-after', this.insertAfter],
            ['next-explanation', () => this.selectExplanation(this.currentExplanationIndex + 1)],
            ['next-paragraph', this.continue],
            ['previous-explanation', () => this.selectExplanation(this.currentExplanationIndex - 1)],
            ['replace-misspelled-paragraph-and-continue', this.replaceMisspelledParagraphAndContinue],
            ['replace-misspelled-paragraph', this.replaceMisspelledParagraph],
            ['replace', this.replace],
            ['toggle-explanations', this.toggleExplanations],
            ['try-again', this.tryAgain],
            ['quick-augment-content', this.quickAugmentContent],
            ['quick-extract-theses', this.quickExtractTheses],
            ['quick-facts-only', this.quickFactsOnly],
            ['quick-rephrase', this.quickRephrase],
            ['quick-presentation-plan', this.quickPresentationPlan],
            ['quick-short-summary', this.quickShortSummary],
            ['quick-shorten-content', this.quickShortenContent],
            ['quick-style', this.quickStyle],
            ['quick-translate', this.quickTranslate],
            ['custom-request', this.customRequest],
            ['abort-request', this.abortRequest],
        ]);

        this.template = template;
        this.options.tpl = _.template(this.template)(this.options);

        const AiAssistantAPIServer = Common.Utils.InternalSettings.get('de-settings-ai-assistant-server');
        const AiAssistantAPIKey = Common.Utils.InternalSettings.get('de-settings-ai-assistant-key');

        this.api = new AiAssistantAPI(
            AiAssistantAPIServer,
            AiAssistantAPIKey,
            (text) => {
                this.progressiveLoading(text);
            }
        );

        Common.UI.Window.prototype.initialize.call(this, this.options);
    },

    /**
     * Связать кнопки с действиями
     * Указываем в атрибуте книпки data-action имя действия
     * Внутри функции добавляем обработчики на кнопки по имени действия
     */
    bindActionsToButtons: function() {
        const btns = document.querySelectorAll('[data-action]');
        for (let i = 0; i < btns.length; i++) {
            const btn = btns[i];
            const action = btn.getAttribute('data-action');
            if (this.handlers.has(action)) {
                const value = btn.getAttribute('data-action-value');
                if (value) {
                    btn.addEventListener('click', _.bind(this.handlers.get(action), this, value));
                } else {
                    btn.addEventListener('click', _.bind(this.handlers.get(action), this));
                }
            }
        }
    },

    render: function() {
        Common.UI.Window.prototype.render.call(this);

        // Исправляем дублирующиеся ID градиентов SVG во всех иконках
        const svgs = this.$window.find('svg');
        svgs.each((index, svgEl) => {
            const svg = $(svgEl);
            const defs = svg.find('defs');
            if (defs.length) {
                const gradients = defs.find('linearGradient');
                gradients.each((gradIndex, gradEl) => {
                    const gradient = $(gradEl);
                    const oldId = gradient.attr('id');
                    const newId = `${oldId}_${index}_${gradIndex}`;
                    gradient.attr('id', newId);

                    svg.find(`[stroke*="url(#${oldId})"]`).each((_, el) => {
                        const elem = $(el);
                        let stroke = elem.attr('stroke');
                        stroke = stroke.replace(`url(#${oldId})`, `url(#${newId})`);
                        elem.attr('stroke', stroke);
                    });
                    svg.find(`[fill*="url(#${oldId})"]`).each((_, el) => {
                        const elem = $(el);
                        let fill = elem.attr('fill');
                        fill = fill.replace(`url(#${oldId})`, `url(#${newId})`);
                        elem.attr('fill', fill);
                    });
                });
            }
        });

        const $window = $('#window-aiassistant');

        this.btnReplaceContinue = new Common.UI.Button({
            el: $('#aiassistant-btn-replace-continue'),
        });

        this.btnReplace = new Common.UI.Button({
            el: $('#aiassistant-btn-replace'),
        });

        this.btnContinue = new Common.UI.Button({
            el: $('#aiassistant-btn-continue'),
        });

        this.btnCopy = new Common.UI.Button({
            el: $('#aiassistant-btn-copy'),
            hint: this.i18nCopy,
        });

        this.btnNextParagraph = new Common.UI.Button({
            el: $('#aiassistant-btn-next-paragraph'),
        });

        this.btnToggleExplanationsSidebar = new Common.UI.Button({
            el: $('#aiassistant-btn-toggle-explanations-sidebar'),
            hint: this.i18nHideExplanations,
        });

        this.btnPrevious = new Common.UI.Button({
            el: $('#aiassistant-btn-previous'),
            hint: this.i18nPreviousExplanation,
        });

        this.btnNext = new Common.UI.Button({
            el: $('#aiassistant-btn-next'),
            hint: this.i18nNextExplanation,
        });

        this.btnCustomRequest = new Common.UI.Button({
            el: $('#custom-request'),
        });

        // Ко всем кнопкам 'Закрыть' привязываем обработчик закрытия диалога
        $window.find('.close').on('click', _.bind(() => this.close(), this));


        this.btnActionCheckSpelling = new Common.UI.Button({
            el: $('#aiassistant-btn-action-check-spelling'),
        });

        this.inputCustomRequest = new Common.UI.TextareaField({
            el: $('#aiassistant-query-textarea'),
            autoResize: true,
            placeHolder: this.i18nAskQuestion,
            autoFocus: true,
        });

        this.inputCustomRequest.on('keydown:before', (field, e) => {
            if (e.keyCode === Common.UI.Keys.RETURN) {
                this.customRequest(e);
                e.preventDefault();
            }
        });

        this.inputCustomRequest._input.on('input', _.bind(this.updateCustomRequestButtonState, this));

        this.updateCustomRequestButtonState();

        this.fastRequestButton = new DE.Views.DropdownMenuNested({
            el: this.$window.find('#fast-request-button')
        });
        this.fastRequestButton.on('ai-assistant-action', (e) => {
            const action = e.action;
            const value = e.value;
            if (value) {
                this.handlers.get(action).call(this, value);
            } else {
                this.handlers.get(action).call(this);
            }
        });

        // Фиксируем ширину левой части окна
        const mainEl = $window.find('#id-dlg-aiassistant-main')[0];
        mainEl.style.flex = `0 0 ${mainEl.offsetWidth}px`;

        // Инициализируем drag'n'drop на наших заголовках .header
        this.initHeader(true);

        this.bindActionsToButtons();

        $('#aiassistant-chat-container').on('click', '.message-ai__copy-button', (event) => {
            const button = event.currentTarget;
            const container = button.closest('.message-ai');
            const messageElement = container ? container.querySelector('.message-ai__text') : null;
            const innerHtml = messageElement ? messageElement.innerHTML.trim() : '';

            innerHtml && this.copyToClipboard(innerHtml);
        });
    },

    /**
     * @param {AiAssistantDialogProps} props
     */
    setSettings: function (props) {
        if (props) {
            this.asc_api = props.asc_api;
            this.chat = [];
            switch (props.action) {
                case 'assistant':
                    this.setSelectedParagraph(props.selectedParagraph, false);
                    if (props.selectedParagraph.GetText().replace(/\s/g, '').length < 2) {
                        this.setTemplate('actionsForEmptyParapgraph');
                    } else {
                        this.setTemplate('actions');
                    }
                    this.selectedParagraph.Select();
                    break;
                case 'checkText':
                    this.setSelectedParagraph(props.selectedParagraph, true);
                    this.checkParagraph();
                    break;
                case 'shortSummary':
                    this.setSelectedParagraph(props.selectedParagraph, false);
                    this.quickShortSummary();
                    break;
            }
        }
    },

    /**
     * Установить шаблон для окна ассистента
     * @param {AiAssistantDialogTemplate} template
     */
    setTemplate: function (template) {
        this.currentTemplate = template;
        // Если результат для пустого абзаца, то меняем шаблон на resultForEmptyParapgraph
        if (this.currentTemplate === 'result' && this.selectedParagraph.GetText().replace(/\s/g, '').length < 2) {
            this.currentTemplate = 'resultForEmptyParapgraph';
        }
        // Скрываем все шаблоны
        TEMPLATES.forEach(templateName => {
            const templateElements = $(`.ai-${templateName}`);
            if (templateElements.length) {
                // Скрываем все
                templateElements.each((_index, element)=> {
                    element.style.display = 'none';
                });
            }
        });
        // Показываем выбранные шаблоны
        TEMPLATES.forEach(templateName => {
            const templateElements = $(`.ai-${templateName}`);
            if (templateElements.length) {
                // Показываем выбранные
                templateElements.each((_index, element)=> {
                    if (this.currentTemplate === templateName) {
                        element.style.display = 'flex';
                    }
                });
            }
        });
        // Исправляем высоту окна
        $('#window-aiassistant').css('height', 'auto');

        this.updateChat(this.currentTemplate);
        this.setWidth(WIDTH);
        // Скрываем кнопку Следующий параграф, если такового нет
        this.nextParagraph ? this.btnNextParagraph.show() : this.btnNextParagraph.hide();
        // Дополнительные обработчики
        switch (this.currentTemplate) {
            case 'spellCheckResult':
                this.btnContinue.setDisabled(this.nextParagraph === null);
                this.btnReplace.setDisabled(false);
                this.btnReplaceContinue.setDisabled(false);
                this.showExplanations(false);
                break;
            case 'spellCheckWithExplanations':
                this.setWidth(WIDTH_XL);
                this.showExplanations(true);
                break;
            case 'spellCheckWithoutCorrections':
                break;
        }
    },

    /**
     * Запустить процесс проверки параграфа на ошибки
     */
    checkParagraph: function () {
        this._startOfAction({
            key: 'check-spelling',
        }, this.i18nActionCheckSpelling, this.i18nCheckText);

        /**
         * @type {AiAssistantAPI}
         */
        const api = this.api;
        const text = this._getContextForQuery();
        api.checkText(text)
            .then(result => {
                if (result.result.explanations.length === 0) {
                    this.addMessage({
                        type: 'aiNotification',
                        message: this.i18nResultWithoutCorrections,
                    });
                    this.setTemplate('spellCheckWithoutCorrections');
                } else {
                    this.correctedText = result.responseText;
                    this.explanations = result.result.explanations;
                    this.taskId = result.taskId;

                    $('#aiassistant-explanations-count').text(
                        Common.Utils.String.plural(
                            this.explanations.length,
                            {
                                'ru': ['исправление', 'исправления', 'исправлений'],
                                'en': ['correction', 'corrections', 'corrections']
                            }
                        )
                    );

                    let lastIndex = 0;
                    const htmlParts = [];
                    this.explanations.forEach((explanation, i) => {
                        htmlParts.push(this.correctedText.substring(lastIndex, explanation.startPosition));
                        const fragmentText = this.correctedText.substring(explanation.startPosition, explanation.endPosition);
                        htmlParts.push(`<span class="corrected-text-fragment" data-explanation-index="${i}">${fragmentText}</span>`);
                        lastIndex = explanation.endPosition;
                    });
                    htmlParts.push(this.correctedText.substring(lastIndex));
                    const highlightedHtml = htmlParts.join('').replaceAll(NEW_LINE_SYMBOL_SERVER, '<br>');
                    this.addMessage({
                        type: 'correctedTextMessage',
                        message: highlightedHtml,
                    });
                    if (this.withExplanations && this.explanations.length === 0) {
                        throw new Error('No explanations');
                    }
                    this.setTemplate('spellCheckResult');
                }
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });

    },

    /**
     * Получить объяснения для исправленного ранее текста
     * @param {string} taskId - id задачи, в который был исправлен текст
     */
    getExplanations: function (taskId) {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this.lastAction = this._createReactiveLastAction({
            key: 'get-explanations',
            value: taskId,
            isPending: true,
        });
        this.addMessage({
            type: 'loadingMessage',
            message: this.i18nLoadingCorrections,
        })
        this.setTemplate('loading');
        this.api.getExplanations(taskId)
            .then(response => {
                this.explanations = response.result.explanations;
                this.taskId = response.taskId;
                
                if (this.withExplanations && this.explanations.length === 0) {
                    throw new Error('No explanations');
                }

                $('#aiassistant-explanations-count').text(
                    Common.Utils.String.plural(
                        this.explanations.length,
                        {
                            'ru': ['исправление', 'исправления', 'исправлений'],
                            'en': ['correction', 'corrections', 'corrections']
                        }
                    )
                );

                this.setTemplate('spellCheckWithExplanations');
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });

    },

    /**
     * Перейти к проверке следующего параграфа
     */
    continue: function() {
        /** если false - значит мы в режиме проверки текста на ошибки, иначе - в режиме работы с ИИ */
        const isAiResult = this.currentTemplate === 'result' || this.currentTemplate === 'resultForEmptyParapgraph';
        if (this.nextParagraph !== null) {
            this.setSelectedParagraph(this.nextParagraph, !isAiResult);
            this.selectedParagraph.Select();
            this.chat = [];
            if (isAiResult) {
                if (this.selectedParagraph.GetText().replace(/\s/g, '').length < 2) {
                    this.setTemplate('actionsForEmptyParapgraph');
                } else {
                    this.setTemplate('actions');
                }
            } else {
                this.checkParagraph();
            }
        } else {
            this.close();
        }
    },

    /**
     * Устанавливает выделенный параграф и ищет следующий параграф
     * @param {ApiParagraph} selectedParagraph
     * @param {boolean} skipEmpty - Флаг указывает, будет ли пропущены следующие пустые параграфы
     */
    setSelectedParagraph: function(selectedParagraph, skipEmpty = true) {
        this.selectedParagraph = selectedParagraph;
        function getNextParagraph(currentParagraph, skipEmpty) {
            let nextParagraph = currentParagraph.GetNext();
            if (skipEmpty) {
                // Ищем следующий параграф, который содержит более двух не пробельных символов, либо доходим до конца документа (nextParagraph === null)
                while (!!nextParagraph && nextParagraph.GetText().replace(/\s/g, '').length < 2) {
                    nextParagraph = nextParagraph.GetNext();
                }
            }
            return nextParagraph;
        }
        this.nextParagraph = getNextParagraph(this.selectedParagraph, skipEmpty);
    },

    /**
     * Копировать исправленный параграф в буфер обмена с сохранением форматирования
     */
    copyMisspelledParagraph: function() {
        const paragraph = this.selectedParagraph;
        // Вставляем временный параграф после текущего
        const copiedParagraph = paragraph.InsertParagraph(paragraph.Copy(), "after", true);
        // Выделяем временный параграф для работы ReplaceTextSmart
        copiedParagraph.Select();
        // Заменяем в нем текст с сохранением форматирования
        this.asc_api.ReplaceTextSmart([this.correctedText], TAB_SYMBOL, NEW_LINE_SYMBOL_SERVER);
        // Заново выделяем, т.к. ReplaceTextSmart снимает выделение
        copiedParagraph.Select();
        // Копируем выделенный параграф в буфер обмена
        this.asc_api.Copy();
        // Удаляем временный параграф
        copiedParagraph.Delete();
        // Выделяем обратно исходный параграф
        paragraph.Select();
        // Обновляем документ
        this.asc_api.asc_updateDocument();
        // Возвращаем выделение
        paragraph.Select();
    },

    /**
     * Заменить текущий параграф на исправленный
     * @param {boolean} shouldClose - Флаг указывает, будет ли закрыт диалог после замены
     */
    replaceMisspelledParagraph: function(shouldClose = true) {
        const paragraph = this.selectedParagraph;
        // Выделяем параграф, т.к. ReplaceTextSmart работает только с выделенным текстом
        paragraph.Select();
        // Имитируем событие для исправления опечатки
        this.asc_api.asc_startAction(AscDFH.historydescription_Document_ReplaceMisspelledWord);
        // Заменяем текст с сохранением форматирования
        this.asc_api.ReplaceTextSmart([this.correctedText], TAB_SYMBOL, NEW_LINE_SYMBOL_SERVER);
        // Ставим курсор в конец параграфа
        this._moveCursorToEnd(paragraph);
        // Обновляем документ
        this.asc_api.asc_updateDocument();
        // Завершаем новую запись в истории
        this.asc_api.asc_finalizeAction();
        shouldClose && this.close();
    },

    /**
     * Заменить текущий параграф на исправленный и перейти к проверке следующего параграфа
     */
    replaceMisspelledParagraphAndContinue: function() {
        this.replaceMisspelledParagraph(false);
        this.continue();
    },

    /**
     * Копировать ответ ИИ в буфер обмена
     * @param {string} [textOrHtml] - Опциональный текст для копирования. По умолчанию используется последнее сообщение ИИ.
     */
    copyToClipboard: function(textOrHtml) {
        let textToCopy = this._getLastAiMessage();
        if (textOrHtml && typeof textOrHtml === "string") {
            textToCopy = textOrHtml;
        }
        if (!textToCopy) {
            return;
        }
        
        this._copyToClipboard(textToCopy);
    },
    

    /**
     * Заменить текущий параграф ответом ИИ
     */
    replace: function() {
        // Получаем последний ответ ИИ
        const lastAiMessage = this._getLastAiMessage();
        if (!lastAiMessage) {
            return;
        }
        // Стартуем новую запись в историю
        this.asc_api.asc_startAction(AscDFH.historydescription_Document_ReplaceSingle);

        if (this._isHTML(lastAiMessage)) {
            this.selectedParagraph.Select();
            this.asc_api.PasteContentFromHtml(lastAiMessage);
        } else {
            // Очищаем параграф и добавляем новый текст
            while (this.selectedParagraph.GetElementsCount() > 1) {
                if (this.selectedParagraph.Last().Delete) {
                    this.selectedParagraph.Last().Delete();
                } else {
                    // Если встречаются гиперссылки, у них нет метода Delete, поэтому удаляем элементы по индексу
                    this.selectedParagraph.RemoveElement(this.selectedParagraph.GetElementsCount() - 1);
                }
            }
            const lastRun = this.selectedParagraph.Last();
            lastRun.ClearContent();
            lastRun.AddText(lastAiMessage);
            // Устанавливаем курсор в конец параграфа
            lastRun.MoveCursorToPos(lastRun.GetText().length);
        }
        
        // Обновляем документ
        this.asc_api.asc_updateDocument();
        // Завершаем новую запись в истории
        this.asc_api.asc_finalizeAction();
    },

    /**
     * Вставить ответ ИИ ниже текущего параграфа
     */
    insertAfter: function() {
        // Получаем последний ответ ИИ
        const lastAiMessage = this._getLastAiMessage();
        if (!lastAiMessage) {
            return;
        }
        // Стартуем новую запись в историю
        this.asc_api.asc_startAction(AscDFH.historydescription_PasteNative);
        // Копируем текст или HTML в буфер обмена
        const run = this.selectedParagraph.GetElement(0).Copy();
        run.ClearContent();
        // Создаем параграф для вставки
        const paragraphToInsert = this.asc_api.CreateParagraph();
        paragraphToInsert.AddElement(run);
        paragraphToInsert.SetTextPr(this.selectedParagraph.GetTextPr());
        this.selectedParagraph.InsertParagraph(paragraphToInsert, "after", true);
        if (this._isHTML(lastAiMessage)) {
            paragraphToInsert.Select();
            this.asc_api.PasteContentFromHtml(lastAiMessage);
        } else {
            run.AddText(lastAiMessage);
        }
        this.asc_api.asc_updateDocument();
        // Завершаем новую запись в истории
        this.asc_api.asc_finalizeAction();
    },

    /**
     * Переключить отображение панели с исправлениями
     */
    toggleExplanations: function() {
        this.withExplanations = !this.withExplanations;
        this.setTemplate(this.withExplanations ? 'spellCheckWithExplanations' : 'spellCheckResult');
    },

    /**
     * Выделить исправление по его индексу
     * @param {number} index
     */
    selectExplanation: function(index) {
        // Проверяем, чтобы функция не вызывала сама себя бесконечно при клике
        if (this.isSelecting) {
            return;
        }
        this.isSelecting = true;

        const totalExplanations = this.explanations.length;
        if (totalExplanations > 0) {
            $('#aiassistant-explanations-progress').text(`${index + 1}/${totalExplanations}`);
        }

        this.currentExplanationIndex = index;
        this.btnPrevious.setDisabled(this.currentExplanationIndex === 0);
        this.btnNext.setDisabled(this.currentExplanationIndex === this.explanations.length - 1);

        // Визуально выделяем объяснение в списке на боковой панели
        const explanationsEl = $('#id-dlg-aiassistant-explanations-content')[0];
        explanationsEl.childNodes.forEach(node => node.classList.remove('selected'));
        explanationsEl.childNodes[index].classList.add('selected');

        const correctedFragmentEl = $(`#aiassistant-result-correctedText`)[0];
        if (!correctedFragmentEl) {
            this.isSelecting = false;
            return;
        }

        // Перестраиваем HTML исправленного текста с CSS-классами для выделения
        let lastIndex = 0;
        const htmlParts = [];

        // Проходим по всем объяснениям, чтобы создать текст с выделенными фрагментами
        this.explanations.forEach((explanation, i) => {
            // Добавляем обычный текст перед текущим фрагментом
            htmlParts.push(this.correctedText.substring(lastIndex, explanation.startPosition));

            const isSelected = i === index;
            const classes = ['corrected-text-fragment'];
            if (isSelected) {
                classes.push('selected-explanation');
            }

            const id = isSelected ? 'id="selected-text"' : '';
            // Добавляем data-атрибут с индексом для обработчика клика
            const dataAttr = `data-explanation-index="${i}"`;
            const fragmentText = this.correctedText.substring(explanation.startPosition, explanation.endPosition);

            // Добавляем стилизованный span для текущего фрагмента
            htmlParts.push(`<span ${id} ${dataAttr} class="${classes.join(' ')}">${fragmentText}</span>`);

            lastIndex = explanation.endPosition;
        });

        // Добавляем оставшийся текст после последнего фрагмента
        htmlParts.push(this.correctedText.substring(lastIndex));

        // Устанавливаем окончательный HTML, заменяя переводы строк на <br> теги
        correctedFragmentEl.innerHTML = htmlParts.join('').replaceAll(NEW_LINE_SYMBOL_SERVER, '<br>');

        // 🔥 Добавляем делегированный обработчик клика, если он еще не был добавлен
        if (!$(correctedFragmentEl).data('click-listener-attached')) {
            $(correctedFragmentEl).on('click', '.corrected-text-fragment', (event) => {
                const clickedIndex = parseInt($(event.currentTarget).data('explanation-index'), 10);

                // Вызываем selectExplanation только если кликнули по другому исправлению
                if (!isNaN(clickedIndex) && clickedIndex !== this.currentExplanationIndex) {
                    this.selectExplanation(clickedIndex);
                }
            });
            // Помечаем, что обработчик был добавлен, чтобы избежать дублирования
            $(correctedFragmentEl).data('click-listener-attached', true);
        }

        // Скроллим к выделенному объяснению
        setTimeout(() => {
            if (explanationsEl.childNodes[index]) {
                explanationsEl.childNodes[index].scrollIntoView();
            }
        });
        
        // Скроллим к выделенному фрагменту
        setTimeout(() => {
            const selectedTextEl = $('#selected-text')[0];
            if (selectedTextEl) {
                // Скроллим с опциями для улучшения UX
                selectedTextEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            }
        }, 100);

        // Снимаем флаг блокировки
        this.isSelecting = false;
    },
    
    /**
     * Скрыть/показать объяснения
     * @param {boolean} withExplanations
     */
    showExplanations: function(withExplanations) {
        const explanationsPanelEl = $('#id-dlg-aiassistant-explanations')[0];

        if (withExplanations) {
            explanationsPanelEl.classList.add("visible");
            // Если до этого объяснения не были получены, то запросим их ссылаясь на текущую задачу,
            // чтобы использовать текущий результат корректировки текста
            if (this.explanations.length === 0 || this.explanations[0].explanation.length === 0) {
                this.getExplanations(this.taskId);
            } else {
                const explanationsEl = $('#id-dlg-aiassistant-explanations-content')[0];
                explanationsEl.innerHTML = '';
                this.explanations.forEach(explanation => {
                    explanationsEl.innerHTML += `<div class="explanation-container">
                            <div class="explanation-corrected-fragment">
                                ${explanation.originalFragment}
                            </div>
                            <div class="explanation-explanation">
                                ${explanation.explanation}
                            </div>
                        </div>`;
                });
                explanationsEl.childNodes.forEach((node, index) => {
                    node.addEventListener('click', _.bind(() => this.selectExplanation(index), this));
                });

                const indexToSelect = this.initialExplanationIndex !== undefined ? this.initialExplanationIndex : 0;
                this.selectExplanation(indexToSelect);
                delete this.initialExplanationIndex;
            }
        } else {
            explanationsPanelEl.classList.remove("visible");
        }
    },

    /**
     * Получить html сообщения в чате
     * @param {AiAssistantMessage[]} messages
     */
    getChatHtml: function(messages) {
        if (!messages || messages.length === 0) {
            return '';
        }
        return messages.map(message => {
            switch (message.type) {
                case 'userMessage':
                    return `<div class="message-user bubble">${message.message}</div>`;
                case 'errorMessage':
                    return `<div class="message-error">
                        ${message.message || this.i18nErrorWhileSearching}
                    </div>`;
                case 'loadingMessage':
                    return `<div class="message-loading">
                        <span id="ai-progressive-result"></span>
                        <span class="loader" id="aiassistant-loading-message">${message.message || this.i18nCheckText}</span>
                    </div>`;
                case 'aiMessage':
                case 'aiNotification':
                    const messageHtml = this._isHTML(message.message) ? message.message : (message.message || '').replaceAll(NEW_LINE_SYMBOL_SERVER, '<br>');
                    return `
                        <div class="message-ai">
                            <div class="message-ai__text" id="${message.taskId}">
                                ${messageHtml}
                            </div>
                            <button type="button" class="btn large btn-secondary message-ai__copy-button">
                                ${icons.copyIcon}
                            </button>
                        </div>`;
                case 'correctedTextMessage':
                    return `<div id="aiassistant-result-correctedText" class="message-correctedText">
                        ${message.message}
                    </div>`;

            }
        }).join('');
    },

    /**
     * Добавить сообщение в чат
     * @param {AiAssistantMessage} message
     */
    addMessage: function(message) {
        this.chat.push(message);
    },

    /**
     *
     * @param {AiAssistantDialogTemplate} template
     */
    updateChat: function(template) {
        const chatEl = $('#aiassistant-chat-container')[0];
        if (!chatEl) {
            return;
        }

        const shouldRemoveLoadingMessage = template !== 'loading' && this.chat.length > 0;
        if (shouldRemoveLoadingMessage) {
            this.chat = this.chat.filter(message => message.type !== 'loadingMessage');
        }

        // Обновляем элемент с чатом
        chatEl.innerHTML = this.getChatHtml(this.chat);

        // Навешиваем обработчик на подсвеченные фрагменты текста
        if (template === 'spellCheckResult' || template === 'spellCheckWithExplanations') {
            $(chatEl).find('.corrected-text-fragment').on('click', (event) => {
                const clickedIndex = parseInt($(event.currentTarget).data('explanation-index'), 10);
                if (!isNaN(clickedIndex)) {
                    this.initialExplanationIndex = clickedIndex;
                    this.toggleExplanations();
                }
            });
        }

        // Скроллим к последнему сообщению
        if (chatEl.children.length && chatEl.style.display !== 'none') {
            setTimeout(() => chatEl.children[chatEl.children.length - 1].scrollIntoView({ behavior: 'smooth', block: "end", inline: "nearest"}), 10);
        }
    },

    /**
     * Обновляет текст загрузки
     * @param {string} text 
     */
    progressiveLoading: function(text) {
        const loadingMessageEl = $('#aiassistant-loading-message')[0];
        const progressiveMessageEl = $('#ai-progressive-result')[0];
        if (progressiveMessageEl && text) {
            const textHtml = this._isHTML(text) ? text : (text || '').replaceAll(NEW_LINE_SYMBOL_SERVER, '<br>');
            progressiveMessageEl.innerHTML = `${textHtml}<br>`;
            //scroll to loadingMessageEl
            loadingMessageEl.scrollIntoView({ block: 'nearest' });
        }
        
    },

    /**
     * Обработчик кнопки Попробовать ещё раз
     */
    tryAgain: function() {
        if (!this.lastAction) {
            return;
        }
        // Убираем 2 последних сообщения (ошибку и от пользователя)
        this.chat.splice(this.chat.length - 2, 2);
        // Запускаем действие заново
        if (this.lastAction.value) {
            // Прибивает контекст гвоздями, т.к. он теряется при вызове из template
            this.handlers.get(this.lastAction.key).call(this, this.lastAction.value);
        } else {
            this.handlers.get(this.lastAction.key).call(this);
        }
    },

    /**
     * Обработчик кнопки быстрого действия "Краткое содержание"
     */
    quickShortSummary: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-short-summary',
        }, this.i18nShortSummary);
        const text = this._getDocumentText();
        this.api.processDocument(text, 'summarize')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.taskId = result.taskId;
                this.setTemplate('result');

            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки быстрого действия "План презентации"
     */
    quickPresentationPlan: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-presentation-plan',
        }, this.i18nPresentationPlan);
        const text = this._getDocumentText();
        this.api.processDocument(text, 'presentation-plan')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.taskId = result.taskId;
                this.setTemplate('result');
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки быстрого действия "Выделить тезисы"
     * @deprecated
     */
    quickExtractTheses: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-extract-theses',
        }, this.i18nExtractTheses);
        const text = this._getDocumentText();
        this.api.processDocument(text, 'extract-theses')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.taskId = result.taskId;
                this.setTemplate('result');
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки быстрого действия "Только факты"
     */
    quickFactsOnly: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-facts-only',
        }, this.i18nFactsOnly);
        const text = this._getDocumentText();
        this.api.processDocument(text, 'facts-only')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.taskId = result.taskId;
                this.setTemplate('result');
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки перевода
     * @param {keyof AiLanguages} language - двухбуквенный код языка
     */
    quickTranslate: function(language) {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-translate',
            value: language,
        }, `${this.i18nTranslateTo} ${this.languages[language]}`);
        const text = this._getContextForQuery();

        this.api.translateText(text, "ru", language)
            .then(result => {

                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.taskId = result.taskId;
                this.setTemplate('result');

            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки Стиль
     * @param {keyof AiTextStyles} style - Желаемый стиль текста
     */
    quickStyle: function(style) {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        let styleTranlate = '';
        switch (style) {
            case 'style_formal':
                styleTranlate = this.i18nFormal;
                break;
            case 'style_casual':
                styleTranlate = this.i18nCasual;
                break;
            case 'style_creative':
                styleTranlate = this.i18nFairytale;
                break;
            default:
                return;
        }
        this._startOfAction({
            key: 'quick-style',
            value: style,
        }, `${styleTranlate} ${this.i18nStyle.toLowerCase()}`);
        const text = this._getContextForQuery();
        this.api.quickActions(text, style)
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.setTemplate('result');

            })
            .catch(error => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки Сократить
     */
    quickShortenContent: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-shorten-content',
        }, this.i18nShortenContent);
        const text = this._getContextForQuery();

        this.api.quickActions(text, 'shorten')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.setTemplate('result');

            })
            .catch(error => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки Дополнить
     */
    quickRephrase: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-rephrase',
        }, this.i18nRephrase);
        const text = this._getContextForQuery();

        this.api.quickActions(text, 'rephrase')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.setTemplate('result');

            })
            .catch(error => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки Дополнить
     */
    quickAugmentContent: function() {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        this._startOfAction({
            key: 'quick-augment-content',
        }, this.i18nAugmentContent);
        const text = this._getContextForQuery();

        this.api.quickActions(text, 'expand')
            .then(result => {
                this.addMessage({
                    type: 'aiMessage',
                    message: result.responseText,
                    taskId: result.taskId,
                });
                this.setTemplate('result');

            })
            .catch(error => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обработчик кнопки caбмита
     * @param {string} [request]
     */
    customRequest: function(request) {
        if (this.lastAction && this.lastAction.isPending) {
            return;
        }
        const isActionsForEmptyParapgraph = this.currentTemplate === 'actionsForEmptyParapgraph';
        const requestValue = (typeof request === "string" && request) || this.inputCustomRequest.value;
        const text = isActionsForEmptyParapgraph ? this._getDocumentText() : this._getContextForQuery();
        if(!requestValue) {
            return;
        }

        this._startOfAction({
            key: 'custom-request',
            value: requestValue,
        }, requestValue);

        this.inputCustomRequest.setValue('');
        this.api.textChat(requestValue, text)
            .then(response => {
                this.addMessage({
                    type: 'aiMessage',
                    message: response.responseText,
                    taskId: response.taskId,
                });
                this.setTemplate('result');
                this.updateCustomRequestButtonState();
            })
            .catch((error) => this._errorHandler(error))
            .finally(() => {
                this.lastAction.isPending = false;
            });
    },

    /**
     * Обновить состояние кнопки custom request в зависимости от наличия текста в поле ввода
     */
    updateCustomRequestButtonState: function() {
        const hasText = this.inputCustomRequest.getValue().trim().length > 0;
        this.btnCustomRequest.setDisabled(!hasText);
    },


    /**
     * Закрыть окно ассистента
     */
    close: function() {
        if (this.fastRequestButton) {
            this.fastRequestButton.remove();
        }
        // Отменяем все запросы к бэку
        this.api.abort();
        Common.UI.Window.prototype.close.call(this);
    },

    /**
     * Создает реактивный объект lastAction с отслеживанием isPending
     * @param {AiAssistantLastAction} lastAction
     * @returns {AiAssistantLastAction}
     */
    _createReactiveLastAction: function(lastAction) {
        const self = this;
        return new Proxy(lastAction, {
            set: function(target, property, value) {
                const oldValue = target[property];
                target[property] = value;
                
                // Отслеживаем изменения isPending
                if (property === 'isPending' && oldValue !== value && self.btnCustomRequest) {
                    if (value === true) {
                        $(self.btnCustomRequest.el).addClass('pending');
                        self.btnCustomRequest.setDisabled(false);
                    } else if (value === false) {
                        $(self.btnCustomRequest.el).removeClass('pending');
                        self.updateCustomRequestButtonState();
                    }
                }
                
                return true;
            }
        });
    },

    /**
     * Общая часть для всех действий
     * @param {string} userMessage 
     * @param {string} [loadingMessage] 
     * @param {AiAssistantLastAction} lastAction
     */
    _startOfAction: function(lastAction, userMessage, loadingMessage) {
        this.lastAction = this._createReactiveLastAction(lastAction);
        this.lastAction.isPending = true;
        this.correctedText = '';
        this.explanations = [];
        this.withExplanations = false;
        $('#aiassistant-explanations-count').text('');
        $('#aiassistant-explanations-progress').text('');

        this.addMessage({
            type: 'userMessage',
            message: userMessage,
        });
        this.addMessage({
            type: 'loadingMessage',
            message: loadingMessage || this.i18nProcessingRequest,
        });
        this.setTemplate('loading');
        const paragraph = this.selectedParagraph;
        paragraph.Select();
    },

    /**
     * Получить последнее сообщение от ИИ
     * @returns {string}
     */
    _getLastAiMessage: function() {
        const lastAiMessage = this.chat.filter(message => message.type === 'aiMessage').pop();
        return (lastAiMessage && lastAiMessage.message) || '';
    },

    /**
     * Получить текст контекста для запроса к ИИ
     * @returns {string}
     */
    _getContextForQuery: function() {
        const lastAiMessage = this._getLastAiMessage();
        return this._fixNewLines(lastAiMessage || this.selectedParagraph.GetText());
    },

    /**
     * Поместить курсор в конец параграфа
     * @param {ApiParagraph} paragraph
     */
    _moveCursorToEnd: function(paragraph) {
        const lastRun = paragraph.GetElement(paragraph.GetElementsCount() - 1);
        // Устанавливаем курсор в конец параграфа
        lastRun.MoveCursorToPos(lastRun.GetText().length);
    },

    /**
     * Обработчик ошибки
     * @param {Error} error
     */
    _errorHandler: function(error) {
        console.error(error);
        
        // Проверяем, является ли это 403 ошибкой (неверный API ключ)
        let errorMessage = this.i18nErrorWhileSearching;
        if (error.message && error.message.includes('HTTP error! status: 403')) {
            errorMessage += '<br>' + this.i18nErrorInvalidApiKey;
        }
        if (error.message && error.message.includes('Failed to fetch')) {
            errorMessage += '<br>' + this.i18nErrorFailedToFetch;
        }
        if (error.message && error.message.includes('The user aborted a request')) {
            errorMessage = this.i18nErrorRequestAborted;
        }
        
        this.chat.push({
            type: 'errorMessage',
            message: errorMessage,
        });
        this.setTemplate('error');
    },

    /**
     * Подготавлявает символы новой строки для отправки на сервер
     * @param {string} text
     * @returns {string}
     */
    _fixNewLines: function(text) {
        return `${text}`.replaceAll(NEW_LINE_SYMBOL_CLIENT, NEW_LINE_SYMBOL_SERVER);
    },

    /**
     * Получить текст документа
     * @returns {string} 
     */
    _getDocumentText: function() {
        const allParagraphs = this.asc_api.GetDocument().GetAllParagraphs();
        const text = allParagraphs.map(paragraph => paragraph.GetText()).join(NEW_LINE_SYMBOL_SERVER);
        return text.replaceAll(NEW_LINE_SYMBOL_CLIENT, NEW_LINE_SYMBOL_SERVER);
    },

    /**
     * Копировать HTML или текст в буфер обмена
     * @param {string} textOrHtml - текст или HTML
     */
    _copyToClipboard: async function(textOrHtml) {
        // Т.к. берём из html, то нужно заменить обратно <br> на \n
        const cleanedFromBr = textOrHtml.replaceAll('<br>', NEW_LINE_SYMBOL_SERVER);

        // Если очищенный текст все ещё содержит html теги, то копируем как html, иначе как простой текст
        const isHtml = this._isHTML(textOrHtml);
        try {
            if (navigator.clipboard && window.ClipboardItem) {
                const clipboardItem = isHtml ? new ClipboardItem({ 
                    'text/html': new Blob([textOrHtml], { type: 'text/html' }),
                }) : new ClipboardItem({ 
                    'text/plain': new Blob([cleanedFromBr], { type: 'text/plain' })
                });
                await navigator.clipboard.write([clipboardItem]);
            }
        } catch (err) {
            console.error('Не удалось скопировать:', err);
        }
    },

    /**
     * Проверить, является ли строка HTML
     * @param {string} textOrHtml
     * @returns {boolean}
     */
    _isHTML: function(textOrHtml) {
        // Т.к. берём из html, то нужно заменить обратно <br> на \n
        const cleanedFromBr = textOrHtml.replaceAll('<br>', NEW_LINE_SYMBOL_SERVER);
        const doc = new DOMParser().parseFromString(cleanedFromBr, "text/html");
        return Array.from(doc.body.childNodes).some(node => node.nodeType === 1);
    },

    abortRequest: function() {
        this.api.abort();
    },

    i18nActionCheckSpelling: "Check spelling",
    i18nAskQuestion: "Ask a question to the AI assistant",
    i18nAssistant: "R7-Assistant",
    i18nAugmentContent: "Augment",
    i18nCancel: "Cancel",
    i18nCasual: "Casual",
    i18nCheckNextParagraph: "Check the next paragraph",
    i18nCheckText: "We are looking for and correcting errors...",
    i18nContinue: "Continue",
    i18nCopy: "Copy text to clipboard",
    i18nCorrections: "Corrections",
    i18nEnglish: "English",
    i18nErrorInvalidApiKey: "Invalid API key specified. Please check the R7 Assistant connection settings on the File - Advanced Settings tab.",
    i18nErrorFailedToFetch: "1. Please check your internet connection.<br>2. Make sure the R7-Assistant server is specified correctly (File - Advanced Settings).",
    i18nErrorWhileSearching: "😕 Something went wrong...",
    i18nErrorRequestAborted: "The request was aborted by the user.",
    i18nExtractTheses: "Extract theses",
    i18nPresentationPlan: "Presentation plan",
    i18nFactsOnly: "Facts only",
    i18nFairytale: "Fairytale",
    i18nFormal: "Business",
    i18nFrench: "French",
    i18nGerman: "German",
    i18nHideExplanations: "Hide corrections",
    i18nInsert: "Insert",
    i18nInsertAfter: "Insert after",
    i18nItalian: "Italian",
    i18nLoadingCorrections: "Loading corrections...",
    i18nNextExplanation: "Next correction",
    i18nNextParagraph: "Next paragraph",
    i18nNotification: "AI generated text may contain inaccuracies.",
    i18nPortuguese: "Portuguese",
    i18nPreviousExplanation: "Previous correction",
    i18nProcessingRequest: "Processing request...",
    i18nR7Assistant: "R7 Assistant",
    i18nRephrase: "Rephrase",
    i18nReplace: "Replace",
    i18nReplaceAndContinue: "Replace and continue",
    i18nResultTitle: "Result with edits",
    i18nResultWithoutCorrections: "Excellent, no errors found 👍",
    i18nShortenContent: "Shorten",
    i18nShortSummary: "Short summary",
    i18nSpanish: "Spanish",
    i18nStyle: "Style",
    i18nStyleChange: "Change style",
    i18nStyleFormal: "Business style",
    i18nTextAiAssistantCheckText: "Check for errors",
    i18nTranslate: "Translate",
    i18nTranslateTo: "Translate to",
    i18nTranslateToEnglish: "Translate to English",
    i18nTryAgain: "Try again",
    i18nWelcome: "Please write what you want to do with the document and I will try to help you! 👻",
});

define([
    'text!documenteditor/main/app/template/AiAssistantDialog.template',
    'documenteditor/main/app/template/AiAssistantDialog.icons.js',
    'documenteditor/main/app/view/AiAssistantDialog.api.js',
    'documenteditor/main/app/view/DropdownMenuNested.js',
    'common/main/lib/component/InputField',
    'common/main/lib/component/Window'
],
function (template, icons, AiAssistantAPI) {
    'use strict';
    DE.Views.AiAssistantDialog = Common.UI.Window.extend(_.extend(aiAssistantDialog(template, icons, AiAssistantAPI), DE.Views.AiAssistantDialog || {}));
});
