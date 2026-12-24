import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";

const source=fs.readFileSync(new URL("../assessment-print-studio.js",import.meta.url),"utf8");
const start=source.indexOf("function calculatePosterLayout(");
const end=source.indexOf("\n  function drawPosterPreview",start);
assert.ok(start>=0&&end>start,"poster layout calculator must exist before the renderer");
const declaration=source.slice(start,end).trim();
const sandbox={};
vm.runInNewContext(`${declaration}; globalThis.calculatePosterLayout=calculatePosterLayout;`,sandbox);
const calculate=sandbox.calculatePosterLayout;
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:6,rows:7}),/36 ورقة/);
const profileStart=source.indexOf("function normalizePrinterProfile(");
const profileEnd=source.indexOf("\\n  function printerOptions",profileStart);
assert.ok(profileStart>=0&&profileEnd>profileStart,"printer profile validator must exist");
const profileSource=source.slice(profileStart,profileEnd).trim();
const profileSandbox={};
vm.runInNewContext(`${profileSource}; globalThis.normalizePrinterProfile=normalizePrinterProfile;`,profileSandbox);
const normalize=profileSandbox.normalizePrinterProfile;
assert.deepEqual(JSON.parse(JSON.stringify(normalize("4.5",true))),{margin:4.5,mono:true});
assert.deepEqual(JSON.parse(JSON.stringify(normalize("0",false))),{margin:0,mono:false});
assert.throws(()=>normalize("-1",false),/بين 0 و25/);
assert.throws(()=>normalize("26",true),/بين 0 و25/);
assert.throws(()=>normalize("NaN",false),/بين 0 و25/);

const portrait=calculate({imageWidth:1000,imageHeight:500,cols:2,rows:2,orientation:"portrait",overlap:10,margin:5});
assert.equal(portrait.pageWidth,210);
assert.equal(portrait.pageHeight,297);
assert.equal(portrait.usableWidth,200);
assert.equal(portrait.usableHeight,287);
assert.equal(portrait.totalWidth,390);
assert.equal(portrait.totalHeight,564);
assert.equal(portrait.drawWidth,390);
assert.equal(portrait.drawHeight,195);
assert.equal(portrait.offsetY,184.5);
assert.equal(portrait.cols*portrait.rows,4);

const landscape=calculate({imageWidth:1600,imageHeight:900,cols:3,rows:2,orientation:"landscape",overlap:8,margin:5});
assert.equal(landscape.pageWidth,297);
assert.equal(landscape.pageHeight,210);
assert.equal(landscape.totalWidth,845);
assert.equal(landscape.totalHeight,392);
assert.ok(Math.abs(landscape.drawHeight-392)<1e-9);
assert.ok(landscape.offsetX>0);
assert.ok(landscape.scale>0);

const single=calculate({imageWidth:800,imageHeight:1200,cols:1,rows:1,orientation:"portrait",overlap:0,margin:0});
assert.equal(single.totalWidth,210);
assert.equal(single.totalHeight,297);
assert.equal(single.overlap,0);
assert.throws(()=>calculate({imageWidth:0,imageHeight:100,cols:1,rows:1}),/أبعاد الصورة/);
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:1.5,rows:2}),/عدد الصفوف والأعمدة/);
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:11,rows:2}),/عدد الصفوف والأعمدة/);
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:1,rows:1,orientation:"square"}),/اتجاه الورق/);
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:1,rows:1,overlap:21}),/التداخل/);
assert.throws(()=>calculate({imageWidth:100,imageHeight:100,cols:1,rows:1,margin:26}),/الهامش/);

console.log("PASS: poster geometry, A4 orientation, overlap, margins, aspect ratio and invalid-input guards.");
