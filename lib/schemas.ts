import { z } from "zod";

// Variables
import { DATE_OPTIONS, SIGNATURE_FONTS } from "@/lib/variables";

// Brasil: CPF/CNPJ e Pix
import { documentoValido, erroChavePix, PIX_KEY_TYPES } from "@/lib/br";

/**
 * Roughly 2MB of binary once base64-decoded — generous for a logo, but bounded.
 */
const MAX_LOGO_CHARS = 3_000_000;

/**
 * The logo is rendered as `<img src>` inside the HTML handed to Puppeteer, so
 * an arbitrary URL here means the server fetches it — a straightforward SSRF
 * into cloud metadata endpoints or internal services. The app only ever
 * produces base64 data URLs (see FormFile), so anything else is rejected.
 */
const imageDataUrl = z
    .string()
    .max(MAX_LOGO_CHARS, { message: "Logo muito grande (máx. ~2 MB)" })
    .refine((value) => value === "" || /^data:image\/[a-z0-9.+-]+;base64,/i.test(value), {
        message: "O logo precisa ser uma imagem enviada pelo formulário",
    });

// TODO: Refactor some of the validators. Ex: name and zipCode or address and country have same rules
// Field Validators
const fieldValidators = {
    name: z
        .string()
        .min(2, { message: "Informe pelo menos 2 caracteres" })
        .max(80, { message: "Use no máximo 80 caracteres" }),
    address: z
        .string()
        .min(2, { message: "Informe pelo menos 2 caracteres" })
        .max(100, { message: "Use entre 2 e 100 caracteres" }),
    zipCode: z
        .string()
        .min(2, { message: "Use entre 2 e 20 caracteres" })
        .max(20, { message: "Use entre 2 e 20 caracteres" }),
    city: z
        .string()
        .min(1, { message: "Use entre 1 e 50 caracteres" })
        .max(50, { message: "Use entre 1 e 50 caracteres" }),
    country: z
        .string()
        .min(1, { message: "Use entre 1 e 70 caracteres" })
        .max(70, { message: "Use entre 1 e 70 caracteres" }),
    email: z
        .string()
        .email({ message: "Informe um e-mail válido" })
        .min(5, { message: "Use entre 5 e 80 caracteres" })
        .max(80, { message: "Use entre 5 e 80 caracteres" }),
    phone: z
        .string()
        .min(1, { message: "Use entre 1 e 50 caracteres" })
        .max(50, {
            message: "Use entre 1 e 50 caracteres",
        }),

    /*
     * Dates.
     *
     * On the client react-hook-form holds real Date objects, but JSON has no
     * date type — over the wire these arrive as ISO strings. A bare `z.date()`
     * therefore passes in the browser and fails on the server, so accept both
     * and normalise. The `.pipe` keeps the existing display-string transform.
     */
    date: z
        .union([z.date(), z.string(), z.number()])
        .pipe(z.coerce.date())
        .transform((date) =>
            new Date(date).toLocaleDateString("en-US", DATE_OPTIONS)
        ),

    // Items
    quantity: z.coerce
        .number()
        .gt(0, { message: "Informe um número maior que 0" }),
    unitPrice: z.coerce
        .number()
        .gt(0, { message: "Informe um número maior que 0" })
        .lte(Number.MAX_SAFE_INTEGER, { message: `Use um valor até ${Number.MAX_SAFE_INTEGER}` }),

    /*
     * CPF ou CNPJ (com ou sem máscara). Opcional para não quebrar faturas
     * salvas antes do campo existir e para clientes do exterior; quando
     * preenchido, os dígitos verificadores precisam bater. CNPJ alfanumérico
     * (2026) também é aceito.
     */
    taxId: z
        .string()
        .max(20, { message: "Use no máximo 20 caracteres" })
        .optional()
        .refine((value) => !value || !value.trim() || documentoValido(value), {
            message: "CPF ou CNPJ inválido. Confira os dígitos.",
        }),

    // Strings
    string: z.string(),
    stringMin1: z.string().min(1, { message: "Campo obrigatório" }),
    stringToNumber: z.coerce.number(),

    // Charges
    stringToNumberWithMax: z.coerce.number().max(1000000),

    stringOptional: z.string().optional(),

    nonNegativeNumber: z.coerce.number().nonnegative({
        message: "Informe um número positivo",
    }),
};

const CustomInputSchema = z.object({
    key: z.string(),
    value: z.string(),
});

const InvoiceSenderSchema = z.object({
    name: fieldValidators.name,
    taxId: fieldValidators.taxId,
    address: fieldValidators.address,
    zipCode: fieldValidators.zipCode,
    city: fieldValidators.city,
    country: fieldValidators.country,
    email: fieldValidators.email,
    phone: fieldValidators.phone,
    customInputs: z.array(CustomInputSchema).optional(),
});

const InvoiceReceiverSchema = z.object({
    name: fieldValidators.name,
    taxId: fieldValidators.taxId,
    address: fieldValidators.address,
    zipCode: fieldValidators.zipCode,
    city: fieldValidators.city,
    country: fieldValidators.country,
    email: fieldValidators.email,
    phone: fieldValidators.phone,
    customInputs: z.array(CustomInputSchema).optional(),
});

