import {useEffect,useState} from "react";
import {translate} from "../public/settings.js";
export const T = ({ ru, en, zh }: { ru: string; en: string; zh?:string }) => {
  const language=useLanguage();
  return <span data-language={language}>{language==='en'?en:language==='zh'?(zh??translate(ru,'zh')):ru}</span>;
};
export function useText() { const language=useLanguage(); return (value:string)=>translate(value,language); }

export function useLanguage() {
  const [language, setLanguage] = useState(document.documentElement.lang);
  useEffect(() => {
    const update = () => setLanguage(document.documentElement.lang);
    const observer = new MutationObserver(update);
    observer.observe(document.documentElement, { attributeFilter: ["lang"] });
    update();
    return () => observer.disconnect();
  }, []);
  return language;
}
