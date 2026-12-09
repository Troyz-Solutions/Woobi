# Dataset catalogue — Woobi AI

Licence classes and evidence are in [LICENSE_AUDIT.md](LICENSE_AUDIT.md).

- Sizes marked "~" are estimates from prior knowledge.
- Values marked "(verified)" were read from the official page on 2026-12-06.

Datasets live in `%WOOBI_AI_HOME%\datasets\<name>\`, which defaults to `C:\Woobi-AI\datasets`. Only `scripts/datasets.py download <name>` writes there, and it refuses anything that is not small and commercially usable.

## Downloaded

| Dataset | Source | Size | Images | Format | Annotations | Use | Licence | Status |
|---|---|---|---|---|---|---|---|---|
| **Fashion-MNIST** | github.com/zalandoresearch/fashion-mnist | 29.4 MB on disk | 60,000 train + 10,000 test (verified) | IDX gz, 28×28 grey | 10 garment classes | Classifier smoke tests, tiny fine-tuning experiments, CI | MIT (verified) | ✅ Downloaded and verified: shapes and 10 classes checked, SHA-256 in `manifest.json` |

## Candidates: commercial use plausible, review required before download

| Dataset | Official source | Size | Images | Annotations | Intended use | Licence | Notes |
|---|---|---|---|---|---|---|---|
| Amazon Berkeley Objects (ABO) | amazon-berkeley-objects.s3.amazonaws.com (AWS Open Data) | Large (~100+ GB with renders) | 147,702 products, 398,212 catalogue images, ~7,900 3D models, 2.1M renders (verified) | Product metadata, 3D GLB models, 360° spins | Module E (GLB pipeline research), product imagery | CC BY 4.0 (verified) | Mostly furniture and home goods, so few garments. Download **subsets only** (e.g. the metadata JSON, then filter). Free to read from S3 with no AWS account; never create billable resources |
| Fashionpedia | fashionpedia.github.io | ~3.5 GB | ~48k | 27 apparel categories, 19 parts, 294 attributes, instance masks | Module A/C: the best attribute and segmentation labels | Annotations CC BY 4.0; image rights mixed (unverified) | Image provenance must be cleared first |
| Open Images V7 (AWS registry) | registry.opendata.aws/open-images | ~500 GB full; class subsets are small | ~9M | Boxes, masks (e.g. "Dress", "Jeans", "Shirt"…), relationships | Module A/C with a class-filtered subset | Annotations CC BY 4.0, images CC BY 2.0 (unverified) | Per-image attribution required; use a downloader that filters by class |
| COCO 2017 keypoints | cocodataset.org | ~19 GB train images | ~118k (~150k person instances with keypoints) | 17 keypoints, person masks | Module B evaluation | Annotations CC BY 4.0, images mixed (unverified) | MediaPipe is already pretrained; use COCO only for evaluation |
| MPII Human Pose | human-pose.mpi-inf.mpg.de | ~12 GB | ~25k | 16 keypoints | Module B evaluation | Simplified BSD (unverified) | YouTube-frame provenance |

## Excluded from commercial workflows (documented for research awareness only)

| Dataset | Size | Why excluded |
|---|---|---|
| DeepFashion2 | 491,895 images (verified); ~15 GB | No licence stated; access by request form |
| DeepFashion / In-shop (CUHK) | ~800k | Non-commercial research agreement |
| ModaNet | Annotations ~101 MB (verified); images from Paperdoll | CC BY-NC 4.0 (verified) |
| VITON-HD | 11,647 + 2,032 pairs at 1024×768 (verified) | CC BY-NC 4.0, "research purposes only" (verified) |
| DressCode | ~53k pairs | Research-only agreement |
| LIP, ATR, CIHP | 50k / 18k / 38k | Research-only |
| Polyvore Outfits, Fashion-Gen, iMaterialist (Kaggle) | – | Research or competition terms |

## Recommended data strategy for a commercial Woobi

1. **Own your data.** Woobi already renders garments and avatars in Blender (`generate_*_blender.py`). Rendering labelled synthetic garments gives you masks, categories, colours and poses for free, and you own all of it.
2. **User-consented data.** Wardrobe uploads used for training need explicit opt-in consent and stay on device or in Woobi storage.
3. **Permissive public data** (Fashion-MNIST, ABO, and Fashionpedia/Open Images once cleared) for pretraining and evaluation, with attribution kept in `LICENSE.txt` inside each dataset folder.
4. **Storage budget.** The laptop has a 512 GB SSD. Keep `datasets/` under about 50 GB and stream or subset anything larger. `scripts/datasets.py` refuses a download that would leave less than 20 GB free.
