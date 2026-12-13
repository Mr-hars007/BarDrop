// Transfer only microphone frames after the musical count-in. No audio output.
class VerseInput extends AudioWorkletProcessor {
  constructor(options) {
    super();
    this.start = options.processorOptions.start;
    this.chunk = new Float32Array(1024);
    this.cursor = 0;
  }
  process(inputs) {
    const samples = inputs[0]?.[0];
    if (!samples || currentTime < this.start) return true;
    this.chunk.set(samples, this.cursor);
    this.cursor += samples.length;
    if (this.cursor === this.chunk.length) {
      this.port.postMessage(this.chunk, [this.chunk.buffer]);
      this.chunk = new Float32Array(1024);
      this.cursor = 0;
    }
    return true;
  }
}
registerProcessor("verse-input", VerseInput);
