"use client";

import { usePathname, useRouter } from "next/navigation";
import { stopAllAudio } from "@/lib/audio";
import { buzz } from "@/lib/native";

const TABS = [
  { path: "/", label: "Today" },
  { path: "/labs", label: "Labs" },
  { path: "/book", label: "Book" },
  { path: "/ear", label: "Ear" },
];

export default function AppNavigation() {
  const pathname = usePathname().replace(/(.)\/$/, "$1");
  const router = useRouter();
  return (
    <nav className="nav" aria-label="Main">
      <div>
        {TABS.map((t) => {
          const here = pathname === t.path || (t.path !== "/" && pathname.startsWith(`${t.path}/`));
          return (
            <button
              key={t.path}
              aria-current={here ? "page" : undefined}
              onClick={() => {
                if (pathname === t.path) return window.scrollTo({ top: 0, behavior: "smooth" });
                stopAllAudio();
                buzz("tap");
                router.push(t.path);
              }}
            >
              {t.label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
