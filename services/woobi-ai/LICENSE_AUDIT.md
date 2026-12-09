# Licence audit — Woobi AI

Woobi is a **commercial** product. This audit decides what may be downloaded,
trained on, shipped, or exposed to users.

**Status of evidence** (audit date 2026-12-06; Marqo-FashionSigLIP, the FASHN components and new libraries were verified from the laptop on 2026-12-07, when huggingface.co was reachable):

- **Verified**: the official page was read during the audit, and the quote is recorded below.
- **Unverified**: the source could not be reached from the build environment, so the entry is based on prior knowledge. These hosts were unreachable: huggingface.co, ai.google.dev, cocodataset.org, registry.opendata.aws, fashionpedia.github.io and human-pose.mpi-inf.mpg.de. Each unverified entry **must be confirmed on the official page before commercial use**.

This audit is not legal advice. Have counsel review it before launch.

## Decision rules

| Class | Meaning | Allowed in Woobi production |
|---|---|---|
| ✅ COMMERCIAL-OK | Permissive licence (MIT / Apache-2.0 / BSD / CC BY), obligations listed | Yes, with attribution |
| ⚠️ REVIEW | Permissive on paper but mixed or unclear image rights, or unverified | Not until reviewed |
| ⛔ EXCLUDED | Non-commercial, research-only, no licence stated, or copyleft that conflicts with Woobi's closed source | No (research notes only) |

## Models

| Model | Used for | Licence | Evidence | Class |
|---|---|---|---|---|
| MediaPipe Pose Landmarker *lite* | Pose (prototype 3) | Apache-2.0 | MediaPipe repo LICENSE fetched (Apache-2.0). The per-model card on ai.google.dev was **unreachable** | ✅ (confirm the model card) |
| MediaPipe selfie_multiclass_256x256 | Person and clothes segmentation (prototype 2) | Apache-2.0 | Same as above | ✅ (confirm the model card) |
| MediaPipe EfficientNet-Lite0 classifier | Category classifier (prototype 1) | Apache-2.0 (weights trained on ImageNet) | Same as above. Note: ImageNet images themselves are research-licensed, but the trained weights are distributed under Apache-2.0 | ✅ (confirm the card; legal view on ImageNet-trained weights) |
| MediaPipe Tasks vision 1.3.0 (`@mediapipe/tasks-vision`: JS bundle + WASM) | On-device runtime inside the Woobi app (2026-12-07) | Apache-2.0 | npm package `license` field and bundled LICENSE; tarball SHA-512 matched npm's integrity value. LICENSE and NOTICE (1.3 MB of third-party notices) ship in `libs/mediapipe/tasks-vision/`. **Modified:** the usage logger (POSTs to `odml.pa.googleapis.com`) was replaced with an inert stub by `scripts/patch-mediapipe-telemetry.mjs`. Apache-2.0 §4(b) requires a notice that the file was changed | ✅ (add the change notice and NOTICE to the app's open-source screen) |
| OpenCV GrabCut / k-means | Product segmentation, colour | Apache-2.0 (OpenCV ≥ 4.5) | Library licence | ✅ |
| openai/clip-vit-base-patch32 | Optional zero-shot attributes | MIT (model repo) | **Unverified** (HF unreachable). OpenAI's model card discourages deployed use without domain testing | ⚠️ |
| Marqo/marqo-fashionSigLIP (rev `c56244c`) | Optional zero-shot attributes (open_clip backend) | Apache-2.0 | **Verified 2026-12-07**: the HF licence tag is `license:apache-2.0`, the card metadata says "License: apache-2.0", and the GitHub repo `marqo-ai/marqo-FashionCLIP` says "Apache-2.0 license". Card: *"fine-tuned from ViT-B-16-SigLIP (webli)"*. **The fine-tuning data is not disclosed** | ✅ (licence). Note the undisclosed training data for counsel |
| timm/ViT-B-16-SigLIP (rev `41f5757`, tokenizer files only) | Tokenizer for Marqo-FashionSigLIP | Apache-2.0 | **Verified** (HF licence tag `license:apache-2.0`) | ✅ |
| mattmdjaga/segformer_b2_clothes | Candidate 18-class clothes parser | MIT on the model card, but trained on ATR (research-only dataset) | **Unverified** | ⚠️ (training-data provenance) |
| FASHN VTON v1.5 (`fashn-ai/fashn-vton-1.5`) | Try-on candidate | Apache-2.0 (weights and code) | **Verified 2026-12-07**: HF card *"This model is released under the Apache-2.0 License"*, tag `apache-2.0`. Its card lists the FASHN Human Parser as a third-party component | ✅ on its own. Upstream, the pipeline needs the ⛔ parser below. **Woobi's patched sidecar (2026-12-07) doesn't install or import it:** it uses the Apache-2.0 MediaPipe parser instead, so the commercial path is ✅ pending legal review and a wider quality test |
| fashn-ai/fashn-human-parser (used by the FASHN pipeline) | Human parsing inside FASHN VTON preprocessing | **NVIDIA Source Code License for SegFormer** (HF tag `nvidia-segformer`) | **Verified 2026-12-07**: SegFormer LICENSE §3.3: *"The Work and any derivative works thereof only may be used or intended for use non-commercially. As used herein, "non-commercially" means for research or evaluation purposes only."* The card says the model is fine-tuned on a proprietary FASHN dataset | ⛔ (evaluation only). **Replacement tested on 2026-12-07:** the Apache-2.0 MediaPipe stand-in (`virtual_tryon/mediapipe_human_parser.py`) gives near-identical try-ons in FASHN's default segmentation-free mode (see MODEL_CATALOG.md). **Removed from the commercial path 2026-12-07:** the label constants were copied into `services/fashn-vton/src/fashn_vton/labels.py` (Apache-2.0; plain label names and ids, no model code). `server.py` uses the Apache-2.0 MediaPipe parser via `POST /api/ai/tryon/parse`. The package is only an optional `research` extra in `pyproject.toml`, is uninstalled from the repo venv, and is never imported on the server path (verified). Only `FASHN_VTON_HUMAN_PARSER=fashn` plus the research extra brings it back. That is research only |
| fashn-ai/DWPose (YOLOX-L + DWPose-l ONNX) | Pose inside FASHN VTON | Apache-2.0 | **Verified 2026-12-07**: HF card *"DWPose is released under the Apache 2.0 License, which permits commercial use with proper attribution."* | ✅ |
| IDM-VTON | Try-on | CC BY-NC-SA 4.0. Quote: *"The codes and checkpoints in this repository are under the CC BY-NC-SA 4.0 license"* | **Verified** | ⛔ |
| CatVTON | Try-on | CC BY-NC-SA 4.0 | **Unverified** (repo URL returned 404) | ⛔ |
| OOTDiffusion | Try-on | CC BY-NC-SA 4.0 (weights) | **Unverified** | ⛔ |
| Ultralytics YOLO (v8/11) pose and seg | Not used | AGPL-3.0 (or a paid enterprise licence) | Prior knowledge | ⛔ (AGPL is incompatible with closed source unless a licence is bought) |
| Hunyuan3D-2.1 (vendored in `services/hunyuan3d`) | Image to 3D | Tencent Hunyuan Community License: territorial exclusions (EU, UK, South Korea) and a usage policy | **Unverified** | ⚠️ (legal review required, plus it needs a large GPU) |

