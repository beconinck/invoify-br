// React-email
import {
    Html,
    Body,
    Head,
    Heading,
    Hr,
    Container,
    Preview,
    Section,
    Text,
    Img,
} from "@react-email/components";
import { Tailwind } from "@react-email/tailwind";

// Variables
import { BASE_URL } from "@/lib/variables";

type SendPdfEmailProps = {
    invoiceNumber: string;
};

export default function SendPdfEmail({ invoiceNumber }: SendPdfEmailProps) {
    const logo = `${BASE_URL}/assets/img/invoify-logo.png`;
    return (
        <Html>
            <Head />
            <Preview>
                Sua fatura n.º {invoiceNumber} está em anexo
            </Preview>
            <Tailwind>
                <Body className="bg-gray-100">
                    <Container>
                        <Section className="bg-white border-black-950 my-10 px-10 py-4 rounded-md">
                            <Img
                                src={logo}
                                alt="Logo Invoify"
                                width={200}
                                height={120}
                            />
                            <Heading className="leading-tight">
                                Sua fatura chegou
                            </Heading>

                            <Text>
                                Segue em anexo, em PDF, a fatura{" "}
                                <b>n.º {invoiceNumber}</b>. Se ela tiver QR
                                Code Pix, é só abrir o app do banco e ler o
                                código para pagar.
                            </Text>

                            <Hr />

                            <Text>
                                Qualquer dúvida, é só responder este e-mail.
                                <br />
                                Obrigado!
                            </Text>
                        </Section>
                    </Container>
                </Body>
            </Tailwind>
        </Html>
    );
}
