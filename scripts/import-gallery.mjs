#!/usr/bin/env node
/**
 * Turns a WhatsApp chat export into gallery photos.
 *
 *   npm run gallery:import                    # reads ./gallery-import
 *   npm run gallery:import -- path/to/folder  # or another unzipped export
 *
 * How the chat is read: each photo is followed by a text message that is its caption. If several
 * photos come before one caption, that caption is used for all of them (check those by eye).
 *
 * What it does:
 *   1. Converts every photo to WebP (longest side at most 1600px) in src/assets/gallery/, named
 *      after its caption, e.g. "event-for-women.webp". Existing files are never overwritten.
 *   2. Prints draft lines for src/lib/gallery.ts: one import and one entry per photo. Paste them in,
 *      tidy each title, write the alt text and pick tags.
 */
import { existsSync } from "node:fs";
import { readFile, mkdir } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const root = path.resolve(import.meta.dirname, "..");
const sourceDir = path.resolve(process.argv[2] ?? path.join(root, "gallery-import"));
const outDir = path.join(root, "src/assets/gallery");
const MAX_SIDE = 1600;

const chatFile = path.join(sourceDir, "_chat.txt");
if (!existsSync(chatFile)) {
  console.error(`No _chat.txt in ${sourceDir}. Unzip the WhatsApp export (with media) there first.`);
  process.exit(1);
}

// WhatsApp sprinkles invisible direction marks (U+200E, U+202F…) through the export.
const clean = (s) => s.replace(/[‎‏‪- ⁦-⁩﻿]/g, " ").replace(/\s+/g, " ").trim();

// iOS: "[04/12/26, 10:07:28 PM] Name: text"   Android: "04/12/26, 10:07 pm - Name: text"
const LINE = /^\[?\d{1,2}\/\d{1,2}\/\d{2,4},? [^\]-]+?\]? ?-? ?([^:]+): (.*)$/;
const ATTACHMENT = /<attached: (.+?)>|^(\S+\.(?:jpe?g|png|webp|heic)) \(file attached\)$/i;
const SYSTEM = /end-to-end encrypted|created (the )?group|removed|added|left$|changed the|deleted/i;

const lines = (await readFile(chatFile, "utf8")).split(/\r?\n/).map(clean).filter(Boolean);

/** @type {{ file: string, caption?: string }[]} */
const photos = [];
let waiting = []; // photos still looking for their caption
for (const line of lines) {
  const m = line.match(LINE);
  if (!m) continue;
  const text = m[2].trim();
  const attachment = text.match(ATTACHMENT);
  if (attachment) {
    const photo = { file: attachment[1] ?? attachment[2] };
    photos.push(photo);
    waiting.push(photo);
  } else if (!SYSTEM.test(text) && waiting.length) {
    for (const photo of waiting) photo.caption = text;
    waiting = [];
  }
}

const slugify = (s) =>
  s.toLowerCase().normalize("NFKD").replace(/[^\w\s-]/g, "").trim().replace(/[\s_]+/g, "-").replace(/-+/g, "-").slice(0, 50).replace(/^-|-$/g, "") || "photo";
const camel = (s) => "img" + s.split("-").filter(Boolean).map((w) => w[0].toUpperCase() + w.slice(1)).join("");

await mkdir(outDir, { recursive: true });
const used = new Set();
const imports = [];
const entries = [];
let skipped = 0;

for (const photo of photos) {
  const input = path.join(sourceDir, photo.file);
  if (!existsSync(input)) {
    console.warn(`! Missing file ${photo.file}, skipped`);
    continue;
  }
  const base = slugify(photo.caption ?? "untitled");
  let name = base;
  for (let n = 2; used.has(name) || existsSync(path.join(outDir, `${name}.webp`)); n++) name = `${base}-${n}`;
  used.add(name);

  const output = path.join(outDir, `${name}.webp`);
  await sharp(input).rotate().resize({ width: MAX_SIDE, height: MAX_SIDE, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toFile(output);

  const shared = photos.filter((p) => p.caption && p.caption === photo.caption).length > 1;
  imports.push(`import ${camel(name)} from "@/assets/gallery/${name}.webp";`);
  entries.push(
    `  { image: ${camel(name)}, title: ${JSON.stringify(photo.caption ?? "")}, alt: "", tags: [] },` +
      (photo.caption ? (shared ? " // caption shared with another photo: check" : "") : " // no caption: write one"),
  );
  if (!photo.caption) skipped++;
}

console.log(`\nConverted ${entries.length} photos into src/assets/gallery/.${skipped ? ` ${skipped} had no caption.` : ""}`);
console.log("\nDraft for src/lib/gallery.ts:\n");
console.log(imports.join("\n"));
console.log("\n" + entries.join("\n"));
