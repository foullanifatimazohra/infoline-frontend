/** The API's phone rule: 7–15 digits, plus `+ ( ) - .` and spaces. */
export const isValidPhone = (value: string): boolean =>
  /^[\d+(). -]+$/.test(value) && /^\d{7,15}$/.test(value.replace(/\D/g, ""));
