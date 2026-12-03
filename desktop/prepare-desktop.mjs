import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const desktop = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(desktop, "..");
const out = path.join(desktop, "www");
fs.rmSync(out, {recursive:true, force:true});
fs.mkdirSync(path.join(out, "assets"), {recursive:true});
fs.mkdirSync(path.join(out, "vendor"), {recursive:true});
for (const file of ["index.html","styles.css","design-system.css","app.js","smart-tools.js","assessment-print-studio.js","numerals.js","manifest.webmanifest","sw.js"]) fs.copyFileSync(path.join(root,file),path.join(out,file));
for (const file of ["icon.svg","name-bg.jpg"]) fs.copyFileSync(path.join(root,"assets",file),path.join(out,"assets",file));
for (const file of ["pdf.mjs","pdf.worker.mjs"]) fs.copyFileSync(path.join(root,"node_modules","pdfjs-dist","build",file),path.join(out,"vendor",file));
for (const directory of ["cmaps","standard_fonts","wasm"]) fs.cpSync(path.join(root,"node_modules","pdfjs-dist",directory),path.join(out,"vendor",directory),{recursive:true});
process.stdout.write("Desktop web assets prepared.\n");
