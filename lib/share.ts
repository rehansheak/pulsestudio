// Turn a finished piece into a sound file and hand it to whoever you like.
import { Directory, Filesystem } from "@capacitor/filesystem";
import { Share } from "@capacitor/share";
import { renderToBuffer } from "./audio";
import { isNative } from "./native";
import { type Rendered, toClip } from "./tune";
import { encodeWav } from "./wav";

/** Returns false if the person closed the share sheet or the browser can't save files. */
export async function sharePiece(name: string, piece: Rendered): Promise<boolean> {
  const buffer = await renderToBuffer(toClip(piece).events, piece.length + 1.5);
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
