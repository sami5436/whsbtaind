import { ImageResponse } from "next/og";

export const alt = "WHSBTAIND — where has sami been to already in north dallas";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * Satori needs real font data, and google's css api hands back truetype when
 * the request has no browser user-agent. Runs at build time; a miss just falls
 * back to the default face rather than failing the build.
 */
async function mono(weight: 400 | 700): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(
      `https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@${weight}`,
    );
    if (!css.ok) return null;

    const url = (await css.text()).match(/src:\s*url\((https:[^)]+)\)/)?.[1];
    if (!url) return null;

    const file = await fetch(url);
    return file.ok ? await file.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/** The card people see when the link gets sent around. */
export default async function OpengraphImage() {
  const [regular, bold] = await Promise.all([mono(400), mono(700)]);

  const fonts =
    regular && bold
      ? ([
          { name: "JetBrains Mono", data: regular, weight: 400 as const, style: "normal" as const },
          { name: "JetBrains Mono", data: bold, weight: 700 as const, style: "normal" as const },
        ])
      : undefined;

  const family = fonts ? "JetBrains Mono" : undefined;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#ffffff",
          color: "#111111",
          fontFamily: family,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: "0 90px",
        }}
      >
        <div style={{ fontSize: 96, fontWeight: 700, letterSpacing: 14 }}>
          WHSBTAIND
        </div>
        <div style={{ fontSize: 36, color: "#8a8a8a", marginTop: 28 }}>
          where has sami been to already in north dallas
        </div>
        <div style={{ fontSize: 28, color: "#b8b8b8", marginTop: 60 }}>
          /add coffee · /add food · /view · /map
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
