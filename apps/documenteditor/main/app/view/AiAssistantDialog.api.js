/**
 * @typedef {import('./AiAssistantDialog.types.js').DocumentProcessingType} DocumentProcessingType
 * @typedef {import('./AiAssistantDialog.types.js').QuickActionType} QuickActionType
 * @typedef {import('./AiAssistantDialog.types.js').BaseTaskData} BaseTaskData
 * @typedef {import('./AiAssistantDialog.types.js').Explanation} Explanation
 * @typedef {import('./AiAssistantDialog.types.js').SummarizedText} SummarizedText
 * @typedef {import('./AiAssistantDialog.types.js').TranslatedText} TranslatedText
 * @typedef {import('./AiAssistantDialog.types.js').TaskData} TaskData
 * @typedef {import('./AiAssistantDialog.types.js').CorrectedTextWithExplanations} CorrectedTextWithExplanations
 */

/**
 * Класс для работы с API коррекции текста.
 * @exports
 * @example
 * // Пример использования:
 * const api = new AiAssistantAPI('https://ai.r7.ru');
 *
 * // Исправление текста
 * api.checkText('В тексте многа граматических ошибок.')
 *     .then(response => console.log(response))
 *     .catch(error => console.error(error));
 */
class AiAssistantAPI {

    /**
     * Создаёт экземпляр класса для работы с API.
     * @param {string} baseUrl - Базовый URL API.
     * @param {string} xApiKey - API-ключ.
     * @param {Function} [progressiveLoading=() => {}] - Функция для прогрессивной загрузки.
     * @param {number} [errorTimeout=20000] - Интервал, через который мы перестанем ожидать ответ от сервера.
     */
    constructor(baseUrl, xApiKey, progressiveLoading = () => {}, errorTimeout = 20000) {
        /**
         * Базовый URL API.
         * @type {string}
         */
        this.baseUrl = baseUrl;
        /**
         * Интервал, через который мы перестанем ожидать ответ от сервера.
         * @type {number}
         */
        this.errorTimeout = errorTimeout;
        /**
         * API-ключ.
         * @type {string}
         */
        this.xApiKey = xApiKey;
        /**
         * Объект для отмены запросов.
         * @type {AbortController}
         */
        this.abortController = null;
        /**
         * Функция для прогрессивной загрузки.
         * @type {Function}
         */
        this.progressiveLoading = progressiveLoading;
        /**
         * Случайный хеш для идентификатора чата.
         * @type {string}
         */
        this.chatId = this.createRandomId();
    }

    /**
     * Прочитать тег из ответа
     * @param {string} response 
     * @param {string} tag 
     * @returns {{
     *   completed: boolean,
     *   started: boolean,
     *   text: string
     * }}
     */
    _readTag(response, tag) {
        const startIndex = response.lastIndexOf(`<${tag}>`);
        let endIndex = response.lastIndexOf(`</${tag}>`);
        if (startIndex > endIndex) {
            endIndex = -1;
        }
        const started = startIndex !== -1;
        const completed = startIndex !== -1 && endIndex !== -1;
        if (started && !completed) {
            return {    
                completed: false,
                started: true,
                text: response.substring(startIndex + tag.length + 2),
            }
        }
        if (startIndex !== -1 && endIndex !== -1) {
            return {
                completed: true,
                started: true,
                text: response.substring(startIndex + tag.length + 2, endIndex),
            }
        }
        return {
            completed: false,
            started: false,
            text: '',
        }
    }

    /**
     * Отменяет все текущие запросы.
     */
    abort() {
        this.abortController && this.abortController.abort();
    }

