import { api } from "@/api/client";
import { Crest } from "@/components/Crest";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import { PL_TEAMS } from "@tribune/shared";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";

export function SelectClubPage() {
  const setUser = useAuthStore((s) => s.setUser);
  const enterDemo = useAuthStore((s) => s.enterDemo);
  const demoMode = useAuthStore((s) => s.demoMode);
  const navigate = useNavigate();
  const [selected, setSelected] = useState<string | null>(null);

  const teamsQuery = useQuery({
    queryKey: ["teams"],
    queryFn: api.teams,
    retry: false,
  });

  const clubs = useMemo(() => {
    if (teamsQuery.data?.teams?.length) {
      return teamsQuery.data.teams.map((t) => ({
        slug: t.slug,
        name: t.name,
        apiFootballId: t.apiFootballId,
      }));
    }
    return PL_TEAMS.map((t) => ({
      slug: t.slug,
      name: t.name,
      apiFootballId: t.apiFootballId,
    }));
  }, [teamsQuery.data]);

  const selectMutation = useMutation({
    mutationFn: (slug: string) => api.selectClub(slug),
    onSuccess: ({ user }) => {
      setUser(user);
      navigate("/dashboard");
    },
  });

  function confirm() {
    if (!selected) return;
    if (demoMode || teamsQuery.isError) {
      enterDemo(selected);
      navigate("/my-club");
      return;
    }
    selectMutation.mutate(selected);
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <p className="font-display text-3xl italic">Tribune</p>
      <h1 className="mt-3 text-2xl font-semibold">Choose your club</h1>
      <p className="mt-1 text-sm text-muted">
        One Premier League side for the 2026–27 season. You can change this later in settings.
      </p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
        {clubs.map((club) => {
          const active = selected === club.slug;
          return (
            <button
              key={club.slug}
              type="button"
              onClick={() => setSelected(club.slug)}
              className={cn(
                "flex flex-col items-center gap-2 rounded-2xl border bg-white px-3 py-4 text-center transition",
                active
                  ? "border-floodlight ring-2 ring-floodlight/25"
                  : "border-line hover:border-floodlight/40",
              )}
            >
              <Crest slug={club.slug} apiFootballId={club.apiFootballId} name={club.name} size={44} />
              <span className="text-sm font-semibold leading-tight">{club.name}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button disabled={!selected || selectMutation.isPending} onClick={confirm}>
          {selectMutation.isPending ? "Saving…" : "Continue"}
        </Button>
        {selectMutation.isError && (
          <p className="text-sm text-attention">
            {(selectMutation.error as Error).message}. Falling back to demo works via Continue when
            API is offline.
          </p>
        )}
      </div>
    </div>
  );
}
