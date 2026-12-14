import { ArrowRight, ShieldCheck, UserRound } from "lucide-react";
import { Link } from "react-router-dom";

const ACCESS_OPTIONS = [
  {
    title: "Admin Portal",
    description:
      "Manage appointments, clients, services, staff, payments, and salon settings.",
    action: "Continue to Admin Sign In",
    href: "/admin",
    icon: ShieldCheck,
    tone: "dark",
  },
  {
    title: "Client Portal",
    description:
      "Sign in or create an account to book appointments and manage your salon visits.",
    action: "Continue to Client Sign In",
    href: "/portal",
    icon: UserRound,
    tone: "light",
  },
] as const;

export function PortalAccessPage() {
  return (
    <section className="min-h-[70vh] bg-[#F3EDE4] px-5 py-16 sm:px-8 sm:py-24">
      <div className="mx-auto max-w-5xl">
        <header className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#9A7B56]">
            LUMIÈRE Private Access
          </p>
          <h1 className="mt-3 font-editorial text-4xl text-[#252321] sm:text-5xl">
            Choose your portal
          </h1>
          <p className="mt-4 text-sm leading-6 text-[#6B5D54] sm:text-base">
            Select the secure space that matches your visit.
          </p>
        </header>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {ACCESS_OPTIONS.map((option) => {
            const Icon = option.icon;
            const dark = option.tone === "dark";

            return (
              <article
                key={option.title}
                className={`flex min-h-72 flex-col rounded-[28px] border p-7 sm:p-9 ${
                  dark
                    ? "border-[#252321] bg-[#252321] text-[#F3EDE4]"
                    : "border-[#E2D8CD] bg-white/80 text-[#252321]"
                }`}
              >
                <span
                  className={`grid h-12 w-12 place-items-center rounded-full ${
                    dark
                      ? "bg-[#C6A77B] text-[#252321]"
                      : "bg-[#F3EDE4] text-[#8D6A45]"
                  }`}
                >
                  <Icon size={21} />
                </span>
                <h2 className="mt-6 font-editorial text-3xl">{option.title}</h2>
                <p
                  className={`mt-3 flex-1 text-sm leading-6 ${
                    dark ? "text-white/70" : "text-[#6B5D54]"
                  }`}
                >
                  {option.description}
                </p>
                <Link
                  to={option.href}
                  className={`mt-7 inline-flex items-center justify-between gap-3 rounded-full px-5 py-3 text-xs font-semibold transition-colors ${
                    dark
                      ? "bg-[#C6A77B] text-[#252321] hover:bg-[#F3EDE4]"
                      : "bg-[#252321] text-[#F3EDE4] hover:bg-[#3D302C]"
                  }`}
                >
                  {option.action}
                  <ArrowRight size={15} />
                </Link>
              </article>
            );
          })}
        </div>

        <p className="mt-8 text-center text-xs text-[#8E7968]">
          <Link to="/" className="underline underline-offset-4 hover:text-[#252321]">
            Return to the LUMIÈRE website
          </Link>
        </p>
      </div>
    </section>
  );
}
