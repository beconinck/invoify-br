/**
 * Testes unitários das regras brasileiras (CPF/CNPJ, Pix e extenso).
 * Rode com: npm run test:unit
 */
import { test } from "node:test";
import assert from "node:assert/strict";

import {
    cnpjValido,
    cpfValido,
    documentoValido,
    formatarDocumento,
    tipoDocumento,
} from "../../lib/br/documento";
import { crc16, erroChavePix, gerarPixCopiaECola, normalizarChavePix } from "../../lib/br/pix";
import { inteiroPorExtenso, reaisPorExtenso } from "../../lib/br/extenso";
import { formatMoney, formatPriceToString } from "../../lib/helpers";
import { InvoiceSchema } from "../../lib/schemas";
import { FORM_FILL_VALUES } from "../../lib/variables";

test("CPF: aceita válido com e sem máscara e recusa inválido", () => {
    assert.equal(cpfValido("529.982.247-25"), true);
    assert.equal(cpfValido("52998224725"), true);
    assert.equal(cpfValido("529.982.247-24"), false);
    assert.equal(cpfValido("111.111.111-11"), false);
    assert.equal(cpfValido("123"), false);
});

test("CNPJ: numérico e alfanumérico (2026)", () => {
    assert.equal(cnpjValido("11.222.333/0001-81"), true);
    assert.equal(cnpjValido("11.222.333/0001-80"), false);
    assert.equal(cnpjValido("12.ABC.345/01DE-35"), true);
    assert.equal(cnpjValido("12.abc.345/01de-35"), true);
    assert.equal(cnpjValido("12.ABC.345/01DE-36"), false);
    assert.equal(cnpjValido("00.000.000/0000-00"), false);
});

test("Documento: tipo, máscara e validação combinada", () => {
    assert.equal(tipoDocumento("52998224725"), "CPF");
    assert.equal(tipoDocumento("11222333000181"), "CNPJ");
    assert.equal(tipoDocumento("abc"), null);
    assert.equal(formatarDocumento("52998224725"), "529.982.247-25");
    assert.equal(formatarDocumento("11222333000181"), "11.222.333/0001-81");
    assert.equal(formatarDocumento("12abc34501de35"), "12.ABC.345/01DE-35");
    assert.equal(formatarDocumento("EIN 12-3456789"), "EIN 12-3456789");
    assert.equal(documentoValido("529.982.247-25"), true);
    assert.equal(documentoValido("12345"), false);
});

test("Pix: CRC16-CCITT confere com o vetor de referência", () => {
    assert.equal(crc16("123456789"), "29B1");
});

test("Pix: validação e normalização de chaves", () => {
    assert.equal(erroChavePix("cpf", "529.982.247-25"), null);
    assert.notEqual(erroChavePix("cpf", "529.982.247-24"), null);
    assert.equal(erroChavePix("cnpj", "11.222.333/0001-81"), null);
    assert.equal(erroChavePix("email", "pix@empresa.com.br"), null);
    assert.notEqual(erroChavePix("email", "pix@"), null);
    assert.equal(erroChavePix("phone", "(47) 99999-1234"), null);
    assert.equal(normalizarChavePix("phone", "(47) 99999-1234"), "+5547999991234");
    assert.equal(normalizarChavePix("phone", "+55 47 99999-1234"), "+5547999991234");
    assert.equal(erroChavePix("random", "123e4567-e89b-12d3-a456-426614174000"), null);
    assert.notEqual(erroChavePix("random", "123"), null);
    assert.notEqual(erroChavePix("", "qualquer"), null);
});

test("Pix: Copia e Cola estático bem formado", () => {
    const payload = gerarPixCopiaECola({
        keyType: "cnpj",
        key: "11.222.333/0001-81",
        merchantName: "Silva Web & Automação Ltda.",
        merchantCity: "Blumenau",
        amount: 3150,
        txid: "2026-0042",
    });
    assert.ok(payload);
    const p = payload as string;
    assert.ok(p.startsWith("000201"));
    assert.ok(p.includes("0014br.gov.bcb.pix"));
    assert.ok(p.includes("011411222333000181"));
    assert.ok(p.includes("5303986"));
    assert.ok(p.includes("54073150.00"));
    assert.ok(p.includes("5802BR"));
    assert.ok(p.includes("6008Blumenau"));
    assert.ok(p.includes("62120508202600420".slice(0, 16)));
    // Nome sem acento e limitado a 25 caracteres
    assert.ok(p.includes("5925Silva Web & Automacao Ltd"));
    // CRC confere
    const semCrc = p.slice(0, -4);
    assert.equal(p.slice(-4), crc16(semCrc));
    assert.ok(semCrc.endsWith("6304"));
});

