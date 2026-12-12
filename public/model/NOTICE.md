# Model notice

BarDrop uses the existing [Google BERT-Tiny checkpoint](https://huggingface.co/google/bert_uncased_L-2_H-128_A-2) and its uncased English WordPiece vocabulary. The upstream model has two hidden layers, a hidden size of 128 and two attention heads. See [Well-Read Students Learn Better](https://arxiv.org/abs/1908.08962).

The source weights and vocabulary use the [Apache License 2.0](LICENSE.txt). Google is the original model publisher. BarDrop does not train or fine-tune the model. The included deployment copy converts the checkpoint to ONNX, stores matrix weights as signed 8-bit values with per-row scales, and selects the required masked position for each equal-length input. It retains the masked-word and sentence-pair heads. Quantization can change model outputs slightly.

- Original model.safetensors SHA-256 `7fb69ad9f6866d8983183c930e33828f326470bf6ad8bbb2ad4ed957a92e9414`
- Original vocab.txt SHA-256 `07eced375cec144d27c900241f3e339478dec958f92fddbc551f295c992038a3`
- Distributed bert-tiny.onnx SHA-256 `566b4e49c681fafeed6fda8758c7ebf4862fae3d94b5eb5ed3653c2e0b30e38f`

[ONNX Runtime Web](https://github.com/microsoft/onnxruntime) runs inference in the browser. The game defines the scoring scale and combo rules. Google does not supply the game rules or endorse these scores.

## Speech recognition and voice

[Alpha Cephei Vosk small US English 0.15](https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip) is distributed under the [Apache License 2.0](LICENSE.txt). The English archive repacks the original model as a compressed tar with a model directory for vosk-browser. The acoustic weights are unchanged.

The host clips are synthetic speech rendered from original scripts with [Kokoro 82M v1.0 ONNX](https://huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX), voice am_fenrir. Audio processing includes trimming, filtering, compression and MP3 encoding. The app ships the rendered audio only.
