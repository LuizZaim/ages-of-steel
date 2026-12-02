---
name: add-model
description: End-to-end 3D WW2 unit pipeline for Ages of Steel. Uses the user's logged-in browser to search and download free .glb models (Sketchfab/Poly Pizza), optimizes textures, auto-maps Mixamo/Unreal skeletons, adds 60 FPS animation, attaches weapons, validates build/smoke tests, and pushes to GitHub.
---

# Add-Model Autonomous Pipeline (Ages of Steel)

When invoked with `/add-model <search query OR local .glb path> [COUNTRY_CODE]`:

## Phase 1: Acquisition (Browser Logged-In)
If `<input>` is a search query (not an existing `.glb` path):
1. Use browser automation tools (already logged in on user's browser) to search Sketchfab (filters: `downloadable=true`, `features=rigged` or low/mid-poly `< 20k triangles`) or Poly Pizza for `<search query>`.
2. Pick the best free model (`CC0` or `CC-BY`) with realistic WW2 uniform/proportions.
3. Click **Download 3D Model -> glTF / GLB** (prefer 1K texture option if offered) and move/save the `.glb` into `models/<country_or_slug>.glb`.
4. Proceed immediately to Phase 2 without stopping.

## Phase 2: Guardrails & Asset Optimization
- **STRICT TOKEN RULE:** NEVER read binary `.glb` contents as text or read `provinces.js`. Use Python/Node scripts only to inspect JSON chunk headers (node names, bone names, animation clip names).
- **Zero Regression:** NEVER delete existing countries, units, listeners, CSS, or `save.js` keys.
- **Auto-Compress:** Check `.glb` size. If `> 3 MB`, run a Python/Node script (using `PIL`/`Pillow` or `gltf-transform` if installed) to downscale embedded textures to max `512x512` WebP/JPEG while keeping `map`, `normalMap`, and `roughnessMap` intact.
- Load models directly from `models/*.glb` via `THREE.GLTFLoader` (Three.js r147) instead of bloating `soldier-model.js` Base64.

## Phase 3: Auto-Rig, 60 FPS Animation & WW2 Visuals
Edit `index.html` surgically:
1. **Model Registry (`UNIT_MODELS`):** Register `models/<file>.glb` for `[COUNTRY_CODE]` (or fallback default) with `{ scale, hasHeadwear, tintMeshRegex }`.
2. **Universal Bone Auto-Mapper:** Detect both Mixamo (`mixamorigHips`, `mixamorigSpine`, `mixamorigRightHand`, `mixamorigLeftUpLeg`, `mixamorigRightUpLeg`) and Unreal/Sketchfab (`pelvis`, `spine`, `hand_r`, `thigh_l`, `thigh_r`, `upperarm_r`) bone names automatically.
3. **60 FPS Animation:**
   - If the `.glb` contains embedded clips (`Idle`/`Run`/`Fire`), bind them via `THREE.AnimationMixer`.
   - If NO clips exist, attach smooth **60 FPS procedural bone animation** updated every frame using clamped `deltaTime` (`Math.min(dt, 0.05)`) for breathing (`Idle`), marching leg/arm swing (`Run`), and recoil (`Fire`).
4. **WW2 Materials & Gear:**
   - Preserve original PBR textures (`mm.map`, `mm.normalMap`, `mm.roughnessMap`, `THREE.sRGBEncoding`). Apply subtle country color tint (`uni`) ONLY to uniform/clothes meshes (never skin/face).
   - Attach `rifle()` directly to the detected right-hand bone with proper grip offset/rotation (never at root/feet).
   - Skip adding extra `SphereGeometry` helmet if the model already includes headwear/hat/helmet.

## Phase 4: Build, Verification & Delivery (Mandatory)
1. Increment `?v=` query strings in `index.html` if any `.js`/`.css` changed.
2. Run `python build_dev.py` to regenerate `dev.html`.
3. Run `node tests/smoke.js` (Playwright) to confirm zero console errors and intact UI/battles.
4. Execute `git status`, `git add`, `git commit`, and `git push` to the active branch.
5. Reply in caveman style: state model chosen, commit hash, `git diff --stat`, and confirm PR is ready for merge.
