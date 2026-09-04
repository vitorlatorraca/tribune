import { cn } from "@/lib/utils";
import { useState } from "react";

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

export function UserAvatar({
  name,
  avatarUrl,
  size = 40,
  className,
}: {
  name: string;
  avatarUrl?: string | null;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (!avatarUrl || failed) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center rounded-full bg-floodlight text-sm font-bold text-white",
          className,
        )}
        style={{ width: size, height: size }}
        aria-hidden
      >
        {initials(name)}
      </div>
    );
  }

  return (
    <img
      src={avatarUrl}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 rounded-full object-cover bg-[#eef0f3]", className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}
