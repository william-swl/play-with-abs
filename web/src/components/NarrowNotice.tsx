import { useTranslation } from "react-i18next";
import "./NarrowNotice.css";

export function NarrowNotice() {
  const { i18n } = useTranslation();

  return (
    <p className="narrow">
      <span lang="en">{i18n.getFixedT("en")("narrow")}</span>
      <br />
      <span lang="zh-CN">{i18n.getFixedT("zh")("narrow")}</span>
    </p>
  );
}
