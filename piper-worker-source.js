import { createPiperPhonemize } from "./node_modules/@mintplex-labs/piper-tts-web/dist/piper-o91UDS6e.js";
import * as ort from "./node_modules/onnxruntime-web/dist/ort.wasm.min.mjs";

const base = new URL("./", self.location.href);
ort.env.wasm.numThreads = 1;
ort.env.wasm.proxy = false;
ort.env.wasm.wasmPaths = {
  mjs: new URL("ort-wasm-simd-threaded.mjs", base).href,
  wasm: new URL("ort-wasm-simd-threaded.wasm", base).href
};
let session, config, currentLanguage, phonemeWasm;
async function init(language="el") {
  if (session && currentLanguage===language) return;
  if(session){await session.release();session=null}
  const cache = await caches.open("rao-tts-model-v1");
  const model = await cache.match(new URL("piper-"+language+".onnx", base).href);
  const metadata = await cache.match(new URL("piper-"+language+".json", base).href);
  if (!model || !metadata) throw Error("Install the selected Piper voice first.");
  config = await metadata.json();
  session = await ort.InferenceSession.create(await model.arrayBuffer(), {executionProviders:["wasm"]});
  currentLanguage=language;
}
async function phonemes(text) {
  let resolveIds, rejectIds;
  const ids = new Promise((resolve,reject) => {resolveIds=resolve;rejectIds=reject});
  try {
    if(!phonemeWasm){
      const runtime=await caches.open("rao-tts-runtime-v1");
      const wasm=await runtime.match(new URL("piper-phonemes.wasm",base).href);
      if(!wasm)throw Error("Missing phonemizer runtime.");
      phonemeWasm=new Uint8Array(await wasm.arrayBuffer());
    }
    const module = await createPiperPhonemize({
      wasmBinary: phonemeWasm,
      print: line => {try {resolveIds(JSON.parse(line).phoneme_ids)} catch(e) {rejectIds(e)}},
      printErr: line => console.warn(line),
      locateFile: name => new URL(name.endsWith(".wasm") ? "piper-phonemes.wasm" : "piper-phonemes.data", base).href
    });
    module.callMain(["-l",config.espeak.voice,"--input",JSON.stringify([{text}]),"--espeak_data","/espeak-ng-data"]);
  } catch(e) {rejectIds(e)}
  return ids;
}
async function synthesize(text,language) {
  await init(language);
  const parts = text.match(/[^.!?;·\n]+[.!?;·\n]*/g) || [text];
  const audio = [];
  for (const part of parts) {
    if (!part.trim()) continue;
    const ids = await phonemes(part.trim());
    if (!ids?.length) continue;
    const inf = config.inference;
    const feeds = {
      input: new ort.Tensor("int64", BigInt64Array.from(ids, BigInt), [1,ids.length]),
      input_lengths: new ort.Tensor("int64", BigInt64Array.of(BigInt(ids.length)), [1]),
      scales: new ort.Tensor("float32", Float32Array.of(inf.noise_scale,inf.length_scale,inf.noise_w), [3])
    };
    if (session.inputNames.includes("sid")) feeds.sid = new ort.Tensor("int64", BigInt64Array.of(0n), [1]);
    const result = await session.run(feeds);
    audio.push(Float32Array.from(result.output.data));
  }
  const length = audio.reduce((n,a)=>n+a.length,0);
  if (!length) throw Error("Δεν δημιουργήθηκε ήχος.");
  const wav = new ArrayBuffer(44 + length*2), view = new DataView(wav);
  const str = (offset,s) => {for(let i=0;i<s.length;i++) view.setUint8(offset+i,s.charCodeAt(i))};
  str(0,"RIFF");view.setUint32(4,36+length*2,true);str(8,"WAVE");str(12,"fmt ");
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  const rate=config.audio.sample_rate;
  view.setUint32(24,rate,true);view.setUint32(28,rate*2,true);view.setUint16(32,2,true);view.setUint16(34,16,true);
  str(36,"data");view.setUint32(40,length*2,true);
  let pos=44;
  for(const part of audio) for(const sample of part) {
    const v=Math.max(-1,Math.min(1,sample));view.setInt16(pos,v<0?v*32768:v*32767,true);pos+=2;
  }
  return wav;
}
self.onmessage = async ({data}) => {
  try {
    if(data.type==="init") {await init();self.postMessage({id:data.id,result:"ready"});return}
    if(data.type==="speak") {const result=await synthesize(String(data.text).slice(0,2000),data.language==="en"?"en":"el");self.postMessage({id:data.id,result},[result]);return}
    throw Error("Άγνωστη εντολή εκφώνησης.");
  } catch(e) {self.postMessage({id:data.id,error:e.message||String(e)})}
};
