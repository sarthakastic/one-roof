/** Indian mobile numbers: 10 digits starting with 6-9. */
export function isValidIndianMobile(digits: string) {
  return /^[6-9]\d{9}$/.test(digits);
}

export function toE164(digits: string) {
  return `+91${digits}`;
}

export function formatIndianPhone(e164: string) {
  const digits = e164.replace(/^\+91/, "");
  return `+91 ${digits.slice(0, 5)} ${digits.slice(5)}`;
}

/** Keep only digits, drop a pasted +91/91/0 prefix, cap at 10. */
export function cleanPhoneInput(value: string) {
  let digits = value.replace(/\D/g, "");
  if (digits.length > 10 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length > 10 && digits.startsWith("0")) digits = digits.slice(1);
  return digits.slice(0, 10);
}
