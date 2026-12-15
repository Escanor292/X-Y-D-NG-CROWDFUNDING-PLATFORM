export type AssistantMarkVariant = "leaf" | "droplet";

type MarkProps = { className?: string };

/**
 * Lá robot: thóp nhọn hai đầu, có gân giữa và cuống ngắn nên đọc ra là chiếc lá,
 * không còn trùng dáng giọt nước của trợ lý Quick ask.
 */
export function LeafRobotMark({ className = "h-10 w-10" }: MarkProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden>
      <defs>
        <linearGradient id="am-leaf-body" x1="18" y1="8" x2="48" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="var(--app-fgreen, #86efac)" />
          <stop offset="0.45" stopColor="var(--app-pgreen, #22c55e)" />
          <stop offset="1" stopColor="var(--app-primary-hover, #15803d)" />
        </linearGradient>
        <linearGradient id="am-leaf-gloss" x1="22" y1="12" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* phiến lá: nhọn ở đỉnh và đáy */}
      <path d="M32 4Q52 19 52 35Q52 50 32 58Q12 50 12 35Q12 19 32 4Z" fill="#f0fdf4" />
      <path d="M32 6.6Q49.4 20.4 49.4 35Q49.4 48.6 32 55.8Q14.6 48.6 14.6 35Q14.6 20.4 32 6.6Z" fill="url(#am-leaf-body)" stroke="#dcfce7" strokeWidth="1.4" strokeOpacity="0.95" />
      <path d="M32 6.6Q49.4 20.4 49.4 35Q49.4 48.6 32 55.8Q14.6 48.6 14.6 35Q14.6 20.4 32 6.6Z" fill="url(#am-leaf-gloss)" />
      {/* gân giữa và hai gân bên */}
      <path d="M32 9v44" stroke="#dcfce7" strokeWidth="1.7" strokeLinecap="round" strokeOpacity="0.85" fill="none" />
      <path d="M32 24l7 -6M32 33l8 -6M32 42l7 -6M32 24l-7 -6M32 33l-8 -6M32 42l-7 -6" stroke="#dcfce7" strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.65" fill="none" />
      {/* cuống lá */}
      <path d="M32 57v5" stroke="var(--app-primary-hover, #15803d)" strokeWidth="2.2" strokeLinecap="round" />
      <ellipse cx="25.9" cy="33.5" rx="4.8" ry="5" fill="#ffffff" />
      <ellipse cx="38.1" cy="33.5" rx="4.8" ry="5" fill="#ffffff" />
      <circle cx="26.7" cy="34.1" r="2.2" fill="#14532d" />
      <circle cx="38.9" cy="34.1" r="2.2" fill="#14532d" />
      <circle cx="27.5" cy="33.1" r="0.8" fill="#ffffff" />
      <circle cx="39.7" cy="33.1" r="0.8" fill="#ffffff" />
      <path d="M26.9 42.4c1.7 1.6 3.3 2.2 5.1 2.2s3.4-.6 5.1-2.2" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/**
 * Giọt nước robot: đầu nhọn, bụng tròn rộng, có vệt sáng và hai giọt bắn nhỏ hai bên
 * nên đọc ra ngay là nước, khác hẳn chiếc lá xanh của trợ lý nền tảng.
 */
export function DropletRobotMark({ compact = false }: { compact?: boolean }) {
  const size = compact ? "h-7 w-7" : "h-10 w-10";
  return (
    <svg viewBox="0 0 64 64" className={size} aria-hidden>
      <defs>
        <linearGradient id="am-drop-body" x1="22" y1="10" x2="44" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#67e8f9" />
          <stop offset="0.5" stopColor="var(--app-tblue, #22b8f0)" />
          <stop offset="1" stopColor="var(--app-dblue, #1d4ed8)" />
        </linearGradient>
        <linearGradient id="am-drop-gloss" x1="24" y1="12" x2="38" y2="34" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.75" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>
      {/* vệt nước loang dưới chân giọt */}
      <ellipse cx="32" cy="59.5" rx="14" ry="2.4" fill="#bfdbfe" opacity="0.55" />
      {/* thân giọt nước: đầu nhọn, bụng tròn rộng */}
      <path d="M32 3.5c3.7 7.2 8.7 14.7 12.9 21.3 3.4 5.3 5.2 9.7 5.2 14.2C50.1 50.6 42 58 32 58S13.9 50.6 13.9 39c0-4.5 1.8-8.9 5.2-14.2C23.3 18.2 28.3 10.7 32 3.5z" fill="#eff6ff" />
      <path d="M32 6.2c3.3 6.5 7.9 13.4 11.7 19.5 3.1 4.8 4.7 8.9 4.7 13.1C48.4 48 41 55 32 55S15.6 48 15.6 38.8c0-4.2 1.6-8.3 4.7-13.1C24.1 19.6 28.7 12.7 32 6.2z" fill="url(#am-drop-body)" stroke="#e0f2fe" strokeWidth="1.5" strokeOpacity="0.9" />
      <path d="M32 6.2c3.3 6.5 7.9 13.4 11.7 19.5 3.1 4.8 4.7 8.9 4.7 13.1C48.4 48 41 55 32 55S15.6 48 15.6 38.8c0-4.2 1.6-8.3 4.7-13.1C24.1 19.6 28.7 12.7 32 6.2z" fill="url(#am-drop-gloss)" />
      {/* vệt sáng cong ở má trái */}
      <path d="M24.2 26.6c-2.5 4.4-3.6 8-3.6 11.8" stroke="#ffffff" strokeWidth="2.1" strokeLinecap="round" strokeOpacity="0.6" fill="none" />
      <ellipse cx="25.9" cy="39.5" rx="4.9" ry="5.1" fill="#ffffff" />
      <ellipse cx="38.1" cy="39.5" rx="4.9" ry="5.1" fill="#ffffff" />
      <circle cx="26.7" cy="40.1" r="2.2" fill="#1e3a8a" />
      <circle cx="38.9" cy="40.1" r="2.2" fill="#1e3a8a" />
      <circle cx="27.5" cy="39.1" r="0.8" fill="#ffffff" />
      <circle cx="39.7" cy="39.1" r="0.8" fill="#ffffff" />
      <path d="M26.9 47.6c1.7 1.6 3.3 2.2 5.1 2.2s3.4-.6 5.1-2.2" stroke="#ffffff" strokeWidth="1.9" strokeLinecap="round" fill="none" />
      {/* hai giọt bắn nhỏ hai bên để đọc ra là nước */}
      <circle cx="11.6" cy="46.4" r="2.6" fill="#7dd3fc" />
      <circle cx="52.4" cy="48.6" r="2" fill="#93c5fd" />
      <circle cx="15.4" cy="53.6" r="1.4" fill="#bae6fd" />
    </svg>
  );
}

type AvatarProps = MarkProps & { variant: AssistantMarkVariant; src?: string; compact?: boolean };

/** Ảnh đại diện trợ lý: dùng ảnh admin tải lên nếu có, ngược lại dùng logo mặc định. */
export function AssistantMark({ variant, src, compact, className }: AvatarProps) {
  if (src) {
    return (
      <img src={src} alt="" aria-hidden className={`${className ?? (compact ? "h-7 w-7" : "h-10 w-10")} rounded-xl object-cover`} />
    );
  }
  return variant === "leaf" ? <LeafRobotMark className={className} /> : <DropletRobotMark compact={compact} />;
}
