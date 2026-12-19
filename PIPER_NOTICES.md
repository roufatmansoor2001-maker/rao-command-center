# Greek speech synthesis

The local speech worker uses the Piper phonemizer from [piper-tts-web](https://github.com/Mintplex-Labs/piper-tts-web) 1.0.5 and [piper-wasm](https://github.com/diffusionstudio/piper-wasm) 1.0.0, with ONNX Runtime Web. The package metadata identifies the two JavaScript packages as MIT licensed. ONNX notices are in LICENSE-ONNX.txt and NOTICES-ONNX.txt.

The phonemizer includes eSpeak NG. Its GPL license is in LICENSE-ESPEAK.txt. The upstream [phonemizer build instructions and source](https://github.com/diffusionstudio/piper-wasm) describe how the WebAssembly files were generated. [eSpeak NG source](https://github.com/espeak-ng/espeak-ng) is available separately.

The optional Greek model is [rapunzelina low](https://huggingface.co/rhasspy/piper-voices/tree/main/el/el_GR/rapunzelina/low). Its model card identifies the training dataset as CC0. The model is downloaded only when the user selects installation.

The source for the application worker is piper-worker-source.js. To rebuild, install @mintplex-labs/piper-tts-web@1.0.5, onnxruntime-web matching the bundled runtime, and esbuild in a local build directory. Bundle the source as an ES module for the browser with fs and path marked external. Keep the matching ONNX runtime files alongside the worker.
