---
name: add-model
description: End-to-end 3D WW2 unit pipeline for Ages of Steel. Uses the user's logged-in browser to search and download free .glb models (Sketchfab/Poly Pizza), optimizes textures, auto-maps Mixamo/Unreal skeletons, adds 60 FPS animation, attaches weapons, validates build/smoke tests, and pushes to GitHub.
---

# Add-Model Autonomous Pipeline (Ages of Steel)

When invoked with `/add-model <search query OR local .glb path> [COUNTRY_CODE]`:

## Phase 1: Acquisition (Browser Logged-In)
If `<input>` is a search query (not an existing `.glb` path):
1. Use browser automation tools (already logged in on user's browser) to search Sketchfab (filters: `downloadable=true`, `< 20k triangles`) or Poly Pizza for `<search query>`.
2. Pick the best free model (`CC0` or `CC-BY`) with realistic WW2 uniform/proportions.
3. Click **Download 3D Model -> glTF / GLB** (prefer 1K texture option) and move/save the `.glb` into `models/<country_or_slug>.glb`.

## Phase 2: Guardrails & Asset Optimization
- **STRICT TOKEN RULE:** NEVER read binary `.glb` contents as text or read `provinces.js`. Use Python/Node scripts only to inspect JSON chunk headers (node names, bone names, animation clip names).
- **Zero Regression:** NEVER delete existing countries, units, listeners, CSS, or `save.js` keys.
- **Auto-Compress:** If `.glb` size `> 3 MB`, run a Python/Node script (`PIL`/`Pillow` or `gltf-transform`) to downscale embedded textures to max `512x512` WebP/JPEG while keeping `map`, `normalMap`, and `roughnessMap` intact.

## Phase 3: Auto-Rig, 60 FPS Animation & WW2 Visuals
- Follow the repo's existing unit model architecture (such as `models/wehrmacht-model.js` and `index.html`).
- **Universal Bone Auto-Mapper:** Detect Mixamo (`mixamorig...`) and Unreal/Sketchfab (`pelvis`, `spine`, `hand_r`, `thigh_l`, `thigh_r`, `upperarm_r`) bones automatically.
- **60 FPS Animation:** Bind embedded clips (`Idle`/`Run`/`Fire`) via `THREE.AnimationMixer` OR attach smooth 60 FPS procedural bone animation (`Math.min(dt, 0.05)`) if no clips exist.
- **Materials & Gear:** Keep original PBR textures (`THREE.sRGBEncoding`), tint only clothes/uniform with country color (`uni`), attach `rifle()` to the right-hand bone, and skip extra helmet if headwear already exists.

## Phase 4: Build, Verification & Delivery
- Increment `?v=` in `index.html`, run `python build_dev.py`, run `node tests/smoke.js`, and execute `git add`, `git commit`, and `git push`.
- Reply in caveman style with commit hash and `git diff --stat`.
