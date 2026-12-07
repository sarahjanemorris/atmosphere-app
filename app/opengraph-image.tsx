import { ImageResponse } from "next/og";
import { APP_NAME, APP_TAGLINE } from "@/lib/app-name";

// The picture shown when someone shares the app's link, in the app's style.
export const alt = `${APP_NAME}: share how you're feeling on Bluesky`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const INK = "#2a1547";

// Google Fonts sends TTF files (which the image renderer needs) when asked
// without a browser user agent. If the fonts can't be fetched, the image is
// still made with the default font.
async function googleFont(family: string, weight = 400): Promise<ArrayBuffer | null> {
  try {
    const css = await (
      await fetch(`https://fonts.googleapis.com/css2?family=${family}:wght@${weight}`)
    ).text();
    const url = css.match(/src: url\((.+?)\) format\('(opentype|truetype)'\)/)?.[1];
    return url ? await (await fetch(url)).arrayBuffer() : null;
  } catch {
    return null;
  }
}

export default async function Image() {
  const [bubbles, fredoka] = await Promise.all([
    googleFont("Rubik+Bubbles"),
    googleFont("Fredoka", 600),
  ]);
  const fonts = [
    bubbles && { name: "Rubik Bubbles", data: bubbles, weight: 400 as const },
    fredoka && { name: "Fredoka", data: fredoka, weight: 600 as const },
  ].filter((f) => !!f);

  const bubble = (left: number, top: number, d: number, color: string) => (
    <div
      style={{
        position: "absolute",
        left,
        top,
        width: d,
        height: d,
        borderRadius: d,
        background: color,
        border: `4px solid ${INK}`,
        boxShadow: `5px 5px 0 ${INK}`,
      }}
    />
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(135deg, #ffe4f2 0%, #d9f6ff 50%, #fff6d6 100%)",
          fontFamily: "Fredoka",
          position: "relative",
        }}
      >
        {bubble(70, 70, 90, "#f9a8d4")}
        {bubble(1040, 90, 60, "#67e8f9")}
        {bubble(110, 470, 54, "#fde047")}
        {bubble(1010, 450, 100, "#c4b5fd")}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            background: "white",
            border: `5px solid ${INK}`,
            borderRadius: 48,
            boxShadow: `12px 12px 0 ${INK}`,
            padding: "50px 80px",
            maxWidth: 860,
          }}
        >
          <div
            style={{
              fontFamily: "Rubik Bubbles",
              fontSize: 150,
              lineHeight: 1.1,
              backgroundImage: "linear-gradient(135deg, #ec4899, #a855f7 50%, #06b6d4)",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            {APP_NAME}
          </div>
          <div
            style={{
              marginTop: 16,
              fontSize: 38,
              color: INK,
              textAlign: "center",
              lineHeight: 1.3,
            }}
          >
            {APP_TAGLINE}
          </div>
          <div
            style={{
              marginTop: 30,
              display: "flex",
              background: "linear-gradient(180deg, #f472b6, #db2777)",
              color: "white",
              fontSize: 30,
              letterSpacing: 1,
              textTransform: "uppercase",
              padding: "14px 40px",
              borderRadius: 999,
              border: "3px solid #831843",
              borderBottomWidth: 10,
            }}
          >
            Get your {APP_NAME} →
          </div>
        </div>
      </div>
    ),
    { ...size, fonts },
  );
}
