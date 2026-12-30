import { Config } from "@remotion/cli/config";
// @ts-ignore
import { chrome } from "./chrome.mjs";

// Pakai Chrome yang sudah terpasang, jadi Remotion tidak mengunduh browser sendiri.
if (chrome) {
  Config.setBrowserExecutable(chrome);
  Config.setChromeMode("chrome-for-testing");
}

// three.js digambar di GPU, bukan CPU.
Config.setChromiumOpenGlRenderer("angle");

// Aman untuk RAM 16 GB. Turunkan kalau memorinya lebih kecil.
Config.setConcurrency(4);

Config.setVideoImageFormat("jpeg");
Config.setJpegQuality(100);
Config.setCrf(12);
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
