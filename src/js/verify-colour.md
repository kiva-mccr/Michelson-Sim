# verify-colour.js

The colour check rows (MS-27), run by `verify()` right after Ring pixels: Colour table, Ring colours and Exposure. Also `RPTS` (the 8 check pixels, shared with `ringBrute`), `ringShown` (the shown ring pixels as 8-bit RGBA) and `showRef` (the shown colour worked out separately, in XYZ).

## Rules and pitfalls

- Colour table: the embedded 4-figure table against values typed from CVRL's 7-figure file at 450, 555, 600 and 700 nm, and the CIE 2006 normalisation Σx̄ = Σȳ = Σz̄; 6e-4 relative.
- Ring colours: each check pixel's shown 8-bit colour, decoded to linear sRGB, against `showRef` of the exposure times the pixel's exact XYZ (`gridPix` in float64). `showRef` must not call `showLin`: it adds the XYZ of linear white, W = MX⁻¹(1, 1, 1) by Cramer's rule, rescales to Y and blends in XYZ, then converts. Tolerance 6e-3: 8-bit sRGB near white is about 4.5e-3 per step in linear light.
- The shown pixels are read from the canvas on screen: the 2-D canvas on the CPU paths, the WebGL2 canvas (it keeps its drawing buffer) drawn into a 2-D canvas. A WebGPU canvas can't be read back reliably in headless Chrome, so on WebGPU the row tones its XYZ readback with `xyzRGB` and says so; the WGSL `tone()` itself is only compiled (`tests/gpukernel.js`), never run in a test.
- Exposure: see `ring-exposure.md`.
