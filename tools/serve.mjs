import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const pdfVendor=path.join(root,"node_modules","pdfjs-dist");
const types={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".mjs":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8",".json":"application/json",".webmanifest":"application/manifest+json",".svg":"image/svg+xml",".jpg":"image/jpeg",".wasm":"application/wasm",".bcmap":"application/octet-stream"};
const server=http.createServer((req,res)=>{
 const raw=decodeURIComponent((req.url||"/").split("?")[0]),requested=raw==="/"? "index.html":raw.replace(/^\/+/, "");let full;
 if(requested.startsWith("vendor/")){const asset=requested.slice(7);full=path.resolve(pdfVendor,asset==="pdf.mjs"||asset==="pdf.worker.mjs"?path.join("build",asset):asset);if(!full.startsWith(pdfVendor+path.sep)){res.writeHead(403);return res.end("Forbidden");}}
 else{full=path.resolve(root,requested);if(!full.startsWith(root+path.sep)){res.writeHead(403);return res.end("Forbidden");}}
 fs.readFile(full,(error,data)=>{if(error){res.writeHead(404);return res.end("Not found");}res.writeHead(200,{"content-type":types[path.extname(full)]||"application/octet-stream","cache-control":"no-cache"});res.end(data);});
});
server.listen(4173,"127.0.0.1",()=>process.stdout.write("http://127.0.0.1:4173\n"));
