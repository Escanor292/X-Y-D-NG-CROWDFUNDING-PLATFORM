/**
 * Redacts personal identifiable information (PII) before sending free-form text
 * to cross-border AI providers (Gemini, OpenAI, Groq) under Law 91/2025/QH15.
 */
export function redactPiiForAi(input: string): string {
  if (!input) return "";
  return input
    // Email addresses
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email ẩn]")
    // Vietnamese 12-digit Citizen ID (CCCD)
    .replace(/\b0\d{11}\b/g, "[CCCD ẩn]")
    // Vietnamese phone numbers (+84 or 03/05/07/08/09...)
    .replace(/(?:\+84|84|0)(?:3|5|7|8|9)[\s.\-]?\d{3}[\s.\-]?\d{3}[\s.\-]?\d{2}\b/g, "[SĐT ẩn]")
    // Long numeric sequences (>= 10 digits) preceded by bank/account/CCCD keywords
    .replace(
      /(stk|số tài khoản|tài khoản|cccd|cmnd|hộ chiếu|passport)\s*[:#-]?\s*\d[\d\s.\-]{7,20}\d/gi,
      "$1: [dữ liệu nhạy cảm đã ẩn]",
    );
}
