/**
 * Valor por extenso em português do Brasil, no formato usado em recibos e
 * contratos: "mil duzentos e trinta e quatro reais e cinquenta centavos".
 */

const UNIDADES = [
    "zero", "um", "dois", "três", "quatro", "cinco", "seis", "sete", "oito", "nove",
    "dez", "onze", "doze", "treze", "quatorze", "quinze", "dezesseis", "dezessete",
    "dezoito", "dezenove",
];
const DEZENAS = [
    "", "", "vinte", "trinta", "quarenta", "cinquenta", "sessenta", "setenta",
    "oitenta", "noventa",
];
const CENTENAS = [
    "", "cento", "duzentos", "trezentos", "quatrocentos", "quinhentos",
    "seiscentos", "setecentos", "oitocentos", "novecentos",
];

/** 0 a 999. */
function ate999(n: number): string {
    if (n === 0) return "";
    if (n === 100) return "cem";
    const c = Math.floor(n / 100);
    const resto = n % 100;
    const partes: string[] = [];
    if (c) partes.push(CENTENAS[c]);
    if (resto) {
        if (resto < 20) partes.push(UNIDADES[resto]);
        else {
            const d = Math.floor(resto / 10);
            const u = resto % 10;
            partes.push(u ? `${DEZENAS[d]} e ${UNIDADES[u]}` : DEZENAS[d]);
        }
    }
    return partes.join(" e ");
}

const ESCALAS: [string, string][] = [
    ["", ""],
    ["mil", "mil"],
    ["milhão", "milhões"],
    ["bilhão", "bilhões"],
    ["trilhão", "trilhões"],
];

/** Inteiro não negativo por extenso (até a casa dos trilhões). */
export function inteiroPorExtenso(valor: number): string {
    const n = Math.floor(Math.abs(valor));
    if (n === 0) return "zero";

    const grupos: number[] = [];
    let resto = n;
    while (resto > 0) {
        grupos.push(resto % 1000);
        resto = Math.floor(resto / 1000);
    }
    if (grupos.length > ESCALAS.length) return String(n);

    const partes: { texto: string; grupo: number }[] = [];
    for (let i = grupos.length - 1; i >= 0; i--) {
        const g = grupos[i];
        if (!g) continue;
        let texto: string;
        if (i === 0) texto = ate999(g);
        else if (i === 1) texto = g === 1 ? "mil" : `${ate999(g)} mil`;
        else texto = `${ate999(g)} ${g === 1 ? ESCALAS[i][0] : ESCALAS[i][1]}`;
        partes.push({ texto, grupo: g });
    }

    // Regra do "e": entra antes do último grupo quando ele é menor que 100 ou
    // é centena redonda ("mil e cem", "dois mil e trinta"); nos demais casos a
    // junção é só com espaço ("mil duzentos e trinta").
    return partes
        .map((p, idx) => {
            if (idx === 0) return p.texto;
            const ultimo = idx === partes.length - 1;
            const usaE = ultimo && (p.grupo < 100 || p.grupo % 100 === 0);
            return `${usaE ? "e " : ""}${p.texto}`;
        })
        .join(" ");
}

/** Valor em reais por extenso, com a primeira letra maiúscula. */
export function reaisPorExtenso(valor: number): string {
    const centavosTotais = Math.round(Math.abs(Number(valor) || 0) * 100);
    const reais = Math.floor(centavosTotais / 100);
    const centavos = centavosTotais % 100;

    const partes: string[] = [];
    if (reais > 0) {
        const texto = inteiroPorExtenso(reais);
        // "um milhão de reais", "dois milhões de reais", mas "mil reais".
        const deReais = /(milhão|milhões|bilhão|bilhões|trilhão|trilhões)$/.test(texto);
        partes.push(`${texto}${deReais ? " de" : ""} ${reais === 1 ? "real" : "reais"}`);
    }
    if (centavos > 0) {
        partes.push(`${inteiroPorExtenso(centavos)} ${centavos === 1 ? "centavo" : "centavos"}`);
    }
    const texto = partes.length ? partes.join(" e ") : "zero real";
    return texto.charAt(0).toUpperCase() + texto.slice(1);
}
