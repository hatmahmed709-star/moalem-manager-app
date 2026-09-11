import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const desktop = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(desktop, "..");
const out = path.join(desktop, "www");
fs.rmSync(out, {recursive:true, force:true});
fs.mkdirSync(path.join(out, "assets"), {recursive:true});
for (const file of ["index.html","styles.css","app.js","manifest.webmanifest","sw.js"]) fs.copyFileSync(path.join(root,file),path.join(out,file));
for (const file of ["icon.svg","name-bg.jpg"]) fs.copyFileSync(path.join(root,"assets",file),path.join(out,"assets",file));
process.stdout.write("Desktop web assets prepared.\n");
