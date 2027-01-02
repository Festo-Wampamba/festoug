// Generate only public portfolio covers. A versioned path lets the CDN cache
// a single encoding per URL without varying on browser or request headers.
import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const manifest = {};
const folder = "public/images/projects";
const widths = [384, 512, 640, 750, 960, 1200];
await mkdir("public/images/variants", { recursive: true });
for (const name of (await readdir(folder)).sort()) {
  if (!/^[a-z0-9-]+\.webp$/.test(name)) continue;
  const original = await readFile(folder + "/" + name);
  const { width, pages } = await sharp(original).metadata();
  if (!width || pages > 1) continue;
  const choices = [];
  for (const size of widths.filter((n) => n < width)) {
    const bytes = await sharp(original).resize(size).webp({ quality: 80 }).toBuffer();
    if (bytes.length >= original.length) continue;
    const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 20);
    const path = "/images/variants/" + hash + ".webp";
    await writeFile("public" + path, bytes);
    choices.push(path + " " + size + "w");
  }
  const src = "/images/projects/" + name;
  manifest[src] = [...choices, src + " " + width + "w"].join(", ");
}
process.stdout.write(JSON.stringify(manifest));
