export function isValidVnPhone(phone: string): boolean {
  const cleaned = phone.replace(/[\s.-]/g, "");
  return /^0[35789]\d{8}$/.test(cleaned);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
