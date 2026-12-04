import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Format currency: 1.000.000 VNĐ
 */
export function formatVND(amount: any) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) return "0 VNĐ";
  return new Intl.NumberFormat("vi-VN", {
    style: "decimal",
    minimumFractionDigits: 0,
  }).format(numericAmount) + " VNĐ";
}

/**
 * Format currency (legacy name, kept for compatibility)
 */
export const formatCurrency = formatVND;

/**
 * Format a date: DD/MM/YYYY
 */
export function formatDate(date: string | Date) {
  if (!date) return "N/A";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "N/A";

  return new Intl.DateTimeFormat("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

/**
 * Format date and time: DD/MM/YYYY HH:mm
 */
export function formatFullDateTime(date: string | Date) {
  if (!date) return "N/A";
  const d = new Date(date);
  if (isNaN(d.getTime())) return "N/A";

  const dayMonthYear = formatDate(d);
  const time = d.toLocaleTimeString("vi-VN", { hour: '2-digit', minute: '2-digit' });
  return `${dayMonthYear} ${time}`;
}

/**
 * Format an amount for an input, grouping every 3 digits
 * Example: 1000000 -> "1.000.000"
 */
export function formatNumberInput(value: string | number): string {
  const numericValue = String(value).replace(/\D/g, "");
  if (!numericValue) return "";
  return Number(numericValue).toLocaleString("de-DE");
}

/**
 * Parse a formatted input back to an integer
 * Example: "1.000.000" -> 1000000
 */
export function parseNumberInput(value: string): number {
  const numericValue = value.replace(/\D/g, "");
  return numericValue ? Number(numericValue) : 0;
}

/**
 * Format time for chat messages: HH:mm
 */
export function formatTime(date: Date): string {
  return new Intl.DateTimeFormat("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

/**
 * Format relative time for chat: "2 minutes ago", "1 hour ago", and so on.
 */
export function formatDistanceToNow(date: Date): string {
  const now = new Date();
  const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (diffInSeconds < 60) {
    return "Just now";
  }

  const diffInMinutes = Math.floor(diffInSeconds / 60);
  if (diffInMinutes < 60) {
    return `${diffInMinutes} ${diffInMinutes === 1 ? "minute" : "minutes"} ago`;
  }

  const diffInHours = Math.floor(diffInMinutes / 60);
  if (diffInHours < 24) {
    return `${diffInHours} ${diffInHours === 1 ? "hour" : "hours"} ago`;
  }

  const diffInDays = Math.floor(diffInHours / 24);
  if (diffInDays < 7) {
    return `${diffInDays} ${diffInDays === 1 ? "day" : "days"} ago`;
  }

  const diffInWeeks = Math.floor(diffInDays / 7);
  if (diffInWeeks < 4) {
    return `${diffInWeeks} ${diffInWeeks === 1 ? "week" : "weeks"} ago`;
  }

  const diffInMonths = Math.floor(diffInDays / 30);
  if (diffInMonths < 12) {
    return `${diffInMonths} ${diffInMonths === 1 ? "month" : "months"} ago`;
  }

  const diffInYears = Math.floor(diffInDays / 365);
  return `${diffInYears} ${diffInYears === 1 ? "year" : "years"} ago`;
}

/**
 * Spell a VND amount in English words.
 * Example: 1_000_000 → "One million dong"
 */
const _ONES_EN = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
const _TEENS_EN = ["ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"];
const _TENS_EN = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"];
const _GROUP_EN = ["", "thousand", "million", "billion"];

function _readGroup(n: number): string {
  if (n === 0) return "";
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  const parts: string[] = [];
  if (hundreds > 0) parts.push(`${_ONES_EN[hundreds]} hundred`);
  if (rest >= 20) {
    const tens = Math.floor(rest / 10);
    const ones = rest % 10;
    parts.push(ones ? `${_TENS_EN[tens]}-${_ONES_EN[ones]}` : _TENS_EN[tens]);
  } else if (rest >= 10) {
    parts.push(_TEENS_EN[rest - 10]);
  } else if (rest > 0) {
    parts.push(_ONES_EN[rest]);
  }
  return parts.join(" ");
}

export function numberToVietnameseWords(amount: number): string {
  const n = Math.round(Math.abs(amount));
  if (n === 0) return "Zero dong";
  const groups: number[] = [];
  let tmp = n;
  while (tmp > 0) {
    groups.push(tmp % 1000);
    tmp = Math.floor(tmp / 1000);
  }
  const parts: string[] = [];
  for (let i = groups.length - 1; i >= 0; i--) {
    if (groups[i] === 0) continue;
    const text = _readGroup(groups[i]);
    parts.push(i > 0 ? `${text} ${_GROUP_EN[i]}` : text);
  }
  const result = parts.join(" ").replace(/\s+/g, " ").trim();
  return result.charAt(0).toUpperCase() + result.slice(1) + " dong";
}

/**
 * Mask an email: nguyenvan@example.com → n*****n@e****e.com
 */
export function maskEmail(email: string | null | undefined): string {
  if (!email) return "";
  const [local, domain] = email.split("@");
  if (!domain) return email;
  const maskedLocal = local.length <= 2
    ? local[0] + "*"
    : local[0] + "*".repeat(local.length - 2) + local[local.length - 1];
  const [domainName, ...tld] = domain.split(".");
  const maskedDomain = domainName.length <= 2
    ? domainName[0] + "*"
    : domainName[0] + "*".repeat(domainName.length - 2) + domainName[domainName.length - 1];
  return `${maskedLocal}@${maskedDomain}.${tld.join(".")}`;
}

/**
 * Mask a phone number: 0912345678 → 091***5678
 */
export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  const p = phone.replace(/\s+/g, "");
  if (p.length < 6) return p;
  return p.slice(0, 3) + "*".repeat(p.length - 6) + p.slice(-3);
}

/**
 * Extracts plain text from TipTap JSON for preview descriptions.
 */
export function extractTextFromDescription(description: string): string {
  if (!description) return "";

  try {
    const parsed = JSON.parse(description);
    if (parsed?.type === "doc" && Array.isArray(parsed.content)) {
      // Find the first paragraph
      const firstPara = parsed.content.find(
        (node: any) => node.type === "paragraph" && node.content?.length > 0
      );
      if (firstPara) {
        return firstPara.content.map((n: any) => n.text || "").join("");
      }
      return "";
    }
  } catch {
    // Not JSON, fall through
  }

  return description;
}