test("Pix: sem chave válida ou sem cidade não gera payload", () => {
    assert.equal(
        gerarPixCopiaECola({ keyType: "cpf", key: "123", merchantName: "A", merchantCity: "B" }),
        null
    );
    assert.equal(
        gerarPixCopiaECola({ keyType: "email", key: "a@b.com", merchantName: "A", merchantCity: "" }),
        null
    );
});

test("Extenso: inteiros", () => {
    assert.equal(inteiroPorExtenso(0), "zero");
    assert.equal(inteiroPorExtenso(1), "um");
    assert.equal(inteiroPorExtenso(16), "dezesseis");
    assert.equal(inteiroPorExtenso(100), "cem");
    assert.equal(inteiroPorExtenso(101), "cento e um");
    assert.equal(inteiroPorExtenso(1000), "mil");
    assert.equal(inteiroPorExtenso(1100), "mil e cem");
    assert.equal(inteiroPorExtenso(1234), "mil duzentos e trinta e quatro");
    assert.equal(inteiroPorExtenso(2030), "dois mil e trinta");
    assert.equal(inteiroPorExtenso(1_000_000), "um milhão");
    assert.equal(inteiroPorExtenso(2_500_000), "dois milhões e quinhentos mil");
});

test("Extenso: reais e centavos", () => {
    assert.equal(reaisPorExtenso(1), "Um real");
    assert.equal(reaisPorExtenso(0.01), "Um centavo");
    assert.equal(reaisPorExtenso(0), "Zero real");
    assert.equal(reaisPorExtenso(3150), "Três mil cento e cinquenta reais");
    assert.equal(
        reaisPorExtenso(1234.56),
        "Mil duzentos e trinta e quatro reais e cinquenta e seis centavos"
    );
    assert.equal(reaisPorExtenso(1_000_000), "Um milhão de reais");
    assert.equal(formatPriceToString(250.5, "BRL"), "Duzentos e cinquenta reais e cinquenta centavos");
});

test("Moeda: BRL com R$ e formato brasileiro, demais com código ISO", () => {
    assert.equal(formatMoney(1234.56, "BRL", "pt-BR").replace(/\s/g, " "), "R$ 1.234,56");
    assert.match(formatMoney(1234.56, "USD", "en"), /USD\s1,234\.56/);
    assert.equal(formatMoney(10, "XXXX", "pt-BR"), "10.00 XXXX");
});

test("Schema: dados de exemplo BR passam e CPF/CNPJ inválido é recusado", () => {
    const ok = InvoiceSchema.safeParse(FORM_FILL_VALUES);
    assert.equal(ok.success, true, JSON.stringify(ok.success ? "" : ok.error.issues));

    const ruim = structuredClone(FORM_FILL_VALUES);
    ruim.sender.taxId = "11.222.333/0001-80";
    const r = InvoiceSchema.safeParse(ruim);
    assert.equal(r.success, false);
    assert.ok(!r.success && r.error.issues.some((i) => i.path.join(".") === "sender.taxId"));
});

test("Schema: Pix sozinho basta; sem Pix e sem banco é recusado", () => {
    const soPix = structuredClone(FORM_FILL_VALUES);
    soPix.details.paymentInformation.bankName = "";
    soPix.details.paymentInformation.accountName = "";
    soPix.details.paymentInformation.accountNumber = "";
    assert.equal(InvoiceSchema.safeParse(soPix).success, true);

    const nada = structuredClone(soPix);
    nada.details.paymentInformation.pixKey = "";
    const r = InvoiceSchema.safeParse(nada);
    assert.equal(r.success, false);

    const chaveRuim = structuredClone(soPix);
    chaveRuim.details.paymentInformation.pixKey = "11.222.333/0001-80";
    assert.equal(InvoiceSchema.safeParse(chaveRuim).success, false);
});

test("Pix: reproduz o exemplo do Manual de Padrões do BCB", () => {
    const payload = gerarPixCopiaECola({
        keyType: "random",
        key: "123e4567-e12b-12d1-a456-426655440000",
        merchantName: "Fulano de Tal",
        merchantCity: "BRASILIA",
    });
    assert.equal(
        payload,
        "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D"
    );
});
