import { LoginForm } from "@/components/auth/login-form";
import { WHATSAPP_LOGIN } from "@/lib/google-auth";

type Props = { searchParams: Promise<{ error?: string | string[] }> };

export default async function LoginPage({ searchParams }: Props) {
  const { error } = await searchParams;
  return <LoginForm error={typeof error === "string" ? error : undefined} showWhatsApp={WHATSAPP_LOGIN} />;
}
