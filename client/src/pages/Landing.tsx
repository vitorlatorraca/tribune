import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/stores/auth";
import { Link, useNavigate } from "react-router-dom";

export function LandingPage() {
  const enterDemo = useAuthStore((s) => s.enterDemo);
  const navigate = useNavigate();

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "linear-gradient(160deg, #122746 0%, #1B3A6B 42%, #0f1c33 100%)",
        }}
      />
      <div
        className="absolute inset-0 opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(circle at 20% 20%, rgba(232,184,74,0.35), transparent 35%), radial-gradient(circle at 80% 10%, rgba(180,35,47,0.35), transparent 30%), linear-gradient(rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.04) 1px, transparent 1px)",
          backgroundSize: "auto, auto, 48px 48px, 48px 48px",
        }}
      />

      <div className="relative mx-auto flex min-h-dvh max-w-5xl flex-col px-6 py-8 text-white">
        <header className="flex items-center justify-between">
          <p className="font-display text-3xl italic tracking-tight">Tribune</p>
          <div className="flex gap-2">
            <Link to="/login">
              <Button variant="ghost" className="text-white hover:bg-white/10">
                Log in
              </Button>
            </Link>
            <Link to="/signup">
              <Button className="bg-white text-floodlight-deep hover:bg-white/90">
                Sign up
              </Button>
            </Link>
          </div>
        </header>

        <div className="my-auto max-w-2xl py-16">
          <p className="text-sm font-semibold uppercase tracking-[0.22em] text-chalk">
            Premier League 2026–27
          </p>
          <h1 className="mt-4 font-display text-5xl leading-[1.05] italic sm:text-6xl md:text-7xl">
            Tribune
          </h1>
          <p className="mt-4 max-w-xl text-lg text-white/80 sm:text-xl">
            The digital terrace — the newspaper that talks back.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/signup">
              <Button className="bg-attention hover:opacity-90">Join your club</Button>
            </Link>
            <Button
              variant="secondary"
              className="border-white/20 bg-white/10 text-white hover:bg-white/15"
              onClick={() => {
                enterDemo("arsenal");
                navigate("/my-club");
              }}
            >
              Preview Arsenal hub
            </Button>
          </div>
        </div>

        <p className="text-xs text-white/50">
          Feed · My Club · Transfer Window · Terrace · Fan ratings
        </p>
      </div>
    </div>
  );
}