## Python libraries added on 2026-12-07 (read from the installed package metadata)

| Package | Licence |
|---|---|
| open_clip_torch 4.2.2 | MIT |
| timm 1.0.31 | Apache-2.0 |
| torchvision 0.29.1 | BSD |
| ftfy | Apache-2.0 |
| tiktoken | MIT |

## Datasets

| Dataset | Licence | Evidence | Class |
|---|---|---|---|
| Fashion-MNIST | MIT, "Copyright © 2017 Zalando SE" | **Verified** (GitHub) | ✅ Downloaded as the first sample dataset |
| Amazon Berkeley Objects (ABO) | CC BY 4.0. Quote: *"A CC BY 4.0-licensed dataset of Amazon products with metadata, catalog images, and 3D models."* Credit is required to Amazon.com | **Verified** (S3 index page) | ✅ (attribution, mostly home goods) |
| Fashionpedia | Annotations CC BY 4.0; images come from sources with their own licences | **Unverified** | ⚠️ |
| COCO (keypoints) | Annotations CC BY 4.0; images are Flickr with mixed licences | **Unverified** | ⚠️ |
| Open Images (on AWS) | Annotations CC BY 4.0; images listed as CC BY 2.0 | **Unverified** | ⚠️ (per-image attribution) |
| MPII Human Pose | Simplified BSD (as remembered); images are YouTube frames | **Unverified** | ⚠️ |
| DeepFashion2 | No licence on the repo page; password via a request form | **Verified** (no licence stated) | ⛔ |
| DeepFashion (CUHK) | Non-commercial research | **Unverified** | ⛔ |
| ModaNet | CC BY-NC 4.0. Quote: *"released under the Creative Commons Attribution-NonCommercial license 4.0"* | **Verified** | ⛔ |
| VITON-HD | CC BY-NC 4.0. Quote: *"All material is made available under Creative Commons BY-NC 4.0."* | **Verified** | ⛔ |
| DressCode | Research-only agreement | **Unverified** | ⛔ |
| LIP / ATR | Research-only | **Unverified** | ⛔ |
| Kaggle H&M competition data | Competition rules, non-commercial | **Unverified** | ⛔ |
| Kaggle "Fashion Product Images" | Licence on the page unclear; images scraped from a retailer | **Unverified** | ⛔ (provenance) |

## Test images used during development

- `person_pose.jpg` and `person_portrait.jpg` are MediaPipe's public test assets, downloaded at test time. They are **not committed** to git and **not shipped**.
- `synthetic_*.png` are drawn by `scripts/make_examples.py` and owned by Woobi.

## Obligations to carry into the product

- **The Android app now ships MediaPipe Tasks vision and two MediaPipe models.** Its open-source notices screen must include `libs/mediapipe/tasks-vision/LICENSE` and `NOTICE`, plus a line saying `vision_bundle.mjs` was modified to disable usage logging.
- **Apache-2.0** (MediaPipe models, OpenCV, and if used, Marqo-FashionSigLIP, the SigLIP tokenizer, timm and DWPose): include the licence and NOTICE text in the app's open-source notices screen.
- **MIT / BSD** (open_clip, tiktoken, torchvision): keep the copyright notices if the server stack is distributed.
- **MIT** (Fashion-MNIST, if a model trained on it ships): keep the copyright notice.
- **CC BY 4.0** (ABO and anything derived from it): credit Amazon.com, link the licence, and note changes.
