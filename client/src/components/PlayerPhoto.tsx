import { playerPhotoUrl, plPlayerPhotoUrl } from "@/lib/players";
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

export function PlayerPhoto({
  name,
  apiFootballId,
  size = 40,
  className,
  rounded = "xl",
}: {
  name: string;
  /** Opta photo code (field name historical). */
  apiFootballId?: number | null;
  size?: number;
  className?: string;
  rounded?: "full" | "xl" | "lg";
}) {
  const src =
    (apiFootballId != null ? plPlayerPhotoUrl(apiFootballId) : null) ?? playerPhotoUrl(name);
  const [failed, setFailed] = useState(false);
  const radius =
    rounded === "full" ? "rounded-full" : rounded === "lg" ? "rounded-lg" : "rounded-xl";

  if (!src || failed) {
    return (
      <div
        className={cn(
          "flex shrink-0 items-center justify-center bg-[#eef0f3] text-[11px] font-bold text-ink",
          radius,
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
      src={src}
      alt=""
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      className={cn("shrink-0 object-cover object-top bg-[#eef0f3]", radius, className)}
      style={{ width: size, height: size }}
      onError={() => setFailed(true)}
    />
  );
}
