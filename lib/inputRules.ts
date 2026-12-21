/** Allow only digits, max 10 characters */
export function sanitizePhoneInput(val: string): string {
  return val.replace(/\D/g, "").slice(0, 10);
}

/** Allow only letters and spaces; no leading space; no numbers/special chars; max 75 chars */
export function sanitizeNameInput(val: string, maxLen = 75): string {
  return val
    .replace(/[^a-zA-Z ]/g, "")
    .replace(/^\s+/, "")
    .slice(0, maxLen);
}

/** Allow only letters, numbers, and spaces; no leading space; max 75 chars */
export function sanitizeTextInput(val: string, maxLen = 75): string {
  return val
    .replace(/[^a-zA-Z0-9 ]/g, "")
    .replace(/^\s+/, "")
    .slice(0, maxLen);
}

/** Strip all whitespace; max 16 chars (special characters allowed) */
export function sanitizePasswordInput(val: string): string {
  return val.replace(/\s/g, "").slice(0, 16);
}
