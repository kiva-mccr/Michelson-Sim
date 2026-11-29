# cmf.js

First in the build order (MS-27). Data only: `CMF`, the CVRL CIE 2006 2° XYZ colour-matching functions (CIE 170-2:2015, CVRL file `lin2012xyz2e_1_7sf`) from 390 to 830 nm in 1 nm steps, x̄, ȳ, z̄ for each nm, rounded to 4 significant figures. `cmf()` in `physics.js` interpolates it linearly.

## Rules and pitfalls

- Until MS-27 the page embedded the 5 nm table up to 780 nm; interpolating it was off by up to 0.017 (z̄ at 442 nm, about 1%). Keep the 1 nm table.
- The CIE 2006 functions are normalised so the equal-energy spectrum has x̄, ȳ and z̄ sums equal (113.042 each over 390–830 nm). The Colour table check row tests that and four spot values typed from the 7-figure file; if you regenerate the table, those must still pass (tolerance 6e-4, the 4-figure rounding).
- 1 nm is far finer than any line width or sub-band here; the 0.1 nm table (about 130 KB) makes no visible difference.
