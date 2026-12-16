import i18n from 'i18next'
import { useTranslation } from 'react-i18next'

import ar from './locales/ar.json'
import de from './locales/de.json'
import en from './locales/en.json'
import es from './locales/es.json'
import fa from './locales/fa.json'
import id from './locales/id.json'
import jp from './locales/jp.json'
import ko from './locales/ko.json'
import ru from './locales/ru.json'
import tr from './locales/tr.json'
import tt from './locales/tt.json'
import zh from './locales/zh.json'
import zhtw from './locales/zhtw.json'

const bundles: Record<string, Record<string, unknown>> = {
  ar,
  de,
  en,
  es,
  fa,
  id,
  jp,
  ko,
  ru,
  tr,
  tt,
  zh,
  zhtw,
}

const applyBundle = (language: string) => {
  const bundle = bundles[language] ?? bundles.en
  // deep merge，避免覆盖上游同名命名空间
  i18n.addResourceBundle(language, 'translation', bundle, true, true)
}

let installed = false

/**
 * 把 Minclash 自有文案注入 i18next，避免直接修改上游 locales/*.json。
 * 需要在 i18next 初始化之后调用一次。
 */
export const installMinclashI18n = () => {
  if (installed) return
  installed = true
  // 不能提前注入所有语言，否则 i18next 会跳过上游语言包的加载
  i18n.on('languageChanged', applyBundle)
}

export const miniT = ((key: string, options?: Record<string, unknown>) =>
  String(i18n.t(key as never, options as never))) as unknown as (
  key: string,
  options?: Record<string, unknown>,
) => string

/** 订阅语言变化并返回 Minclash 文案函数 */
export const useMiniT = () => {
  useTranslation()
  return miniT
}
