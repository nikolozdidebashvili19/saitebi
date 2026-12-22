import sharp from "sharp";
import { describe, expect, it } from "vitest";
import { processImage } from "./images";

function photo(width: number, height: number, format: "jpeg" | "png" = "jpeg") {
  return sharp({ create: { width, height, channels: 3, background: { r: 180, g: 120, b: 90 } } })
    [format]()
    .toBuffer();
}

describe("processImage", () => {
  it("makes WebP sizes without upscaling", async () => {
    const result = await processImage(await photo(3000, 2000));
    expect(result.variants.map((v) => v.width)).toEqual([640, 1280, 1920]);
    expect((await sharp(result.variants[0].data).metadata()).format).toBe("webp");

    const small = await processImage(await photo(900, 600, "png"));
    expect(small.variants.map((v) => v.width)).toEqual([640, 900]);
  });

  it("strips EXIF, including GPS location", async () => {
    const withGps = await sharp(await photo(800, 600))
      .withExif({ IFD3: { GPSLatitudeRef: "N", GPSLatitude: "41/1 42/1 0/1" } })
      .jpeg()
      .toBuffer();
    expect((await sharp(withGps).metadata()).exif).toBeDefined();

    const result = await processImage(withGps);
    for (const v of result.variants) expect((await sharp(v.data).metadata()).exif).toBeUndefined();
  });

  it("applies camera rotation", async () => {
    const rotated = await sharp(await photo(800, 400)).withMetadata({ orientation: 6 }).jpeg().toBuffer();
    const result = await processImage(rotated);
    expect([result.width, result.height]).toEqual([400, 800]);
  });

  it("rejects files that are not images, whatever they claim to be", async () => {
    await expect(processImage(new TextEncoder().encode("<html>not a photo</html>"))).rejects.toMatchObject({
      details: { file: ["invalid_image"] },
    });
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" width="500" height="500"><script>alert(1)</script></svg>');
    await expect(processImage(svg)).rejects.toMatchObject({ details: { file: ["unsupported_format"] } });
  });

  it("rejects tiny images and decompression bombs", async () => {
    await expect(processImage(await photo(40, 40))).rejects.toMatchObject({ details: { file: ["image_too_small"] } });
    // 10000 x 10000 = 100 MP: small file, huge when decoded.
    const bomb = await sharp({ create: { width: 10_000, height: 10_000, channels: 3, background: "#fff" } })
      .png({ compressionLevel: 9 })
      .toBuffer();
    await expect(processImage(bomb)).rejects.toMatchObject({ code: "validation_failed" });
  }, 30_000);
});
