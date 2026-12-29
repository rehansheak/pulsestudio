/** The few marks the app needs, cut from straight edges like everything else. */
export default function Glyph({ name, size = 18 }: { name: "play" | "stop" | "back"; size?: number }) {
  const d = { play: "M3 1 L17 9 L3 17 Z", stop: "M2 2 H16 V16 H2 Z", back: "M12 1 L4 9 L12 17 L15 14 L10 9 L15 4 Z" }[name];
  return (
    <svg width={size} height={size} viewBox="0 0 18 18" aria-hidden fill="currentColor">
      <path d={d} />
    </svg>
  );
}
