// Chrome yang sudah terpasang. Kalau tidak ketemu, Remotion memakai (dan mengunduh) browsernya sendiri.
import { existsSync } from "node:fs";
export const chrome = [
  process.env.CHROME,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].find((p) => p && existsSync(p));
