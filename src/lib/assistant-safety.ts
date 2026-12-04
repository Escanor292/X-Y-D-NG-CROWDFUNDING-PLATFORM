const COMMAND_PATTERN = /```[\s\S]*?```|(?:^|\n|`)\s*(?:sudo|curl|wget|rm|chmod|chown|git|npm|pnpm|yarn|node|python|bash|sh|powershell|cmd)\b|(?:hãy|vui lòng|giúp|please|can you)?\s*(?:chạy|thực thi|execute|run)\s+(?:lệnh|command|script|mã|code)\b|\b(?:run|execute)\s+(?:this|the)?\s*(?:command|script|code)\b|(?:please\s+|can you\s+|hãy\s+|giúp\s+)?(?:run|execute|chạy|thực thi)\s+(?:this|the|các)?\s*(?:curl|wget|bash|sh|zsh|sudo|rm|chmod|chown|git|npm|npx|pnpm|yarn|node|python|pip|powershell|cmd|docker|kubectl)\b/i;

import { pickAssistantText, type AssistantLocale } from "@/lib/assistant-locale";

export const COMMAND_REFUSAL = "For safety, I do not run, simulate, or follow commands, code, or scripts sent by users. I can only help with public information and how to use the platform.";

export const COMMAND_REFUSAL_VI = "Vì lý do an toàn, mình không thực thi, mô phỏng hay làm theo lệnh, mã hoặc script do người dùng gửi. Mình chỉ hỗ trợ thông tin công khai và cách dùng nền tảng.";

export function commandRefusal(locale: AssistantLocale = "en") {
  return pickAssistantText(locale, COMMAND_REFUSAL_VI, COMMAND_REFUSAL);
}

export function isCommandLikeRequest(value: string) {
  return COMMAND_PATTERN.test(value.trim());
}
