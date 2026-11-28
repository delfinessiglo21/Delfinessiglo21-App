const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const html=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
const start=html.indexOf('function pageToLines');
const end=html.indexOf('/* ---------- Panel');
const context=vm.createContext({localStorage:{getItem:()=>null,setItem:()=>{}},module:{exports:{}}});
vm.runInContext(html.slice(start,end)+'\nglobalThis.api={parseSplash,pageToLines,pbSet,medal,secs,swimmers,fromSeed,evKey,prepareRows,validateDataset,validDate,csvCell,makeCSV,save,swum,chooseDatasetVersion,persistPrivateDataset,getDB:()=>DB,setDB:v=>DB=v};',context);
const a=context.api;
const db=a.fromSeed();
let passed=0,failed=0;
function test(name,fn){try{fn();passed++;console.log('OK '+name)}catch(e){failed++;console.log('FAIL '+name+': '+e.message)}}
function row(overrides={}){return {...db.res[0],...overrides}}
function use(rows,comps=db.comps){a.setDB({res:rows,comps})}
test('datos iniciales: 3 deportistas y 6 resultados',()=>{assert.equal(a.swimmers().length,3);assert.equal(a.getDB().res.length,6)});
test('medallas: una por cada final ficticia, ninguna en eliminatoria',()=>assert.equal(db.res.filter(a.medal).length,3));
test('sin medallas si la competición no las concede',()=>{use([row({fase:'Final',puesto:1})],[{...db.comps[0],medallas:'no'}]);assert.equal(a.medal(a.getDB().res[0]),0)});
test('final B y descalificación no conceden medalla',()=>{use([row({fase:'Final B',puesto:1}),row({fase:'Final A',estado:'DSQ',puesto:1})]);assert.equal(a.getDB().res.filter(a.medal).length,0)});
test('mejor marca en primer registro no se sustituye por una peor',()=>{use([row({tiempo:'30.00'}),row({tiempo:'40.00'})]);assert.deepEqual([...a.pbSet()],[0])});
test('empate conserva la primera mejor marca',()=>{use([row({tiempo:'30.00'}),row({tiempo:'30.00'})]);assert.deepEqual([...a.pbSet()],[0])});
test('mejores marcas separadas por piscina',()=>{use([row({comp:'c1'}),row({comp:'c2'})],[...db.comps,{...db.comps[0],id:'c2',piscina:'25m'}]);assert.equal(a.pbSet().size,2)});
test('sin tiempo válido no hay mejor marca',()=>{use([row({tiempo:''})]);assert.equal(a.pbSet().size,0)});
test('descalificación no es mejor marca',()=>{use([row({estado:'DSQ',tiempo:'20.00'}),row({tiempo:'40.00'})]);assert.deepEqual([...a.pbSet()],[1])});
const lines=['ACTA FICTICIA DE PRUEBA','Piscina de 50 m','Sesión - 1 18/01/2026','Prueba 1  Masc., 50m Libre  Absoluta','Resultados Final','1. Ejemplo, FICTICIO D  S14  00  Club Delfines Siglo XXI   42.00  99'];
test('lector Splash: prueba, tiempo, piscina, fecha y puntos',()=>{const p=a.parseSplash(lines);assert.equal(p.rows.length,1);assert.equal(p.rows[0].tiempo,'42.00');assert.equal(p.rows[0].fecha,'18/01/2026');assert.equal(p.rows[0].puntos,99);assert.equal(p.meta.piscina,'50m')});
test('lector Splash: avisa si falta fecha',()=>assert.throws(()=>a.parseSplash(lines.filter(l=>!l.startsWith('Sesión'))),/fecha/i));
test('lector Splash: avisa si falta piscina',()=>assert.throws(()=>a.parseSplash(lines.filter(l=>!l.startsWith('Piscina'))),/piscina/i));
test('lector Splash: no arrastra Final A a la siguiente fase',()=>{const p=a.parseSplash([...lines.slice(0,5),'Final A',lines[5],'Resultados Prelim',lines[5],'Resultados Final',lines[5]]);assert.equal(p.rows[2].fase,'Final')});
test('segundos: rechaza tiempos imposibles',()=>{assert.equal(a.secs('1:99.00'),Infinity);assert.equal(a.secs('-1'),Infinity)});
test('identifica repetición dentro de un mismo archivo',()=>{use([]);const p=a.prepareRows([row(),row()],db.comps[0]);assert.equal(p[0]._dup,false);assert.equal(p[1]._dup,true)});
test('identifica acta ya importada',()=>{use([row()]);assert.equal(a.prepareRows([row()],db.comps[0])[0]._dup,true)});
test('marca una corrección sin convertirla en resultado nuevo',()=>{use([row()]);assert.equal(a.prepareRows([row({tiempo:'35.00'})],db.comps[0])[0]._conflict,true)});
test('misma carrera en piscinas distintas no es duplicado',()=>{use([row()]);assert.equal(a.prepareRows([row()],{...db.comps[0],piscina:'25m'})[0]._dup,false)});
test('otro campeonato el mismo día no es duplicado',()=>{use([row()]);assert.equal(a.prepareRows([row()],{...db.comps[0],nombre:'Otra competición ficticia'})[0]._dup,false)});
test('DNF cuenta como participación, DNS no',()=>{assert.equal(a.swum(row({estado:'DNF'})),true);assert.equal(a.swum(row({estado:'DNS'})),false)});
const valid=()=>({schema_version:1,meta:{alcance:'Datos ficticios de prueba'},comps:JSON.parse(JSON.stringify(db.comps)),res:JSON.parse(JSON.stringify(db.res)),relays:[]});
test('acepta conjunto privado con esquema válido',()=>assert.equal(a.validateDataset(valid()).res.length,6));
test('rechaza versión desconocida sin modificar conjunto actual',()=>{const before=a.getDB();assert.throws(()=>a.validateDataset({...valid(),schema_version:9}),/Formato/);assert.equal(a.getDB(),before)});
test('rechaza referencia a competición inexistente',()=>{const d=valid();d.res[0].comp='no-existe';assert.throws(()=>a.validateDataset(d),/Resultado/)});
test('rechaza resultados duplicados en JSON',()=>{const d=valid();d.res.push({...d.res[0]});assert.throws(()=>a.validateDataset(d),/duplicados/)});
test('rechaza fecha imposible y vacío',()=>{assert.equal(a.validDate('2026-02-30'),false);assert.equal(a.validDate(''),false)});
test('rechaza puntos no numéricos',()=>{const d=valid();d.res[0].puntos='<b>no</b>';assert.throws(()=>a.validateDataset(d),/Resultado/)});
test('sin fuente explícita el primer puesto no se convierte en medalla',()=>{use([row({fase:'Final',puesto:1})],[{...db.comps[0],medallas:'explicitas'}]);assert.equal(a.medal(a.getDB().res[0]),0)});
test('CSV mantiene encabezado y una fila por resultado',()=>{use(db.res);assert.equal(a.makeCSV(db.res).split('\n').length,7);assert.match(a.makeCSV(db.res),/estado_fuente/)});
test('CSV neutraliza fórmulas y escapa comillas',()=>{assert.equal(a.csvCell('=1+1'),'"\'=1+1"');assert.equal(a.csvCell('A"B'),'"A""B"')});
const version=(n,id='v'+n)=>({...valid(),meta:{version_orden:n,dataset_id:id}});
test('selección: versión nueva prevalece sobre caché antigua',()=>assert.equal(a.chooseDatasetVersion(version(1),version(2)).action,'update'));
test('selección: archivo antiguo no rebaja versión guardada',()=>assert.equal(a.chooseDatasetVersion(version(2),version(1)).action,'older'));
test('selección: misma versión conserva cambios guardados',()=>{const old=version(2);assert.equal(a.chooseDatasetVersion(old,version(2)).data,old)});
test('selección: igual orden distinto contenido exige conciliación',()=>assert.throws(()=>a.chooseDatasetVersion(version(2),version(2,'otro')),/conciliar/));
test('rechaza orden de versión ambiguo',()=>assert.throws(()=>a.validateDataset(version('2')),/versión/));
test('actualización archiva copia anterior antes de guardar nueva',()=>{
 const store=new Map([['delfines-club-privado-v1',JSON.stringify(version(1))]]);
 context.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
 assert.equal(a.persistPrivateDataset(version(2)),'update');
 assert.equal(JSON.parse(store.get('delfines-club-privado-v1')).meta.version_orden,2);
 assert.equal([...store].filter(([k,v])=>k.includes('-archivo-')&&JSON.parse(v).meta.version_orden===1).length,1);
 assert.throws(()=>a.persistPrivateDataset(version(1)),/más reciente/);
 assert.equal(JSON.parse(store.get('delfines-club-privado-v1')).meta.version_orden,2);
});
test('fallo al archivar impide sustituir copia anterior',()=>{
 const old=JSON.stringify(version(1));context.localStorage={getItem:k=>k==='delfines-club-privado-v1'?old:null,setItem:()=>{throw Error('cuota')}};
 const before=a.getDB();assert.throws(()=>a.persistPrivateDataset(version(2)),/cuota/);assert.equal(a.getDB(),before);
});
function boot(stored,supplied){
 const store=new Map([['delfines-club-privado-v1',JSON.stringify(stored)],['delfines-activo','delfines-club-privado-v1']]);
 const scope=vm.createContext({window:{DELFINES_PRIVATE_DATA:supplied},module:{exports:{}},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}});
 vm.runInContext(html.slice(start,end)+';globalThis.loaded=DB;globalThis.message=bootError;',scope);return {scope,store};
}
test('arranque privado aplica revisión nueva sobre copia anterior',()=>{const {scope,store}=boot(version(1),version(2));assert.equal(scope.loaded.meta.version_orden,2);assert.equal([...store.keys()].filter(k=>k.includes('-archivo-')).length,1)});
test('arranque de archivo antiguo conserva revisión nueva y avisa',()=>{const {scope}=boot(version(2),version(1));assert.equal(scope.loaded.meta.version_orden,2);assert.match(scope.message,/anterior/)});
test('error de almacenamiento no se presenta como guardado correcto',()=>{context.localStorage.setItem=()=>{throw Error('cuota')};assert.equal(a.save(),false)});
if(process.argv.includes('--fixtures')){
  const dest=path.resolve(__dirname,'.test-output');fs.mkdirSync(dest,{recursive:true});
  fs.writeFileSync(path.join(dest,'datos-ficticios.json'),JSON.stringify(valid(),null,2));
  fs.writeFileSync(path.join(dest,'datos-invalidos.json'),'{"schema_version":99}');
}
console.log(JSON.stringify({passed,failed}));
process.exitCode=failed?1:0;