const ItemSchema = z.object({
    name: fieldValidators.stringMin1,
    description: fieldValidators.stringOptional,
    quantity: fieldValidators.quantity,
    unitPrice: fieldValidators.unitPrice,
    total: fieldValidators.stringToNumber,
});

/*
 * Pagamento. No Brasil a forma mais comum é o Pix, então os dados bancários
 * (TED/depósito) deixaram de ser obrigatórios: basta preencher a chave Pix,
 * os dados bancários, ou os dois. `accountName` é o titular/recebedor e
 * também entra no QR Pix.
 */
const PaymentInformationSchema = z
    .object({
        bankName: fieldValidators.stringOptional,
        accountName: fieldValidators.stringOptional,
        accountNumber: fieldValidators.stringOptional,
        pixKeyType: z.enum(["", ...PIX_KEY_TYPES]).optional(),
        pixKey: z.string().max(77, { message: "Chave Pix muito longa" }).optional(),
        pixInstructions: z
            .string()
            .max(140, { message: "Use no máximo 140 caracteres" })
            .optional(),
    })
    .superRefine((pay, ctx) => {
        const temPix = Boolean(pay.pixKey?.trim());
        const camposBanco = [pay.bankName, pay.accountName, pay.accountNumber];
        const temBanco = Boolean(pay.bankName?.trim() || pay.accountNumber?.trim());

        if (!temPix && !temBanco) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["pixKey"],
                message: "Informe uma chave Pix ou os dados bancários",
            });
            return;
        }

        if (temPix) {
            const erro = erroChavePix(pay.pixKeyType, pay.pixKey ?? "");
            if (erro) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: [pay.pixKeyType ? "pixKey" : "pixKeyType"],
                    message: erro,
                });
            }
        }

        if (temBanco) {
            (["bankName", "accountName", "accountNumber"] as const).forEach(
                (campo, i) => {
                    if (!camposBanco[i]?.trim()) {
                        ctx.addIssue({
                            code: z.ZodIssueCode.custom,
                            path: [campo],
                            message: "Complete os dados bancários",
                        });
                    }
                }
            );
        }
    });

const DiscountDetailsSchema = z.object({
    amount: fieldValidators.stringToNumberWithMax,
    amountType: fieldValidators.string,
});

const TaxDetailsSchema = z.object({
    amount: fieldValidators.stringToNumberWithMax,
    taxID: fieldValidators.string,
    amountType: fieldValidators.string,
});

const ShippingDetailsSchema = z.object({
    cost: fieldValidators.stringToNumberWithMax,
    costType: fieldValidators.string,
});

const SignatureSchema = z.object({
    data: fieldValidators.string,
    // Interpolated into a Google Fonts URL during PDF generation, so it is
    // restricted to the fonts the UI actually offers.
    fontFamily: z
        .enum(SIGNATURE_FONTS.map((font) => font.name) as [string, ...string[]])
        .optional(),
});

/**
 * Presentation options. Every field optional with a default so existing saved
 * invoices keep validating.
 */
const ThemeSchema = z.object({
    // Restricted to a hex literal: the value is interpolated into inline
    // styles in the templates, including in the PDF.
    accentColor: z
        .string()
        .regex(/^#[0-9a-fA-F]{6}$/, { message: "Use uma cor hexadecimal, ex.: #4F46E5" })
        .optional(),
    fontId: z
        .enum(["outfit", "plexSans", "sourceSerif", "plexMono"])
        .optional(),
    // "spacious" is new; the two older values still validate, so invoices
    // saved before it existed keep loading.
    density: z.enum(["compact", "comfortable", "spacious"]).optional(),
});

const InvoiceDetailsSchema = z.object({
    theme: ThemeSchema.optional(),
    invoiceLogo: imageDataUrl.optional(),
    invoiceNumber: fieldValidators.stringMin1,
    invoiceDate: fieldValidators.date,
    dueDate: fieldValidators.date,
    purchaseOrderNumber: fieldValidators.stringOptional,
    currency: fieldValidators.string,
    language: fieldValidators.string,
    items: z.array(ItemSchema),
    paymentInformation: PaymentInformationSchema.optional(),
    taxDetails: TaxDetailsSchema.optional(),
    discountDetails: DiscountDetailsSchema.optional(),
    shippingDetails: ShippingDetailsSchema.optional(),
    subTotal: fieldValidators.nonNegativeNumber,
    totalAmount: fieldValidators.nonNegativeNumber,
    totalAmountInWords: fieldValidators.string,
    additionalNotes: fieldValidators.stringOptional,
    paymentTerms: fieldValidators.stringMin1,
    signature: SignatureSchema.optional(),
    updatedAt: fieldValidators.stringOptional,
    pdfTemplate: z.number(),
});

const InvoiceSchema = z.object({
    sender: InvoiceSenderSchema,
    receiver: InvoiceReceiverSchema,
    details: InvoiceDetailsSchema,
});

export { InvoiceSchema, ItemSchema };
