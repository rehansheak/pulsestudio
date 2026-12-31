import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Metadata } from "next";
import { APP_NAME } from "@/lib/brand";

export const metadata: Metadata = { title: `Licenses, ${APP_NAME}` };

const PARTS = readFileSync(join(process.cwd(), "app/licenses/all.txt"), "utf8")
  .split(/^== (.+) ==$/m)
  .slice(1);

export default function LicensesPage() {
  return (
    <main>
      <article className="reading">
        <h1 className="title">Licenses</h1>
        <p>{APP_NAME} is built with free code and lettering. These are the licenses that come with them.</p>
        {PARTS.map((name, i) =>
          i % 2 ? null : (
            <details key={name}>
              <summary>{name}</summary>
              <pre>{PARTS[i + 1]!.trim()}</pre>
            </details>
          )
        )}
      </article>
    </main>
  );
}
