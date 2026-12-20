"use client";

import React from "react";

interface UserAvatarProps {
  src?: string | null;
  name: string;
  seed?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}

const AVATAR_PALETTES = [
  "bg-emerald-600 text-white",
  "bg-teal-600 text-white",
  "bg-cyan-600 text-white",
  "bg-sky-600 text-white",
  "bg-indigo-600 text-white",
  "bg-violet-600 text-white",
  "bg-rose-600 text-white",
  "bg-amber-600 text-white",
] as const;

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

const SIZE_CLASSES = {
  sm: "w-9 h-9 text-xs",
  md: "w-12 h-12 text-base",
  lg: "w-20 h-20 text-2xl",
};

export const UserAvatar: React.FC<UserAvatarProps> = ({
  src,
  name,
  seed,
  size = "lg",
  className = "",
}) => {
  if (src) {
    return (
      <img
        src={src}
        alt={`Zdjęcie profilowe: ${name}`}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover border-2 border-primary/30 ${className}`}
      />
    );
  }

  const paletteIndex = hashString(seed || name || "user") % AVATAR_PALETTES.length;
  const initials = getInitials(name);

  return (
    <div
      aria-label={`Awatar użytkownika ${name}`}
      className={`${SIZE_CLASSES[size]} ${AVATAR_PALETTES[paletteIndex]} rounded-full flex items-center justify-center font-semibold select-none border-2 border-primary/30 ${className}`}
    >
      {initials}
    </div>
  );
};
