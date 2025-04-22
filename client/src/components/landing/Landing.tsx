import { useTranslation } from "react-i18next";

const Landing = () => {
  const { t, i18n } = useTranslation();

  const toggleLanguage = () => {
    const nextLang = i18n.language === "ko" ? "en" : "ko";
    i18n.changeLanguage(nextLang);
  };

  return (
    <div>
      <h1>{t("welcome")}</h1>
      <button onClick={toggleLanguage}>{t("changeLanguage")}</button>
    </div>
  );
};

export default Landing;