    /**
     * Внутренний метод для выполнения HTTP-запросов.
     * @private
     * @template T = BaseTaskData
     * @param {string} endpoint - Конечная точка API.
     * @param {string} [method='GET'] - HTTP-метод (GET, POST и т.д.).
     * @param {Object|null} [body=null] - Тело запроса (если есть).
     * @returns {Promise<T>} - Ответ от сервера в формате JSON.
     * @throws {Error} - Ошибка, если запрос не удался.
     */
    async _fetchStream(endpoint, method = 'GET', body = null) {
        if (this.abortController) {
            throw new Error('Предыдущий запрос ещё выполняется');
        }
        this.abortController = new AbortController();
        try {
            const url = `${this.baseUrl}${endpoint}/stream`;
            const options = {
                method,
                headers: {
                    'Content-Type': 'application/json',
                    'X-API-Key': this.xApiKey,
                },
                signal: this.abortController.signal,
            };


            if (body) {
                // Задаём случайный хеш для чата.
                body.chatId = this.chatId;
                options.body = JSON.stringify(body);
            }

            const response = await originalFetch(url, options);

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }

            if (response.body instanceof ReadableStream) {
                /** @type {ReadableStream} */
                const reader = response.body.getReader();
                const decoder = new TextDecoder();
                let responseText = '';
                let result = null;
                let errorTimeoutId = null;
                try {
                    const createErrorTimeoutPromise = () => {
                        return new Promise((_, reject) => {
                            errorTimeoutId = setTimeout(() => {
                                reject(new Error('AI result is not completed, because of timeout'));
                            }, this.errorTimeout);
                        });
                    };
                    while (true) {
                        // Чтобы отработал скролл, используем setTimeout
                        await new Promise(resolve => setTimeout(resolve, 0));
                        errorTimeoutId && clearTimeout(errorTimeoutId);
                        const timeoutPromise = createErrorTimeoutPromise();
                        
                        // Race between reading and timeout
                        const { done, value } = await Promise.race([
                            reader.read(),
                            timeoutPromise
                        ]);
                        const decodedValue = decoder.decode(value, { stream: true });
                        responseText += decodedValue;
                        const taskId = this._readTag(responseText, 'task-id');
                        const aiText = this._readTag(responseText, 'ai-text');
                        const aiResult = this._readTag(responseText, 'ai-result');
                        const compact = this._readTag(responseText, 'compact');

                        if (compact.started) {
                            compact.text && this.progressiveLoading(compact.text);
                        } else if (aiText.started) {
                            aiText.text && this.progressiveLoading(aiText.text);
                        }
                        
                        if (done) {
                            if (!aiResult.completed || !taskId.completed) {
                                throw new Error('AI result is not completed');
                            }
                            result = JSON.parse(aiResult.text);
                            break;
                        }
                    }
                    return result;
                } catch (error) {
                    console.error("HTTP error! ", error);
                    throw error;
                } finally {
                    errorTimeoutId && clearTimeout(errorTimeoutId);
                    reader.releaseLock();
                }
            }

            throw new Error(`HTTP error! Body isn't stream!`);
        } finally {
            this.abortController = null;
        }
    }

    /**
     * Отправляет запрос на корректировку текста. Три сценария работы:
     * 1. Если указан только text, то вернется исправленный текст без пояснений.
     * 2. Если указан explanations=true, то дополнительно вернется массив с пояснениями.
     * 3. Если указан taskId, и explanations=true, то будет использоваться результат исправления
     * из указанной задачи и к нему сгенерируется массив с пояснениями.
     *
     * @param {string} text - Текст для корректировки.
     * @returns {Promise<CorrectedTextWithExplanations>} - Исправленный текст.
     */
    async checkText(text) {
        const endpoint = '/text/correct';
        const body = {
            text,
        };

        return await this._fetchStream(endpoint, 'POST', body);
    }

    /**
     * Отправляет запрос на корректировку текста. Три сценария работы:
     * 1. Если указан только text, то вернется исправленный текст без пояснений.
     * 2. Если указан explanations=true, то дополнительно вернется массив с пояснениями.
     * 3. Если указан taskId, и explanations=true, то будет использоваться результат исправления
     * из указанной задачи и к нему сгенерируется массив с пояснениями.
     *
     * @param {string} text - Текст для корректировки.
     * @returns {Promise<CorrectedTextWithExplanations>} - Исправленный текст.
     */
    async getExplanations(taskId) {
        const endpoint = `/text/correct/explanations/${taskId}`;

        return await this._fetchStream(endpoint, 'GET');
    }

    /**
     * Отправляет запрос на обработку документа.
     * @param {string} text - Текст для обработки.
     * @param {DocumentProcessingType} processingType - Тип обработки.
     * @returns {Promise<BaseTaskData>} - Результат обработки документа.
     */
    async processDocument(text, processingType) {
        const endpoint = '/text/process';
        const body = {
            text,
            processingType,
        };

        return await this._fetchStream(endpoint, 'POST', body);
    }

    /**
     * Перевод текста на другой язык.
     * @param {string} text - Текст для перевода.
     * @param {string} sourceLanguage - Исходный язык.
     * @param {string} targetLanguage - Целевой язык.
     * @returns {Promise<BaseTaskData>} - Переведенный текст.
     */
    async translateText(text, sourceLanguage = 'ru',  targetLanguage = 'en') {
        const endpoint = '/text/translate';
        const body = {
            text,
            sourceLanguage,
            targetLanguage,
            multipleVariants: false,
        };

        /**
         * @type TranslatedText
         */
        const taskResult = await this._fetchStream(endpoint, 'POST', body);
        taskResult.responseText = taskResult.result.variants[0].responseText;

        return taskResult;
    }

    /**
     * Перевод текста на другой язык.
     * @param {string} text - Текст для перевода.
     * @param {string} sourceLanguage - Исходный язык.
     * @param {string} targetLanguage - Целевой язык.
     * @returns {Promise<TranslatedText>} - Несколько вариантов перевода текста (с объяснением).
     */
    async translateTextMultipleVariants(text, sourceLanguage = 'ru',  targetLanguage = 'en', modelName = null) {
        const endpoint = '/text/correct';
        const body = {
            text,
            sourceLanguage,
            targetLanguage,
            modelName,
            multipleVariants: true,
        };

        return await this._fetchStream(endpoint, 'POST', body);
    }

    /**
     * Отправка промпта и текста.
     * @param {string} query - Промпт.
     * @param {string} text - Текст.
     * @returns {Promise<BaseTaskData>} - Возвращённый нейронкой текст.
     */
    async textChat(query, text) {
        const endpoint = '/text/chat';
        const body = {
            query,
            text,
        };

        return await this._fetchStream(endpoint, 'POST', body);
    }

    /**
     * Быстрые действия над текстом.
     * @param {string} text - Текст.
     * @param {QuickActionType} actionType - Тип быстрого действия.
     * @returns {Promise<BaseTaskData>} - Результат быстрого действия.
     */
    async quickActions(text, actionType) {
        const endpoint = '/text/quick-actions';
        const body = {
            text,
            actionType,
        };

        return await this._fetchStream(endpoint, 'POST', body);
    }

    /**
     * Создаёт случайный хеш.
     * @param {number} length 
     * @returns {string}
     */
    createRandomId(length = 40) {
        const chars = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';
        let hash = '';
        for (let i = 0; i < length; i++) {
            hash += chars[Math.floor(Math.random() * chars.length)];
        }
        return hash;
    }
}

/** @module aiassistant/api */
define(function () {
    return AiAssistantAPI;
})

