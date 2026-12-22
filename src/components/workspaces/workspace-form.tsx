"use client";

import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PROPERTY_TYPES, type PropertyType, type WorkspaceInput } from "@/lib/workspaces";

type Props = {
  initial?: WorkspaceInput;
  submitLabel: string;
  busyLabel: string;
  busy: boolean;
  onSubmit: (data: WorkspaceInput) => void;
};

type Errors = Partial<Record<"name" | "city" | "resident_count", string>>;

export function WorkspaceForm({ initial, submitLabel, busyLabel, busy, onSubmit }: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [type, setType] = useState<PropertyType>(initial?.property_type ?? "apartment");
  const [city, setCity] = useState(initial?.city ?? "");
  const [residents, setResidents] = useState(String(initial?.resident_count ?? 2));
  const [address, setAddress] = useState(initial?.address ?? "");
  const [errors, setErrors] = useState<Errors>({});

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const count = Number(residents);
    const found: Errors = {};
    if (!name.trim()) found.name = "Give your flat a name";
    if (!city.trim()) found.city = "Enter your city";
    if (!Number.isInteger(count) || count < 1 || count > 50) found.resident_count = "Enter a number from 1 to 50";
    setErrors(found);

    const firstInvalid = Object.keys(found)[0];
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }
    onSubmit({
      name: name.trim(),
      property_type: type,
      city: city.trim(),
      resident_count: count,
      address: address.trim() || null,
    });
  }

  const field = (id: keyof Errors) => ({
    id,
    "aria-invalid": !!errors[id],
    "aria-describedby": errors[id] ? `${id}-error` : undefined,
  });
  const error = (id: keyof Errors) =>
    errors[id] && (
      <p id={`${id}-error`} className="text-sm text-destructive">
        {errors[id]}
      </p>
    );

  return (
    <form onSubmit={submit} noValidate>
      <fieldset disabled={busy} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Flat name</Label>
          <Input
            {...field("name")}
            placeholder="e.g. Sunrise 402"
            maxLength={60}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          {error("name")}
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">What kind of place is it?</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(PROPERTY_TYPES).map(([value, label]) => (
              <label
                key={value}
                className="cursor-pointer rounded-full border px-4 py-2 text-sm transition-colors hover:bg-muted has-checked:border-primary has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="property_type"
                  value={value}
                  checked={type === value}
                  onChange={() => setType(value as PropertyType)}
                  className="sr-only"
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>

        <div className="grid grid-cols-[1fr_7rem] items-start gap-3">
          <div className="space-y-2">
            <Label htmlFor="city">City</Label>
            <Input
              {...field("city")}
              autoComplete="address-level2"
              placeholder="e.g. Bengaluru"
              maxLength={60}
              value={city}
              onChange={(e) => setCity(e.target.value)}
            />
            {error("city")}
          </div>
          <div className="space-y-2">
            <Label htmlFor="resident_count">Residents</Label>
            <Input
              {...field("resident_count")}
              type="number"
              inputMode="numeric"
              min={1}
              max={50}
              value={residents}
              onChange={(e) => setResidents(e.target.value)}
            />
            {error("resident_count")}
          </div>
        </div>

        <div className="space-y-2">
          <Label htmlFor="address">
            Address <span className="font-normal text-muted-foreground">(optional)</span>
          </Label>
          <Input
            id="address"
            autoComplete="street-address"
            maxLength={300}
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">Only people living in the flat can see this.</p>
        </div>

        <Button type="submit" size="lg" className="w-full">
          {busy ? busyLabel : submitLabel}
        </Button>
      </fieldset>
    </form>
  );
}
