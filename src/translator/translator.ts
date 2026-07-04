// Импорт языковых файлов
import EN from './en'
import RU from './ru'

// Тип для объекта переводов
interface Translations {
  [phrase: string]: string
}

// Тип для словарей переводов по языкам
interface TranslationMap {
  [locale: string]: Translations
}

const DEFAULT_LOCALE = 'ru'

export default class Translator {
  private locale: string | null = null
  private translations: TranslationMap = {}

  constructor() {
    // Регистрация переводов
    this.registerTranslation('en', EN)
    this.registerTranslation('ru', RU)

    // Определение текущего языка
    let locale: string | null = null
    const languages = Translator.getBrowserLanguages()
    for (let lang of languages) {
      if (this.translations.hasOwnProperty(lang)) {
        locale = lang
        break
      }
    }
    locale = locale ?? DEFAULT_LOCALE

    this.setLocale(locale)
  }

  /**
   * Перевод фразы с возможностью форматирования
   * @param phrase - строка для перевода
   * @param params - параметры для подстановки
   */
  t(phrase: string, ...params: Array<string | number>): string {
    return this.translate(phrase, ...params)
  }

  /**
   * Основной метод перевода
   */
  translate(phrase: string, ...params: Array<string | number>): string {
    if (!this.locale || !this.translations[this.locale]) {
      console.warn(`Locale not set or translations missing`)
      return phrase
    }

    const translationDict = this.translations[this.locale]
    if (!translationDict.hasOwnProperty(phrase)) {
      console.warn(`Translation '${phrase}' not found in language '${this.locale}'`)
      return phrase
    }

    let translatedPhrase = translationDict[phrase]

    // Замена {0}, {1} и т.д.
    translatedPhrase = translatedPhrase.replace(/{(\d+)}/g, (match, indexStr) => {
      const index = parseInt(indexStr, 10)
      return typeof params[index] !== 'undefined' ? String(params[index]) : match
    })

    return translatedPhrase
  }

  /**
   * Установка текущего языка
   */
  setLocale(locale: string): void {
    const localeLower = locale.toLowerCase()
    if (this.translations.hasOwnProperty(localeLower)) {
      this.locale = localeLower
    } else {
      console.warn(`Locale '${locale}' not available, switching to default '${DEFAULT_LOCALE}'`)
      this.locale = DEFAULT_LOCALE
    }
  }

  /**
   * Регистрация переводов для языка
   */
  registerTranslation(locale: string, translations: Translations): void {
    const localeLower = locale.toLowerCase()
    if (!this.translations.hasOwnProperty(localeLower)) {
      this.translations[localeLower] = { ...translations }
    } else {
      Object.assign(this.translations[localeLower], translations)
    }
  }

  /**
   * Получение языков браузера
   */
  static getBrowserLanguages(): readonly string[] {
    return navigator.languages ?? [navigator.language]
  }
}
