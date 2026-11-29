# ring-exposure.js

The ring's exposure and the colour of one CPU ring pixel (MS-27): `EXMODE` ('auto' or 'peak', saved with the state as `em`), `viewOPD` (the OPD interval inside the field of view), `brightest` (the brightest shown colour over an OPD interval), `ringGain` (the exposure, cached) and `xyzRGB` (exposure, `showLin`, sRGB encoding).

## Rules and pitfalls

- Auto (view): the exposure puts the brightest point inside the field of view at a largest linear channel of 1. Peak: the zero-OPD bright fringe (the interferogram's peak, Σ p·X̄ over the sub-bands). Kiva chose these two (MS-27), replacing a fixed exposure with a number.
- `viewOPD` samples δ(u, v) on a 65² grid of the unit disc plus 256 rim points; δ is continuous on the disc, so its values fill [lo, hi]. `brightest` samples that interval 24 times per period of the finest fringe (at most 50 000 samples) with `pixVal` at zero footprint, then refines the best sample by golden-section search. The footprint average only lowers a pixel, so no at-rest pixel goes above 1 except by the tiny sampling miss, and `showLin` then blends it toward white instead of clipping.
- It costs 0.5–2 ms on the cloud host for the presets (`ringGain` is recomputed each frame while d moves, since the view's OPD range moves). Keep it cached by `slKey`, mode, d, θmax and tilt.
- `xyzRGB` is the one place a CPU ring pixel gets its colour; the export (MS-23) uses it too, so exported and displayed colours match. The GPUs do the same in `tone()` (`ring-shaders.js`).
- The Exposure check row repeats the Auto search 4× denser without refinement (or, for Peak, the δ = 0 colour by quadrature) and requires the brightest channel times the exposure to be 1 (2e-3 for Auto, 1e-2 for Peak, the XYZ tolerance).
