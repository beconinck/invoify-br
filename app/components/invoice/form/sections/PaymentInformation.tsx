"use client";

// RHF
import { useFormContext } from "react-hook-form";

// Components
import { FormInput, FormTextarea, Subheading } from "@/app/components";

// ShadCn
import {
    FormControl,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from "@/components/ui/form";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

// Contexts
import { useTranslationContext } from "@/contexts/TranslationContext";

// Brasil
import { PIX_KEY_TYPES } from "@/lib/br/pix";

/** Placeholder de cada tipo de chave, para orientar o formato esperado. */
const PIX_KEY_EXAMPLES: Record<string, string> = {
    cpf: "000.000.000-00",
    cnpj: "00.000.000/0000-00",
    email: "voce@empresa.com.br",
    phone: "(47) 99999-1234",
    random: "123e4567-e89b-12d3-a456-426614174000",
};

/**
 * Pagamento: Pix primeiro (o meio mais usado no Brasil) e transferência
 * bancária como opção. A validação (ao menos um dos dois, chave válida para o
 * tipo escolhido) fica no schema, então vale igual no navegador e na API.
 */
const PaymentInformation = () => {
    const { _t } = useTranslationContext();
    const { control, watch } = useFormContext();
    const pixKeyType = watch("details.paymentInformation.pixKeyType");

    return (
        <section className="flex flex-col gap-6">
            <div>
                <Subheading>{_t("form.steps.paymentInfo.pixHeading")}:</Subheading>
                <p className="mt-1 text-sm text-muted-foreground">
                    {_t("form.steps.paymentInfo.pixHint")}
                </p>
                <div className="mt-5 grid grid-cols-1 gap-5 @xl:grid-cols-2">
                    <FormField
                        control={control}
                        name="details.paymentInformation.pixKeyType"
                        render={({ field }) => (
                            <FormItem className="w-full min-w-0">
                                <FormLabel>
                                    {`${_t("form.steps.paymentInfo.pixKeyType")}:`}
                                </FormLabel>
                                <Select
                                    value={field.value || undefined}
                                    onValueChange={field.onChange}
                                >
                                    <FormControl>
                                        <SelectTrigger className="w-full">
                                            <SelectValue
                                                placeholder={_t(
                                                    "form.steps.paymentInfo.pixKeyTypePlaceholder"
                                                )}
                                            />
                                        </SelectTrigger>
                                    </FormControl>
                                    <SelectContent>
                                        {PIX_KEY_TYPES.map((type) => (
                                            <SelectItem key={type} value={type}>
                                                {_t(
                                                    `form.steps.paymentInfo.pixKeyTypes.${type}`
                                                )}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <FormMessage />
                            </FormItem>
                        )}
                    />
                    <FormInput
                        name="details.paymentInformation.pixKey"
                        label={_t("form.steps.paymentInfo.pixKey")}
                        placeholder={
                            PIX_KEY_EXAMPLES[pixKeyType] ??
                            _t("form.steps.paymentInfo.pixKeyPlaceholder")
                        }
                        autoComplete="off"
                        vertical
                    />
                </div>
                <div className="mt-5">
                    <FormTextarea
                        name="details.paymentInformation.pixInstructions"
                        label={_t("form.steps.paymentInfo.pixInstructions")}
                        placeholder={_t(
                            "form.steps.paymentInfo.pixInstructionsPlaceholder"
                        )}
                        maxLength={140}
                    />
                </div>
            </div>

            <div>
                <Subheading>{_t("form.steps.paymentInfo.bankHeading")}:</Subheading>
                <div className="mt-5 grid grid-cols-1 gap-5 @xl:grid-cols-2">
                    <FormInput
                        name="details.paymentInformation.bankName"
                        label={_t("form.steps.paymentInfo.bankName")}
                        placeholder={_t("form.steps.paymentInfo.bankNamePlaceholder")}
                        vertical
                    />
                    <FormInput
                        name="details.paymentInformation.accountName"
                        label={_t("form.steps.paymentInfo.accountName")}
                        placeholder={_t("form.steps.paymentInfo.accountNamePlaceholder")}
                        vertical
                    />
                    <FormInput
                        name="details.paymentInformation.accountNumber"
                        label={_t("form.steps.paymentInfo.accountNumber")}
                        placeholder={_t("form.steps.paymentInfo.accountNumberPlaceholder")}
                        vertical
                    />
                </div>
            </div>
        </section>
    );
};

export default PaymentInformation;
