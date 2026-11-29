![invoify-br](./assets/banner.jpg)

# Invoify BR: faturas e recibos com CPF/CNPJ e Pix

Gerador de faturas e recibos em PDF, feito para prestadores de serviço, freelancers, MEIs e pequenas empresas do Brasil. Você preenche o formulário, vê a prévia ao vivo, escolhe um dos 13 modelos e baixa um PDF com **CPF/CNPJ**, **valores em R$**, **total por extenso em reais** e **QR Code Pix com o valor já preenchido**.

Sem cadastro e sem banco de dados: rascunhos, clientes e faturas salvas ficam no navegador de quem usa.

> Versão brasileira derivada do [**Invoify**](https://github.com/al1abb/invoify), de [Ali Abbasov](https://github.com/al1abb), distribuído sob a licença MIT. Veja [Créditos e licença](#créditos-e-licença).

![Exemplo de fatura gerada (modelo Classic)](docs/preview-fatura.png)

![Etapa de pagamento com Pix no formulário](docs/tela-pagamento-pix.png)

## O que muda em relação ao original

| Área | Invoify original | Invoify BR |
| --- | --- | --- |
| Idioma padrão | Inglês | **Português do Brasil** (`/` abre em `/pt-BR`), interface e PDF; os outros 17 idiomas continuam no seletor |
| Moeda padrão | USD, exibida como `USD 1,234.56` | **BRL**, exibida como `R$ 1.234,56`; demais moedas mantêm o código ISO |
| Datas no PDF | `November 27, 2026` | `27/11/2026` (o calendário do formulário também fica em português) |
| Total por extenso | Inglês (`One thousand…`) | Português: "Mil duzentos e trinta e quatro reais e cinquenta centavos" |
| Documento das partes | Não existe | Campo **CPF/CNPJ** para emissor e cliente, com validação dos dígitos verificadores e máscara automática no PDF. Aceita o **CNPJ alfanumérico** (em vigor desde julho de 2026) |
| Pagamento | Banco, titular e conta obrigatórios | **Pix** (tipo de chave, chave e instruções) com **QR Code estático e Pix Copia e Cola** no PDF; transferência bancária vira opcional. Basta preencher um dos dois |
| Textos comerciais | Inglês | Formulário, mensagens de validação, e-mail de envio, landing page e FAQ em PT-BR |
| Dados de exemplo | John Doe, USA | Prestador de Blumenau/SC, clínica cliente, serviços em R$ (botão de debug no modo dev) |

Tudo o que já existia continua funcionando: 13 modelos, cor/fonte/espaçamento, logo, assinatura, rascunho automático, agenda de clientes e emissores, exportação JSON/CSV/XML, envio por e-mail e impressão.

## Como o Pix funciona aqui

1. Na etapa **Pagamento**, escolha o tipo de chave (CPF, CNPJ, e-mail, celular ou chave aleatória) e informe a chave. A chave é validada conforme o tipo (CPF/CNPJ com dígitos verificadores, celular com DDD, chave aleatória no formato UUID).
2. O PDF ganha um bloco "Pague com Pix" com:
   - QR Code desenhado em SVG dentro do próprio documento (sem imagem externa);
   - o código **Pix Copia e Cola** para quem vai pagar pelo celular;
   - chave formatada, nome do recebedor e suas instruções (ex.: "envie o comprovante pelo WhatsApp").
3. O payload segue o **Manual de Padrões para Iniciação do Pix (BR Code)** do Banco Central: valor total da fatura (quando a moeda é BRL), número da fatura como identificador (txid), nome do recebedor (campo "Titular / Recebedor" ou, se vazio, o nome do emissor) e a cidade do emissor. O teste unitário reproduz exatamente o exemplo oficial do manual, CRC incluído.

Código: [`lib/br/pix.ts`](lib/br/pix.ts), [`lib/br/documento.ts`](lib/br/documento.ts), [`lib/br/extenso.ts`](lib/br/extenso.ts) e o bloco `PaymentBlock` em [`app/components/templates/invoice-pdf/parts/index.tsx`](app/components/templates/invoice-pdf/parts/index.tsx).

## Stack

- [Next.js 15](https://nextjs.org/) (App Router) + React 18 + TypeScript
- [Tailwind CSS](https://tailwindcss.com/) + [shadcn/ui](https://ui.shadcn.com/)
- [React Hook Form](https://react-hook-form.com/) + [Zod](https://zod.dev/) (o mesmo schema valida no navegador e na API)
- [next-intl](https://next-intl-docs.vercel.app/) para idiomas
- [Puppeteer](https://pptr.dev/) para gerar o PDF (Chromium local) e [`@sparticuz/chromium`](https://github.com/Sparticuz/chromium) em serverless (Vercel/Lambda)
- [`qrcode`](https://github.com/soldair/node-qrcode) para o QR Pix, `date-fns` (calendário em pt-BR), Nodemailer (envio por e-mail)
- Testes: `node:test` via [`tsx`](https://tsx.is/) (unitários) e [Playwright](https://playwright.dev/) (ponta a ponta)

## Como rodar localmente

Pré-requisitos: **Node.js 20 ou superior** e npm.

```bash
# 1. Instalar dependências
npm ci

# 2. Baixar o Chromium que o Puppeteer usa para gerar o PDF
#    (o npm 11+ bloqueia scripts de instalação por padrão, então o download
#    automático do Puppeteer pode não acontecer)
npx puppeteer browsers install chrome

# 3. (Opcional) variáveis de ambiente, só para envio por e-mail e SEO
cp .env.example .env.local

# 4. Ambiente de desenvolvimento
npm run dev
# abra http://localhost:3000 (redireciona para /pt-BR)
```

Build de produção:

```bash
npm run build
npm run start
```

Docker: o `Dockerfile` do projeto original continua valendo (`docker build -t invoify-br .` e `docker run -p 3000:3000 invoify-br`).

### Variáveis de ambiente

Todas opcionais e documentadas em [`.env.example`](.env.example):

| Variável | Para que serve |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | URL pública usada em canonical, sitemap, Open Graph e no logo do e-mail |
| `NODEMAILER_EMAIL` | Conta Gmail que envia a fatura por e-mail |
| `NODEMAILER_PW` | **Senha de app** do Gmail (não a senha da conta) |
| `GOOGLE_SC_VERIFICATION` | Verificação do Google Search Console |

## Scripts

| Comando | O que faz |
| --- | --- |
| `npm run dev` | Servidor de desenvolvimento (gera antes o CSS embutido do PDF) |
| `npm run build` | Build de produção |
| `npm run start` | Serve o build de produção |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (config do Next.js) |
| `npm run test:unit` | Testes de CPF/CNPJ, Pix (BR Code + CRC), extenso, moeda e schema |
| `npm run test:e2e` | Testes Playwright (builda e sobe o app; rode `npx playwright install chromium` antes) |

## Limitações reais

- **Não é nota fiscal.** O documento é uma fatura/recibo de cobrança e o PDF diz isso no rodapé. NFS-e/NF-e precisa ser emitida no emissor oficial (prefeitura ou Emissor Nacional). Não há integração com Receita, prefeituras ou cálculo de impostos (ISS, Simples etc.); o campo "Impostos" é só um percentual ou valor somado ao total.
- **Pix estático, sem confirmação automática.** O QR é gerado localmente a partir da sua chave. Funciona em qualquer app de banco, mas não existe QR dinâmico, cobrança com vencimento/juros (Pix Cobrança), webhook nem baixa automática: o recebimento é conferido no extrato. Isso exigiria a API de um PSP (banco) do recebedor.
- **O BR Code tem limites do padrão:** nome do recebedor até 25 caracteres e cidade até 15, sem acentos (o app corta e remove acentos sozinho). O valor só entra no QR quando a moeda da fatura é BRL; em outra moeda o QR sai com valor em aberto.
- **Gerar PDF precisa de Chromium.** Localmente usa o Chrome baixado pelo Puppeteer (passo 2 acima); na Vercel/Lambda usa `@sparticuz/chromium`. Em servidor próprio sem Chromium, o PDF não é gerado (a prévia ao vivo funciona igual).
- **Dados ficam no navegador.** Não há login, banco de dados nem sincronização entre dispositivos. Limpar os dados do navegador apaga rascunhos e faturas salvas (exporte em JSON para backup).
- **CPF/CNPJ é opcional** (para não quebrar faturas antigas nem clientes do exterior); quando preenchido com 11 ou 14 caracteres, precisa ter dígitos verificadores válidos. Não há consulta à Receita para checar se o CNPJ existe ou está ativo.
- **Ditado por voz** (recurso herdado do original) reconhece chinês/inglês; não foi adaptado para português.
- **Lista de moedas** vem da API pública openexchangerates.org; se ela estiver fora do ar o seletor mostra erro, mas BRL continua como padrão.
- Os modelos Minimal, Bordered e Statement são mais espaçosos: uma fatura com Pix, dados bancários e observações pode passar para uma segunda página (a paginação continua correta).
- Alguns textos menos visíveis (tooltips do modo dev, páginas de erro) e os templates de issue do GitHub continuam em inglês.

## Estrutura das mudanças brasileiras

```
lib/br/documento.ts    CPF/CNPJ (inclusive alfanumérico): limpeza, validação e máscara
lib/br/pix.ts          chaves Pix, normalização e BR Code estático (EMV + CRC16)
lib/br/extenso.ts      valor por extenso em reais
lib/schemas.ts         CPF/CNPJ e Pix no schema Zod (mensagens em PT-BR)
lib/variables.ts       pt-BR e BRL como padrão, dados de exemplo brasileiros
i18n/locales/pt-BR.json  tradução completa (antes ~50% das chaves caíam no inglês)
tests/unit/br.test.ts  testes das regras acima
docs/README-original-invoify.md  README original do projeto, mantido para referência
```

## Créditos e licença

Este projeto é um trabalho derivado do **[Invoify](https://github.com/al1abb/invoify)**, criado por **Ali Abbasov** ([@al1abb](https://github.com/al1abb)) e distribuído sob a **licença MIT**. O arquivo [`LICENSE`](LICENSE) original foi mantido intacto, com o aviso de copyright do autor, como a licença exige.

As adaptações para o Brasil (CPF/CNPJ, Pix, BRL, extenso, tradução e documentação em PT-BR) são distribuídas sob a mesma licença MIT.

O README original, com a documentação completa do projeto base, está em [`docs/README-original-invoify.md`](docs/README-original-invoify.md).
