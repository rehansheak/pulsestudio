import { type Theme, struckNotes } from "@/lib/tune";

/** The name, set in the tune's own rhythm: long notes get wide letters, short ones narrow. */
export default function TuneName({ name, theme }: { name: string; theme: Theme }) {
  const lengths = struckNotes(theme).map((n) => n.len);
  return (
    <span aria-label={name}>
      {[...name].map((c, i) => (
        <span key={i} aria-hidden style={{ fontStretch: `${Math.min(125, 62 + 18 * ((lengths[i % Math.max(1, lengths.length)] ?? 1) - 0.4))}%` }}>
          {c}
        </span>
      ))}
    </span>
  );
}
