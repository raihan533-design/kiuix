// Turns a pasted video link into something playable in a 9:16 frame.
// Supports YouTube (watch/shorts/youtu.be), Vimeo, Google Drive share links,
// and direct video files (.mp4/.webm/.mov).

export type VideoEmbed =
  | { kind: "iframe"; src: string }
  | { kind: "file"; src: string }
  | { kind: "link"; src: string };

export function parseVideoUrl(raw: string): VideoEmbed | null {
  const url = raw.trim();
  if (!url) return null;

  const yt =
    url.match(/(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/) ??
    null;
  if (yt?.[1]) {
    return {
      kind: "iframe",
      src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0&playsinline=1`,
    };
  }

  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo?.[1]) {
    return {
      kind: "iframe",
      src: `https://player.vimeo.com/video/${vimeo[1]}?autoplay=1`,
    };
  }

  const drive = url.match(/drive\.google\.com\/file\/d\/([\w-]+)/);
  if (drive?.[1]) {
    return {
      kind: "iframe",
      src: `https://drive.google.com/file/d/${drive[1]}/preview`,
    };
  }

  if (/\.(mp4|webm|mov)(\?|#|$)/i.test(url)) {
    return { kind: "file", src: url };
  }

  return { kind: "link", src: url };
}

/** Best-effort thumbnail for a video link (YouTube only); "" when unknown. */
export function videoThumbnail(raw: string): string {
  const yt = raw.match(
    /(?:youtube\.com\/(?:watch\?[^#]*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([\w-]{6,})/,
  );
  return yt?.[1] ? `https://i.ytimg.com/vi/${yt[1]}/hqdefault.jpg` : "";
}
