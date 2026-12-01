/* Resto: lettura del testo nelle foto (OCR) senza siti esterni.
   Fa le stesse cose di Tesseract.js che usava l'app (createWorker, setParameters, recognize, terminate),
   ma il motore di Tesseract e i dati della lingua italiana stanno tutti in questa cartella lib/. */
(function(){
  var base = ((document.currentScript && document.currentScript.src) || location.href).replace(/[^\/]*$/, '');

  // da canvas (o foto) ai byte di un'immagine PNG, che è quello che legge Tesseract
  function toBytes(img){
    return new Promise(function(ok, ko){
      if(img instanceof Blob) return ok(img);
      if(img && img.toBlob) return img.toBlob(function(b){ b ? ok(b) : ko(new Error('immagine vuota')); }, 'image/png');
      ko(new Error('immagine non supportata'));
    }).then(function(b){ return b.arrayBuffer(); }).then(function(buf){ return new Uint8Array(buf); });
  }

  function createWorker(lang, oem, opts){
    opts = opts || {};
    var w = new Worker(base + 'ocr-worker.js'), n = 0, jobs = {};
    w.onmessage = function(e){
      var m = e.data || {};
      if(m.progress !== undefined){ if(opts.logger) try{ opts.logger({ status: 'recognizing text', progress: m.progress }); }catch(err){} return; }
      var j = jobs[m.id]; if(!j) return; delete jobs[m.id];
      if(m.error) j.ko(new Error(m.error)); else j.ok(m.data);
    };
    w.onerror = function(e){
      Object.keys(jobs).forEach(function(k){ jobs[k].ko(new Error((e && e.message) || 'OCR non disponibile')); delete jobs[k]; });
    };
    function send(action, payload, transfer){
      return new Promise(function(ok, ko){ var id = ++n; jobs[id] = { ok: ok, ko: ko }; w.postMessage({ id: id, action: action, payload: payload }, transfer || []); });
    }
    var api = {
      setParameters: function(p){ return send('params', p || {}); },
      recognize: function(img){
        return toBytes(img).then(function(b){ return send('recognize', b, [b.buffer]); }).then(function(text){ return { data: { text: text } }; });
      },
      terminate: function(){ w.terminate(); return Promise.resolve(); }
    };
    return send('init', { lang: lang || 'ita', oem: oem === undefined ? 1 : oem, base: base }).then(function(){ return api; }, function(err){ w.terminate(); throw err; });
  }

  window.Tesseract = { createWorker: createWorker };
})();
