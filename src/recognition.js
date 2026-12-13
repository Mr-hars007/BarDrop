let loading;
export function loadListener() {
  if (!loading)
    loading = import(/* @vite-ignore */ location.origin + "/runtime/vosk.js")
      .then(() => window.Vosk)
      .then(
        ({ Model }) =>
          new Promise((resolve, reject) => {
            const model = new Model(
              location.origin + "/model/english.tar.gz",
              -1,
            );
            const fail = () => {
              clearTimeout(timer);
              model.terminate();
              reject(new Error("Speech recognition unavailable"));
            };
            const timer = setTimeout(fail, 90000);
            model.on("load", (msg) => {
              if (!msg.result) return fail();
              clearTimeout(timer);
              resolve(model);
            });
            model.on("error", fail);
          }),
      )
      .catch((e) => {
        loading = null;
        throw e;
      });
  return loading;
}
// A single local worker handles both players. Each turn has an independent decoder.
export function createTurn(model, ctx, stream, start, starts, count) {
  const rec = new model.KaldiRecognizer(ctx.sampleRate);
  rec.setWords(true);
  const tokens = [];
  let done = null,
    removed = false;
  rec.on("result", ({ result }) => {
    tokens.push(...(result.result ?? []));
    done?.();
  });
  rec.on("error", () => done?.());
  const source = ctx.createMediaStreamSource(stream);
  const capture = new AudioWorkletNode(ctx, "verse-input", {
    processorOptions: { start },
  });
  const silent = ctx.createGain();
  silent.gain.value = 0;
  source.connect(capture).connect(silent).connect(ctx.destination);
  capture.port.onmessage = ({ data }) => {
    if (!removed && !done) rec.acceptWaveformFloat(data, ctx.sampleRate);
  };
  function detach() {
    source.disconnect();
    capture.disconnect();
    capture.port.close();
    silent.disconnect();
  }
  function cancel() {
    if (!removed) {
      detach();
      rec.remove();
      removed = true;
    }
  }
  async function finish() {
    detach();
    await new Promise((resolve) => {
      let timeout = setTimeout(resolve, 4200);
      done = () => {
        clearTimeout(timeout);
        timeout = setTimeout(resolve, 180);
      };
      rec.retrieveFinalResult();
    });
    removed = true;
    rec.remove();
    return splitTranscript(
      tokens,
      starts.map((t) => t - start),
      count,
    );
  }
  return { finish, cancel };
}
export function splitTranscript(tokens, starts, count) {
  const lines = Array.from({ length: count }, () => []);
  let index = 0;
  for (const { start, end, word } of tokens) {
    const at = (start + end) / 2;
    while (index + 1 < count && at >= starts[index + 1]) index++;
    if (word !== "[unk]") lines[index].push(word);
  }
  return lines.map((words) => words.join(" ").slice(0, 200));
}
