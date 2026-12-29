import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";

import ProfileOnboardingPage from "@/app/onboarding/profile/page";
import { Toaster } from "@/components/ui/sonner";
import type { Me } from "@/lib/api";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

import { GoogleAccount } from "./google-account";
import { LoginForm } from "./login-form";
import { WhatsAppNumber } from "./whatsapp-number";

const { router, auth } = vi.hoisted(() => ({
  router: { replace: vi.fn(), refresh: vi.fn() },
  auth: { signInWithOAuth: vi.fn(), linkIdentity: vi.fn(), signInWithOtp: vi.fn(), getSession: vi.fn() },
}));
vi.mock("next/navigation", () => ({ useRouter: () => router }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ auth }) }));

const me = { id: "asha", name: "Asha", phone: null, email: "asha@example.com", needs_profile: false } as Me;
const callback = () => `${window.location.origin}/auth/callback`;
const show = (ui: React.ReactNode) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      {ui}
      <Toaster />
    </QueryClientProvider>,
  );

beforeEach(() => {
  vi.resetAllMocks();
  window.history.replaceState(null, "", "/");
  window.matchMedia ??= vi.fn().mockReturnValue({ matches: false, addEventListener() {}, removeEventListener() {} });
  auth.getSession.mockResolvedValue({ data: { session: null } });
});

describe("LoginForm", () => {
  const google = () => screen.getByRole("button", { name: /Continue with Google|Opening Google/ });

  it("opens Google, always coming back to the same address", async () => {
    window.history.replaceState(null, "", "/login?next=%2Finvite%2Fabc");
    auth.signInWithOAuth.mockResolvedValue({ error: null });
    show(<LoginForm showWhatsApp={false} />);
    expect(screen.queryByLabelText("WhatsApp number")).not.toBeInTheDocument();
    expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Try the demo" })).toBeEnabled();

    await userEvent.click(google());
    expect(auth.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: { redirectTo: callback(), queryParams: { prompt: "select_account" } },
    });
    expect(google()).toBeDisabled();
  });

  it("can be tried again when Google doesn't open", async () => {
    auth.signInWithOAuth.mockResolvedValue({ error: { code: "validation_failed" } });
    show(<LoginForm showWhatsApp={false} />);
    await userEvent.click(google());
    expect(await screen.findByText("Google login didn't work. Please try again.")).toBeInTheDocument();
    expect(google()).toBeEnabled();
  });

  it("explains a cancelled login and ignores unknown reasons", () => {
    const { unmount } = show(<LoginForm showWhatsApp={false} error="cancelled" />);
    expect(screen.getByRole("alert")).toHaveTextContent("Google login was cancelled.");
    unmount();
    show(<LoginForm showWhatsApp={false} error="toString" />);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("still sends WhatsApp codes when that login is on", async () => {
    auth.signInWithOtp.mockResolvedValue({ error: null });
    show(<LoginForm showWhatsApp />);
    await userEvent.type(screen.getByLabelText("WhatsApp number"), "9812345678");
    await userEvent.click(screen.getByRole("button", { name: "Send code" }));
    expect(await screen.findByText("+91 98123 45678")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Continue with Google" })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Change number" }));
    expect(google()).toBeInTheDocument();
  });
});

describe("GoogleAccount", () => {
  it("shows the connected email", () => {
    show(<GoogleAccount me={me} />);
    expect(screen.getByText("asha@example.com")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("connects Google to an account that has none", async () => {
    auth.linkIdentity.mockResolvedValue({ error: null });
    show(<GoogleAccount me={{ ...me, email: null }} />);
    await userEvent.click(screen.getByRole("button", { name: "Connect Google" }));
    expect(auth.linkIdentity).toHaveBeenCalledWith(
      expect.objectContaining({ options: expect.objectContaining({ redirectTo: callback() }) }),
    );
  });

  it("explains a Google account that's already used, then cleans the address", async () => {
    window.history.replaceState(null, "", "/settings?google=taken");
    show(<GoogleAccount me={{ ...me, email: null }} />);
    expect(await screen.findByText(/already has its own One Roof account/)).toBeInTheDocument();
    expect(router.replace).toHaveBeenCalledWith("/settings");
  });
});

it("lets someone who joined with Google add a number", async () => {
  show(<WhatsAppNumber me={me} setMe={vi.fn()} />);
  expect(screen.getByRole("button", { name: "Add number" })).toBeInTheDocument();
});

it("suggests the name on the Google account", async () => {
  auth.getSession.mockResolvedValue({ data: { session: { user: { user_metadata: { full_name: "Asha Rao" } } } } });
  show(<ProfileOnboardingPage />);
  await waitFor(() => expect(screen.getByLabelText("Your name")).toHaveValue("Asha Rao"));
});
