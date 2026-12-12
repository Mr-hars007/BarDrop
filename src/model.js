import * as ort from "onnxruntime-web/wasm";
import { createJudge } from "./judge.js";
let pending;
export function getJudge() {
  if (!pending) {
    ort.env.wasm.numThreads = 1;
    ort.env.wasm.wasmPaths = location.origin + "/runtime/";
    pending = Promise.all([
      ort.InferenceSession.create("/model/bert-tiny.onnx", {
        executionProviders: ["wasm"],
      }),
      fetch("/model/vocab.txt").then((r) => {
        if (!r.ok) throw new Error("Missing vocabulary");
        return r.text();
      }),
    ])
      .then(([session, vocab]) => createJudge(ort, session, vocab))
      .catch((e) => {
        pending = null;
        throw e;
      });
  }
  return pending;
}
