// Gambar beberapa detik sekaligus: node lembar.mjs Contoh out/cek 0.5,1,1.5 [skala]
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { mkdirSync } from "node:fs";
import path from "node:path";
import { chrome } from "./chrome.mjs";

const [id, folder, daftar, skala = "0.375"] = process.argv.slice(2);
const waktu = daftar.split(",").map(Number);
mkdirSync(folder, { recursive: true });
const mulai = Date.now();
const catat = (x) => console.log(((Date.now() - mulai) / 1000).toFixed(1), x);
const serveUrl = await bundle({ entryPoint: path.resolve("src/index.ts") });
catat("bundle");
const opsi = {
  ...(chrome ? { browserExecutable: chrome, chromeMode: "chrome-for-testing" } : {}),
  chromiumOptions: { gl: "angle" },
  timeoutInMilliseconds: 60000,
};
const browser = await openBrowser("chrome", opsi);
const composition = await selectComposition({ serveUrl, id, puppeteerInstance: browser, ...opsi });
catat("komposisi");
const antre = [...waktu];
// Tab yang dibuka barengan di awal kadang macet, jadi satu gambar dulu, sisanya berempat, dan yang macet diulang.
const satu = async (t) => {
  const frame = Math.min(composition.durationInFrames - 1, Math.round(t * composition.fps));
  for (let ke = 1; ; ke++) {
    try {
      await renderStill({ serveUrl, composition, frame, output: `${folder}/${String(frame).padStart(5, "0")}.jpeg`, imageFormat: "jpeg", jpegQuality: 90, scale: Number(skala), puppeteerInstance: browser, ...opsi, timeoutInMilliseconds: 30000 });
      return;
    } catch (e) {
      catat(`frame ${frame} gagal ke-${ke}: ${String(e.message).slice(0, 80)}`);
      if (ke === 3) throw e;
    }
  }
};
await satu(antre.shift());
await Promise.all(
  [0, 1, 2, 3].map(async () => {
    for (let t = antre.shift(); t !== undefined; t = antre.shift()) await satu(t);
  }),
);
await browser.close({ silent: true });
catat(`selesai ${waktu.length}`);
process.exit(0);
