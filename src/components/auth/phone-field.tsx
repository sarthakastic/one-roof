"use client";

import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cleanPhoneInput } from "@/lib/phone";

type Props = {
  id?: string;
  label?: string;
  value: string;
  onChange: (digits: string) => void;
  disabled?: boolean;
};

export function PhoneField({ id = "phone", label = "WhatsApp number", value, onChange, disabled }: Props) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex items-center rounded-md border bg-background focus-within:ring-2 focus-within:ring-ring/50">
        <span className="select-none border-r px-3 text-sm text-muted-foreground">+91</span>
        <Input
          id={id}
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          placeholder="98123 45678"
          className="border-0 shadow-none focus-visible:ring-0"
          value={value}
          onChange={(e) => onChange(cleanPhoneInput(e.target.value))}
          disabled={disabled}
          autoFocus
        />
      </div>
    </div>
  );
}
