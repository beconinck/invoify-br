"use client";

import { useTranslations } from "next-intl";

import { useState } from "react";

// ShadCn
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from "@/components/ui/dialog";

// Components
import { BaseButton } from "@/app/components";

// Context
import { useInvoiceContext } from "@/contexts/InvoiceContext";

// Types
import { ExportTypes } from "@/types";

type InvoiceExportModalType = {
    children: React.ReactNode;
};

const InvoiceExportModal = ({ children }: InvoiceExportModalType) => {
    const tUi = useTranslations("ui");
    const [open, setOpen] = useState(false);

    const { invoicePdfLoading, exportInvoiceAs } = useInvoiceContext();
    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>{children}</DialogTrigger>

            <DialogContent>
                <DialogHeader>
                    <DialogTitle>{tUi("exportTitle")}</DialogTitle>
                    <DialogDescription>
                        {tUi("exportDescription")}
                    </DialogDescription>
                </DialogHeader>

                {/* Export options here */}

                {/*
                 * XLSX is deliberately absent: the server-side case for it has
                 * been commented out, so the button only ever produced an
                 * error. See the note in exportInvoiceService.
                 */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                    <BaseButton
                        tooltipLabel={tUi("exportJson")}
                        variant="outline"
                        className="w-full"
                        disabled={invoicePdfLoading}
                        onClick={() => exportInvoiceAs(ExportTypes.JSON)}
                    >
                        JSON
                    </BaseButton>
                    <BaseButton
                        tooltipLabel={tUi("exportCsv")}
                        variant="outline"
                        className="w-full"
                        disabled={invoicePdfLoading}
                        onClick={() => exportInvoiceAs(ExportTypes.CSV)}
                    >
                        CSV
                    </BaseButton>

                    <BaseButton
                        tooltipLabel={tUi("exportXml")}
                        variant="outline"
                        className="w-full"
                        disabled={invoicePdfLoading}
                        onClick={() => exportInvoiceAs(ExportTypes.XML)}
                    >
                        XML
                    </BaseButton>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default InvoiceExportModal;
