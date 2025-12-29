/**
 * @typedef {import('../template/AiAssistantDialog.icons').AiAssistantDialogIcons} AiAssistantDialogIcons
 * @typedef {import('./AiAssistantDialog.api').AiAssistantAPI} AiAssistantAPI
 */

/**
 * @typedef {(
 *  'actions' |
 *  'actionsForEmptyParapgraph' |
 *  'loading' |
 *  'error' |
 *  'result' |
 *  'resultForEmptyParapgraph' |
 *  'spellCheckResult' |
 *  'spellCheckWithExplanations' |
 *  'spellCheckWithoutCorrections'
 * )} AiAssistantDialogTemplate
 */

/**
 * @typedef {('assistant' | 'checkText' | 'shortSummary')} AiAssistantDialogAction
 */

/**
 * @typedef {{
 *   selectedParagraph: ApiParagraph,
 *   asc_api: Object,
 *   action: AiAssistantDialogAction,
 * }} AiAssistantDialogProps
 */

/**
 * @typedef {('userMessage' | 'errorMessage' | 'loadingMessage' | 'aiMessage' | 'aiNotification' | 'correctedTextMessage')} AiAssistantMessageType
 */

/**
 * @typedef {{
 *   type: AiAssistantMessageType,
 *   message?: string,
 *   taskId?: string,
 * }} AiAssistantMessage
 */

/**
 * @typedef {Readonly<{
 * formal: string;
 * business: string;
 * fairytale: string;
 * }>} AiTextStyles
 */

/**
 * @typedef {Readonly<{
 * en: string;
 * de: string;
 * fr: string;
 * it: string;
 * es: string;
 * pt: string;
 * }>} AiLanguages
 */

/**
 * @typedef {(
 *   'check-spelling' |
 *   'close' |
 *   'copy' |
 *   'copy-misspelled-paragraph' |
 *   'insert-after' |
 *   'next-explanation' |
 *   'next-paragraph' |
 *   'previous-explanation' |
 *   'replace-misspelled-paragraph-and-continue' |
 *   'replace-misspelled-paragraph' |
 *   'replace' |
 *   'toggle-explanations' |
 *   'try-again' |
 *   'quick-short-summary' |
 *   'quick-translate' |
 *   'quick-style' |
 *   'quick-shorten-content' |
 *   'quick-augment-content' |
 *   'quick-rephrase' |
 *   'quick-extract-theses' |
 *   'quick-facts-only' |
 *   'quick-presentation-plan' |
 *   'abort-request'
 * )} AiAssistantDialogHandlerKey
 */

/**
 * @typedef {{
 *   key: AiAssistantDialogHandlerKey,
 *   value?: any,
 *   isPending?: boolean,
 * }} AiAssistantLastAction
 */

// --------------------- Типы для АПИ ---------------------

/**
 * @typedef {(
 *  'summarize' | 'extract-theses' | 'facts-only' | 'presentation-plan'
 * )} DocumentProcessingType
 */

/**
 * Статус задачи.
 * 'pending' - Задача создана, но еще не помещена в очередь;
 * 'queued' - Задача находится в очереди и ожидает выполнения;
 * 'running' - Задача в данный момент выполняется;
 * 'completed' - Задача успешно завершена;
 * 'failed' - Задача завершилась с ошибкой;
 * 'cancelled' - Задача была отменена пользователем;
 * 'retry' - Задача запланирована для повторного выполнения;
 * 'timeout' - Задача прервана из-за превышения времени выполнения;
 * @typedef {(
*  'pending' |
*  'queued' |
*  'running' |
*  'completed' |
*  'failed' |
*  'cancelled' |
*  'retry' |
*  'timeout'
* )} TaskStatus
*/

/**
* Тип быстрого действия.
* 'shorten' - сокращение текста с сохранением смысла
* 'expand' - расширение текста с добавлением деталей
* 'style_formal' - формальный/деловой стиль
* 'style_casual' - неформальный/разговорный стиль
* 'style_technical' - технический/профессиональный стиль
* 'style_creative' - творческий/художественный стиль
* @typedef {(
*  'shorten' |
*  'expand' |
*  'style_formal' |
*  'style_casual' |
*  'style_technical' |
*  'style_creative'
* )} QuickActionType
*/

/**
* Ответ со статусом задачи
* @typedef {{
*   status: TaskStatus,
*   taskId: string,
*   completedAt: string,
*   responseText: string,
*   taskType: string,
*   processingTimeMs: number,
* }} BaseTaskData
*/

/**
* Обьяснение для исправления текста
* @typedef {{
*   originalFragment: string,
*   correctedFragment: string,
*   explanation: string,
*   startPosition: number,
*   endPosition: number
* }} Explanation
*/

/**
* Результат работы ИИ - исправленный текст с объяснениями исправления
* @typedef {{
*   result: {
*       explanations: Explanation[],
*   },
* } & BaseTaskData } CorrectedTextWithExplanations
*/

/**
* @typedef {{
*   result: {
*     variants: {
*         responseText: string,
*         confidence: number
*      }[],
*      processingStats: {
*        processing_time_seconds: number,
*        model_name: string,
*        source_language: string,
*        target_language: string,
*        text_length: number
*      }
*   },
* } & BaseTaskData } TranslatedText
*/


export {};
