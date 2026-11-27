import { defineRouting } from "next-intl/routing";
import { DEFAULT_LOCALE, LOCALES } from "@/lib/variables";

export const routing = defineRouting({
    locales: LOCALES.map(({ code }) => code),
    defaultLocale: DEFAULT_LOCALE,
    /*
     * Versão brasileira: "/" sempre abre em pt-BR, mesmo que o navegador
     * anuncie outro idioma. O seletor de idioma continua trocando para
     * qualquer um dos outros locales.
     */
    localeDetection: false,
});
