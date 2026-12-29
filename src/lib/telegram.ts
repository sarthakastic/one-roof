import { apiFetch } from "@/lib/api";

export type TelegramStatus = { available: boolean; connected: boolean };

export const getTelegram = () => apiFetch<TelegramStatus>("/me/telegram");
/** The link works once, for 10 minutes. */
export const createTelegramLink = () => apiFetch<{ url: string }>("/me/telegram/link", { method: "POST" });
export const disconnectTelegram = () => apiFetch<void>("/me/telegram", { method: "DELETE" });
