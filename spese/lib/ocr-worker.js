/* Resto: il "motore" che legge il testo, in un lavoratore separato così l'app non si blocca.
   Usa il motore di Tesseract (tesseract-core-*.js e .wasm) e i dati della lingua (ita.traineddata.gz)
   che stanno in questa stessa cartella: nessun file arriva da altri siti. */
var Mod = null, api = null, cur = 0;

// i telefoni recenti hanno le istruzioni "SIMD" che rendono la lettura più veloce
function hasSimd(){
  try{ return WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11])); }
  catch(e){ return false; }
}

async function gunzip(bytes){
  var s = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(s).arrayBuffer());
}

function setParams(p){
  Object.keys(p).forEach(function(k){ if(k.indexOf('tessjs_') !== 0) api.SetVariable(k, String(p[k])); });
}

async function init(p){
  var base = p.base, name = hasSimd() ? 'tesseract-core-simd-lstm' : 'tesseract-core-lstm';
  importScripts(base + name + '.js');
  Mod = await TesseractCore({
    locateFile: function(f){ return base + f; },
    TesseractProgress: function(pc){ postMessage({ id: cur, progress: Math.max(0, (pc - 30) / 70) }); }
  });
  var r = await fetch(base + p.lang + '.traineddata.gz');
  if(!r.ok) throw new Error('dati della lingua non trovati (' + r.status + ')');
  var data = new Uint8Array(await r.arrayBuffer());
  if(data[0] === 31 && data[1] === 139) data = await gunzip(data);
  Mod.FS.writeFile('./' + p.lang + '.traineddata', data);
  api = new Mod.TessBaseAPI();
  if(api.Init(null, p.lang, p.oem, undefined) === -1) throw new Error('non riesco ad avviare la lettura');
  setParams({ tessedit_pageseg_mode: '6', tessedit_char_whitelist: '' });   // come Tesseract.js: un blocco di testo unico
}

function recognize(bytes){
  Mod.FS.writeFile('/input', bytes);
  if(api.SetImageFile(1, 0) === 1) throw new Error('non riesco a leggere l\'immagine');
  api.Recognize(null);
  var text = api.GetUTF8Text();
  api.Clear();
  return text;
}

onmessage = async function(e){
  var m = e.data || {};
  cur = m.id;
  try{
    var out;
    if(m.action === 'init') out = await init(m.payload);
    else if(m.action === 'params') out = setParams(m.payload);
    else if(m.action === 'recognize') out = recognize(m.payload);
    postMessage({ id: m.id, data: out });
  }catch(err){
    postMessage({ id: m.id, error: String((err && err.message) || err) });
  }
};
