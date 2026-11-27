/**
 * CPF e CNPJ: limpeza, validação dos dígitos verificadores e máscara.
 *
 * O CNPJ alfanumérico (IN RFB 2.229/2024, em vigor desde julho de 2026) é
 * suportado: as 12 primeiras posições podem conter letras maiúsculas e os 2
 * dígitos verificadores continuam numéricos. O cálculo usa o valor ASCII de
 * cada caractere menos 48, o que mantém o resultado idêntico ao do CNPJ
 * numérico tradicional.
 *
 * Módulo sem React e sem dependências, então pode ser usado no formulário, no
 * schema (servidor) e nos templates do PDF.
 */

export type TipoDocumento = "CPF" | "CNPJ";

/** Mantém apenas dígitos e letras, em maiúsculas. */
export const limparDocumento = (valor: string | undefined | null): string =>
    (valor ?? "").toUpperCase().replace(/[^0-9A-Z]/g, "");

const todosIguais = (valor: string) => /^(.)\1*$/.test(valor);

export function cpfValido(valor: string): boolean {
    const cpf = limparDocumento(valor);
    if (!/^\d{11}$/.test(cpf) || todosIguais(cpf)) return false;

    const digito = (base: string, pesoInicial: number) => {
        let soma = 0;
        for (let i = 0; i < base.length; i++) {
            soma += Number(base[i]) * (pesoInicial - i);
        }
        const resto = (soma * 10) % 11;
        return resto === 10 ? 0 : resto;
    };

    const d1 = digito(cpf.slice(0, 9), 10);
    const d2 = digito(cpf.slice(0, 10), 11);
    return d1 === Number(cpf[9]) && d2 === Number(cpf[10]);
}

export function cnpjValido(valor: string): boolean {
    const cnpj = limparDocumento(valor);
    if (!/^[0-9A-Z]{12}\d{2}$/.test(cnpj) || todosIguais(cnpj)) return false;

    const digito = (base: string) => {
        const pesos =
            base.length === 12
                ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
                : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
        let soma = 0;
        for (let i = 0; i < base.length; i++) {
            soma += (base.charCodeAt(i) - 48) * pesos[i];
        }
        const resto = soma % 11;
        return resto < 2 ? 0 : 11 - resto;
    };

    const d1 = digito(cnpj.slice(0, 12));
    const d2 = digito(cnpj.slice(0, 13));
    return d1 === Number(cnpj[12]) && d2 === Number(cnpj[13]);
}

/** Identifica o tipo pelo tamanho, sem validar os dígitos. */
export function tipoDocumento(valor: string | undefined | null): TipoDocumento | null {
    const limpo = limparDocumento(valor);
    if (limpo.length === 11 && /^\d+$/.test(limpo)) return "CPF";
    if (limpo.length === 14) return "CNPJ";
    return null;
}

/** CPF ou CNPJ com dígitos verificadores corretos. */
export function documentoValido(valor: string | undefined | null): boolean {
    const tipo = tipoDocumento(valor);
    if (tipo === "CPF") return cpfValido(valor as string);
    if (tipo === "CNPJ") return cnpjValido(valor as string);
    return false;
}

/**
 * Aplica a máscara oficial: 000.000.000-00 ou 00.000.000/0000-00.
 * Valores que não são CPF nem CNPJ voltam como foram digitados.
 */
export function formatarDocumento(valor: string | undefined | null): string {
    const limpo = limparDocumento(valor);
    const tipo = tipoDocumento(valor);
    if (tipo === "CPF") {
        return limpo.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, "$1.$2.$3-$4");
    }
    if (tipo === "CNPJ") {
        return limpo.replace(
            /^(.{2})(.{3})(.{3})(.{4})(.{2})$/,
            "$1.$2.$3/$4-$5"
        );
    }
    return (valor ?? "").trim();
}
