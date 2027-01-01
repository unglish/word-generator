import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe.each(["yule", "nye"])("%s link previews", (card) => {
  const page = `https://unglish.co.uk/${card}/`;
  const poster = new URL(`${card}-og-card.png`, page).href;
  const html = readFileSync(new URL(`../${card}.html`, import.meta.url), "utf8");
  const head = html.split("</head>")[0];

  // Check the static markup that link previews receive before any scripts run.
  const tags = Array.from(head.matchAll(/<(?:link|meta)\b[^>]*>/g), ([tag]) =>
    Object.fromEntries(Array.from(tag.matchAll(/([\w-]+)="([^"]*)"/g), ([, key, value]) => [key, value])),
  );

  function metadata(key: string): string {
    const matches = tags.filter((tag) => (tag.property ?? tag.name ?? tag.rel) === key);
    expect(matches, key).toHaveLength(1);
    const value = matches[0].content ?? matches[0].href;
    expect(value, key).toMatch(/\S/);
    return value;
  }

  it("points search and social cards to the public page without a personal query", () => {
    expect(metadata("canonical")).toBe(page);
    expect(metadata("og:url")).toBe(page);
  });

  it("uses the same title and description for search and sharing", () => {
    const titles = Array.from(head.matchAll(/<title>([^<]+)<\/title>/g), ([, title]) => title);
    expect(titles).toHaveLength(1);
    for (const platform of ["og", "twitter"]) {
      expect(metadata(`${platform}:title`)).toBe(titles[0]);
      expect(metadata(`${platform}:description`)).toBe(metadata("description"));
    }
  });

  it("shares one accessible large image with the dimensions of the actual poster", () => {
    expect(metadata("twitter:card")).toBe("summary_large_image");
    expect(metadata("twitter:image:alt")).toBe(metadata("og:image:alt"));
    for (const key of ["og:image", "og:image:secure_url", "twitter:image"]) {
      expect(metadata(key)).toBe(poster);
    }
    const png = readFileSync(new URL(`../${card}-og-card.png`, import.meta.url));
    expect(metadata("og:image:type")).toBe("image/png");
    expect(metadata("og:image:width")).toBe(String(png.readUInt32BE(16)));
    expect(metadata("og:image:height")).toBe(String(png.readUInt32BE(20)));
  });
});
