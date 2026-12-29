// Turn a finished piece into a sound file and hand it to whoever you like.
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { renderToBuffer } from "./audio";
import { isNative } from "./native";
import type { Clip } from "./sound";
import { type Rendered, toClip } from "./tune";
import { encodeWav } from "./wav";

/** Returns false if the person closed the share sheet or the browser can't save files. */
export const sharePiece = (name: string, piece: Rendered) => shareClip(name, toClip(piece));

export async function shareClip(name: string, clip: Clip): Promise<boolean> {
  const buffer = await renderToBuffer(clip.events, clip.length + 1.2);
  const bytes = encodeWav(buffer.getChannelData(0), buffer.sampleRate);
  const file = `${name.replace(/[^\p{L}\p{N} _-]/gu, "") || "My tune"}.wav`;
  if (isNative()) {
    let text = "";
    for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    const { uri } = await Filesystem.writeFile({ path: file, data: btoa(text), directory: Directory.Cache });
    try {
      await Share.share({ title: name, files: [uri] });
      return true;
    } catch {
      return false;
    }
  }
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: "audio/wav" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = file;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
}

/** Share a few words. Says how it went, so the button can tell you. */
export async function shareWords(text: string): Promise<"shared" | "copied" | "no"> {
  try {
    if (isNative()) return await Share.share({ text }), "shared";
    if (navigator.share && /Mobi|iPad/.test(navigator.userAgent)) return await navigator.share({ text }), "shared";
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "no";
  }
}
