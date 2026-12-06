# Licence audit — Woobi AI

Woobi is a **commercial** product. This audit decides what may be downloaded,
trained on, shipped, or exposed to users.

**Status of evidence** (audit date 2026-12-06):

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
| OpenCV GrabCut / k-means | Product segmentation, colour | Apache-2.0 (OpenCV ≥ 4.5) | Library licence | ✅ |
| openai/clip-vit-base-patch32 | Optional zero-shot attributes | MIT (model repo) | **Unverified** (HF unreachable). OpenAI's model card discourages deployed use without domain testing | ⚠️ |
| Marqo/marqo-fashionSigLIP | Candidate fashion embedding | Apache-2.0 | **Unverified** | ⚠️ |
| mattmdjaga/segformer_b2_clothes | Candidate 18-class clothes parser | MIT on the model card, but trained on ATR (research-only dataset) | **Unverified** | ⚠️ (training-data provenance) |
| FASHN VTON v1.5 | Try-on candidate | Apache-2.0 (vendored README in `services/fashn-vton`) | README badge read locally. HF card **unverified**. It depends on fashn-human-parser (check its licence separately) | ⚠️ (until benchmarked and reviewed) |
| IDM-VTON | Try-on | CC BY-NC-SA 4.0. Quote: *"The codes and checkpoints in this repository are under the CC BY-NC-SA 4.0 license"* | **Verified** | ⛔ |
| CatVTON | Try-on | CC BY-NC-SA 4.0 | **Unverified** (repo URL returned 404) | ⛔ |
| OOTDiffusion | Try-on | CC BY-NC-SA 4.0 (weights) | **Unverified** | ⛔ |
| Ultralytics YOLO (v8/11) pose and seg | Not used | AGPL-3.0 (or a paid enterprise licence) | Prior knowledge | ⛔ (AGPL is incompatible with closed source unless a licence is bought) |
| Hunyuan3D-2.1 (vendored in `services/hunyuan3d`) | Image to 3D | Tencent Hunyuan Community License: territorial exclusions (EU, UK, South Korea) and a usage policy | **Unverified** | ⚠️ (legal review required, plus it needs a large GPU) |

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

- **Apache-2.0** (MediaPipe models, OpenCV): include the licence and NOTICE text in the app's open-source notices screen.
- **MIT** (Fashion-MNIST, if a model trained on it ships): keep the copyright notice.
- **CC BY 4.0** (ABO and anything derived from it): credit Amazon.com, link the licence, and note changes.
