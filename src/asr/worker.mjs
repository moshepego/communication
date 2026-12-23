// The ear of the desktop program: Hebrew speech to text on this computer, with nothing sent anywhere.
// Model: Ozen-v1 (Apache-2.0), distilled from ivrit.ai. Bundled into desktop/app/asr/worker.mjs by desktop/prepare.js.
import { WhisperForConditionalGeneration, AutoProcessor, AutoTokenizer, Tensor, env } from '@huggingface/transformers';
const HERE = new URL('./', self.location.href).href;
env.allowRemoteModels = false; env.allowLocalModels = true; env.localModelPath = HERE; env.useBrowserCache = false;
env.backends.onnx.wasm.wasmPaths = HERE;
let model, processor, tokenizer;
const load = async () => {
  env.backends.onnx.wasm.numThreads = self.crossOriginIsolated ? Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1)) : 1;
  [model, processor, tokenizer] = await Promise.all([
    WhisperForConditionalGeneration.from_pretrained('model', { device: 'wasm', dtype: { encoder_model: 'fp16', decoder_model_merged: 'fp32' } }),
    AutoProcessor.from_pretrained('model'), AutoTokenizer.from_pretrained('model')]);
};
const ready = load().then(() => postMessage({ ready: true }), e => { postMessage({ failed: String(e && e.message || e) }); throw e; });
// Decoding starts from <s> alone. The library would add Whisper's "no timestamps" token, which in this
// model's Hebrew vocabulary is a real word part and spoils the start of every sentence.
const START = () => new Tensor('int64', [1n], [1, 1]);
self.onmessage = async ({ data: { id, pcm } }) => {
  try {
    await ready;
    const t = performance.now();
    const { input_features } = await processor(pcm);
    const seconds = pcm.length / 16000;
    const ids = await model.generate({ input_features, decoder_input_ids: START(), max_new_tokens: Math.min(200, Math.ceil(12 + seconds * 9)) });
    const text = tokenizer.batch_decode(ids, { skip_special_tokens: true })[0];
    postMessage({ id, ms: performance.now() - t, text: text.replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim() });
  } catch (e) { postMessage({ id, text: '', error: String(e && e.message || e) }); }
};
