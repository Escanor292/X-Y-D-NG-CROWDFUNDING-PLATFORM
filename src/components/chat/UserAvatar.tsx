"use client";

import Link from "next/link";
import { User } from "lucide-react";

interface UserAvatarProps {
  src?: string;
  name: string;
  size?: "sm" | "md" | "lg";
  userId?: string;
  clickable?: boolean;
  /** Account was deleted — show a gray icon instead of a photo */
  deleted?: boolean;
}

export function UserAvatar({ src, name, size = "md", userId, clickable = false, deleted = false }: UserAvatarProps) {
  const sizeClasses = {
    sm: "h-8 w-8",
    md: "h-10 w-10",
    lg: "h-12 w-12",
  };

  const getInitials = (value?: string) => {
    const name = (value || "").trim();
    if (!name) return "?";
    const parts = name.split(" ").filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  const avatarContent = (
    <div
      className={`${sizeClasses[size]} flex-shrink-0 rounded-full ${deleted ? "bg-gray-200" : "bg-gradient-to-br from-primary/20 to-primary/10"} flex items-center justify-center overflow-hidden ${clickable && userId && !deleted ? "cursor-pointer hover:opacity-80 transition-opacity" : ""}
        }`}
    >
      {deleted ? (
        <User className={deleted ? `text-gray-400 ${size === "lg" ? "h-6 w-6" : size === "md" ? "h-5 w-5" : "h-4 w-4"}` : undefined} />
      ) : src ? (
        <img
          src={src}
          alt={name || "User"}
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-xs font-medium text-primary">
          {getInitials(name)}
        </span>
      )}
    </div>
  );

  if (clickable && userId && !deleted) {
    return (
      <Link href={`/profile/${userId}`} onClick={(e) => e.stopPropagation()}>
        {avatarContent}
      </Link>
    );
  }

  return avatarContent;
}
