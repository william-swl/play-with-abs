import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import en from "./locales/en.json";
import zh from "./locales/zh.json";

export function initI18n() {
  i18n.on("languageChanged", (language) => {
    document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
    document.title = i18n.t("title");
  });

  return i18n
    .use(LanguageDetector)
    .use(initReactI18next)
    .init({
      resources: { en: { translation: en }, zh: { translation: zh } },
      supportedLngs: ["en", "zh"],
      fallbackLng: "en",
      load: "languageOnly",
      detection: {
        order: ["localStorage"],
        caches: ["localStorage"],
        lookupLocalStorage: "lang",
      },
      interpolation: { escapeValue: false },
    });
}
