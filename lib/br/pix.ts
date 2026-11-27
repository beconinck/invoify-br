/**
 * Pix: validação de chave e geração do "Pix Copia e Cola" estático (BR Code).
 *
 * O payload segue o Manual de Padrões para Iniciação do Pix do Banco Central
 * (formato EMV, campos ID + tamanho + valor, terminado por um CRC16-CCITT).
 * É um QR **estático**: qualquer app de banco lê, preenche chave, valor e
 * identificador, mas não há confirmação automática de pagamento. Isso exige um
 * QR dinâmico emitido pelo PSP (banco) do recebedor, via API própria.
 *
 * Sem React e sem dependências, para rodar igual no navegador e no servidor.
 */
import { cnpjValido, cpfValido, limparDocumento } from "./documento";

export const PIX_KEY_TYPES = ["cpf", "cnpj", "email", "phone", "random"] as const;
export type PixKeyType = (typeof PIX_KEY_TYPES)[number];

const UUID_RE =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Normaliza a chave para o formato que o DICT (diretório do Pix) espera:
 * CPF/CNPJ só com dígitos, e-mail em minúsculas, telefone em +55DDDNÚMERO e
 * chave aleatória (EVP) em minúsculas.
 */
export function normalizarChavePix(tipo: PixKeyType | string | undefined, chave: string): string {
    const valor = (chave ?? "").trim();
    switch (tipo) {
        case "cpf":
        case "cnpj":
            return limparDocumento(valor);
        case "email":
            return valor.toLowerCase();
        case "phone": {
            const digitos = valor.replace(/\D/g, "");
            if (digitos.startsWith("55") && digitos.length >= 12) return `+${digitos}`;
            return `+55${digitos}`;
        }
        case "random":
            return valor.toLowerCase();
        default:
            return valor;
    }
}

/** Retorna uma mensagem de erro em PT-BR, ou null quando a chave é válida. */
export function erroChavePix(tipo: PixKeyType | string | undefined, chave: string): string | null {
    const valor = (chave ?? "").trim();
    if (!valor) return null;
    switch (tipo) {
        case "cpf":
            return cpfValido(valor) ? null : "CPF inválido para chave Pix";
        case "cnpj":
            return cnpjValido(valor) ? null : "CNPJ inválido para chave Pix";
        case "email":
            return EMAIL_RE.test(valor) && valor.length <= 77
                ? null
                : "E-mail inválido para chave Pix";
        case "phone": {
            const normalizado = normalizarChavePix("phone", valor);
            return /^\+55\d{10,11}$/.test(normalizado)
                ? null
                : "Celular inválido. Use DDD + número, ex.: (47) 99999-1234";
        }
        case "random":
            return UUID_RE.test(valor)
                ? null
                : "Chave aleatória inválida (formato 8-4-4-4-12)";
        default:
            return "Escolha o tipo da chave Pix";
    }
}

/* ------------------------------------------------------------------ */

/** Remove acentos e caracteres fora do conjunto permitido no BR Code. */
const textoBrCode = (valor: string, max: number) =>
    (valor ?? "")
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^A-Za-z0-9 .,\-/@&]/g, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, max);

const campo = (id: string, valor: string) =>
    `${id}${String(valor.length).padStart(2, "0")}${valor}`;

/** CRC16-CCITT-FALSE (polinômio 0x1021, valor inicial 0xFFFF). */
export function crc16(payload: string): string {
    let crc = 0xffff;
    for (let i = 0; i < payload.length; i++) {
        crc ^= payload.charCodeAt(i) << 8;
        for (let b = 0; b < 8; b++) {
            crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
        }
    }
    return crc.toString(16).toUpperCase().padStart(4, "0");
}

export type PixPayloadInput = {
    keyType?: PixKeyType | string;
    key: string;
    /** Nome do recebedor (até 25 caracteres no BR Code). */
    merchantName: string;
    /** Cidade do recebedor (até 15 caracteres no BR Code). */
    merchantCity: string;
    /** Valor em reais. Omitido ou 0 deixa o valor em aberto no app do pagador. */
    amount?: number;
    /** Identificador da cobrança (até 25 caracteres alfanuméricos). */
    txid?: string;
    /** Mensagem curta para o pagador. */
    description?: string;
};

/**
 * Monta o "Pix Copia e Cola" estático. Retorna null se faltar o mínimo
 * (chave válida, nome e cidade), para o template simplesmente não exibir o QR.
 */
export function gerarPixCopiaECola(input: PixPayloadInput): string | null {
    if (!input.key || erroChavePix(input.keyType, input.key)) return null;

    const chave = normalizarChavePix(input.keyType, input.key);
    const nome = textoBrCode(input.merchantName, 25);
    const cidade = textoBrCode(input.merchantCity, 15);
    if (!nome || !cidade) return null;

    const txid = (input.txid ?? "").replace(/[^A-Za-z0-9]/g, "").slice(0, 25) || "***";

    // O campo 26 inteiro não pode passar de 99 caracteres.
    const gui = campo("00", "br.gov.bcb.pix");
    const campoChave = campo("01", chave);
    const espacoDescricao = 99 - gui.length - campoChave.length - 4;
    const descricao =
        espacoDescricao > 0 ? textoBrCode(input.description ?? "", espacoDescricao) : "";
    const contaRecebedor =
        gui + campoChave + (descricao ? campo("02", descricao) : "");

    const valor =
        input.amount && Number.isFinite(input.amount) && input.amount > 0
            ? input.amount.toFixed(2)
            : "";

    const semCrc =
        campo("00", "01") +
        campo("26", contaRecebedor) +
        campo("52", "0000") +
        campo("53", "986") +
        (valor ? campo("54", valor) : "") +
        campo("58", "BR") +
        campo("59", nome) +
        campo("60", cidade) +
        campo("62", campo("05", txid)) +
        "6304";

    return semCrc + crc16(semCrc);
}
