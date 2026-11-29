# physics.js

After `cmf.js` in the build order. Constants, colour (`cmf` reading the CVRL table in `cmf.js`, `showLin`: XYZ → the linear sRGB shown, keeping luminance, MS-27; `visXYZ` for the Brightness switch, `eqXYZ` the Equal-power colour; `markHex`, `barHex`), the presets and the state (`comps`, saved to localStorage under `STORE` = `mich-sim-v2` and read once into `SAVED`), the total power `Itot(cs)`, the spectrum shape (`shape`, `dens`, `P`), `gamma` (the normalised interferogram from Wiener–Khinchin) and `sublines` (the colour sub-bands of the current spectrum, cached; `splitBands(cs)` splits any component list, used by the speed test).

## Rules and pitfalls

- Line shapes are defined in wavenumber σ (µm⁻¹). Gaussians use `w = FWHM/(2√ln2)` and stay symmetric in σ.
- Heights are true peak densities: a Gaussian's power is `√π·a·w`, and a line's power is `√π·a·w₀` with w₀ from FWHM 0.008 µm⁻¹. Never rescale them for display.
- `sublines`: K is between 15 and 241, spanning ±2.8w, each sub-band at most 0.012 µm⁻¹ wide. Light outside 390–830 nm adds no colour under Eye but still counts in the power. Its key includes `EQB`.
- `showLin` is the only JavaScript implementation of the shown colour (plots, CPU ring via `xyzRGB`, export); the GLSL and WGSL `tone()` repeat it line for line, so change all three together. It adds just enough white to clear a negative channel and rescales to the true Y (luminance kept, dominant wavelength kept); with `white`, a colour above 1 blends toward the grey of its Y. Before MS-27 it only added white, which showed 420 nm 6.7× and 500 nm 2.9× too bright relative to 555 nm.
- `LUM` is the Y row of MX⁻¹ computed from MX itself, so the luminance of a shown colour is exactly the light's Y; `LS` (≈ 0.99996 with the 4-digit matrix) is the luminance of linear white.
- `EQB` (Brightness: Equal power, Kiva, MS-27/MS-28): `eqXYZ` divides each wavelength's XYZ by the largest channel of its own shown colour, before mixing (so mixtures and fringes stay exact for that weighted spectrum), and fades it toward `GREY` by `vis(ȳ)`: a smoothstep in ln ȳ from ȳ(390 nm) (`YLO`, from the table, so it is continuous at 390) to 1e-2. Both ends of the spectrum fade the same way. MS-27 had a separate IR/UV toggle that made grey appear abruptly below 390 nm while light up to 830 nm stayed a full red; Kiva found that inconsistent.
- The wavelength bar (`barHex`) is the equal-energy spectrum at its true relative luminance (Kiva chose option A of the MS-27 mock-ups), scaled so its brightest channel is 1. Line markers are `eqXYZ` (a full-strength hue fading to the mid grey #898989), and the interferogram trace mixes the same colours (`hueAt`).
- Anything drawn with `visXYZ` or `barHex` must have `colKey()` in its cache key.
- Any change here can move every output. Compare snapshots before and after (`tests/snapshot.js`).
- `css()` and `box()` are cached (`CSSC`, `SZC`, MS-13). `box(el)` returns [clientWidth, clientHeight] and caches it only when the width is nonzero; `SZC` is cleared on resize (ResizeObserver and window resize), `CSSC` on a theme or colour-scheme change. A new layout change that resizes an element without a resize event must clear its `SZC` entry.
- `gammaOf(cs)` gives `re(d)` and `mag(d)` with the same expressions as `gamma`, so results are bit-identical; keep them in step if `gamma` changes.
- `SWT` (sweep seconds per pass, MS-14) is saved with the state as `swt` and clamped to 0.5–600 s by `SWTset`. `EQB` (and `EXMODE` from `ring-exposure.js`) are saved as `eqb`, `em` (MS-27); an old saved `iruv` is ignored.
- Plot canvases size themselves with `DPR()`, not `window.devicePixelRatio`: an export (MS-23) sets `XDPR` to its scale for one synchronous redraw. `fitRing` keeps the real device pixel ratio.
