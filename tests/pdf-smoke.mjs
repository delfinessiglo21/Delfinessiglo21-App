// Uso: node tests/pdf-smoke.mjs /ruta/a/pdfjs-dist/legacy/build/pdf.mjs /ruta/a/fixtures
// Solo documentos ficticios; el selector de archivos se prueba por separado.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';
import {fileURLToPath,pathToFileURL} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url));
const pdfjs=await import(pathToFileURL(path.resolve(process.argv[2])).href);
const fixtures=path.resolve(process.argv[3]||path.join(here,'../.test-output'));
const source=fs.readFileSync(path.join(here,'../index.html'),'utf8');
const context=vm.createContext({localStorage:{getItem:()=>null,setItem:()=>{}},module:{exports:{}}});
vm.runInContext(source.slice(source.indexOf('function pageToLines'),source.indexOf('/* ---------- Panel'))+'\nglobalThis.api={pageToLines,parseSplash,prepareRows,setDB:v=>DB=v};',context);
const a=context.api;
async function read(name){const doc=await pdfjs.getDocument({data:new Uint8Array(fs.readFileSync(path.join(fixtures,name))),useSystemFonts:true}).promise;let lines=[];for(let i=1;i<=doc.numPages;i++)lines.push(...a.pageToLines((await (await doc.getPage(i)).getTextContent()).items));await doc.destroy();if(process.argv.includes("--debug"))console.log(lines);return a.parseSplash(lines)}
const valid=await read('acta-ficticia.pdf');
assert.equal(valid.rows.length,2);assert.equal(valid.rows[0].tiempo,'42.00');assert.equal(valid.rows[0].fecha,'18/01/2026');
assert.equal(valid.rows[0].nombre,'Ejemplo');assert.equal(valid.rows[0].apellidos,'FICTICIO D');assert.equal(valid.rows[0].clase,'S14');assert.equal(valid.rows[0].anio,'00');assert.equal(valid.rows[0].club,'Club Delfines Siglo XXI');assert.equal(valid.rows[0].distancia,'50m');assert.equal(valid.rows[0].estilo,'Libre');
a.setDB({comps:[],res:[]});
const prepared=a.prepareRows(valid.rows.map(r=>({...r,fecha:'2026-01-18'})),valid.meta);
assert.equal(prepared[0]._dup,false);assert.equal(prepared[1]._dup,true);
const corrected=await read('acta-corregida-ficticia.pdf');
a.setDB({comps:[{id:'test',...valid.meta}],res:[{...prepared[0],comp:'test'}]});
assert.equal(a.prepareRows(corrected.rows.map(r=>({...r,fecha:'2026-01-18'})),corrected.meta)[0]._conflict,true);
await assert.rejects(()=>read('acta-sin-fecha-ficticia.pdf'),/fecha/i);
await assert.rejects(()=>read('no-es-un-pdf.pdf'));
console.log('OK PDF: lectura real con PDF.js, tiempo y fecha, duplicado interno, corrección, fecha ausente y archivo inválido.');
