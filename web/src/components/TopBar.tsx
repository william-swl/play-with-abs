import { useTranslation } from "react-i18next";
import type { ReactNode } from "react";
import type { Mode } from "../theme";
import "./TopBar.css";

export function TopBar({
  mode,
  toggleMode,
  children,
  actions,
}: {
  mode: Mode;
  toggleMode: () => void;
  children?: ReactNode;
  actions?: ReactNode;
}) {
  const { t, i18n } = useTranslation();

  return (
    <header className="bar">
      <h1>{t("title")}</h1>
      {children}
      {actions}
      {actions && <span className="bar-divider" aria-hidden="true" />}
      <div className="prefs">
        <div
          className="seg language-switch"
          role="group"
          aria-label={t("language")}
        >
          <button
            type="button"
            lang="en"
            aria-pressed={i18n.resolvedLanguage === "en"}
            onClick={() => void i18n.changeLanguage("en")}
          >
            EN
          </button>
          <button
            type="button"
            lang="zh-CN"
            aria-pressed={i18n.resolvedLanguage === "zh"}
            onClick={() => void i18n.changeLanguage("zh")}
          >
            中文
          </button>
        </div>
        <button type="button" className="btn theme-switch" onClick={toggleMode}>
          {t(mode === "dark" ? "light" : "dark")}
        </button>
      </div>
    </header>
  );
}
