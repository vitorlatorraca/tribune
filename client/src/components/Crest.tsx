import { footballDataCrestUrl, resolveCrest } from "@/lib/crests";
import { cn } from "@/lib/utils";

export function Crest({
  slug,
  apiFootballId,
  name,
  size = 32,
  className,
}: {
  slug: string;
  apiFootballId?: number;
  name?: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={resolveCrest(slug, apiFootballId)}
      alt={name ? `${name} crest` : `${slug} crest`}
      width={size}
      height={size}
      className={cn("object-contain shrink-0", className)}
      loading="lazy"
      decoding="async"
      onError={(e) => {
        const img = e.currentTarget;
        const step = Number(img.dataset.fallback ?? "0");
        if (step === 0) {
          const fd = footballDataCrestUrl(slug);
          if (fd && !img.src.includes("football-data.org")) {
            img.dataset.fallback = "1";
            img.src = fd;
            return;
          }
        }
        if (step < 2 && apiFootballId) {
          img.dataset.fallback = "2";
          img.src = `https://media.api-sports.io/football/teams/${apiFootballId}.png`;
          return;
        }
        img.dataset.fallback = "3";
        img.style.visibility = "hidden";
      }}
    />
  );
}
