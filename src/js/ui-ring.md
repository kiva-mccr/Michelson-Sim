# ui-ring.js

The drag controls on the ring overlay: the tilt dot (`dotPos`, `tiltFromDot`, `glideTilt`), the field-of-view rim and wheel, and keyboard control (`renderOv` draws the overlay).

## Rules and pitfalls

- Controls are dragged, not slid. Only the white dot sets the tilt. It snaps to 0, 0 near the centre and appears on hover at 0, 0. The rim or the scroll wheel sets the field of view.
- The snap glides (MS-9, `glideTilt`): the tilt value itself moves over 300 ms (ease-out; doubled from 150 ms at Kiva's request), so every frame is the true pattern; leaving the snap circle glides back to the cursor, Reset tilt and double-click glide too, and reduced motion jumps. Typing a value or the arrow keys cancel a glide.
- Touch (MS-22): there is no hover, so on touch devices (`TOUCH`) the dot is always drawn at 0, 0, and larger. The dot and rim tolerances scale with `fat(e)`. A finger double-tap (two pointerdowns within 350 ms and 30 px) resets the tilt, since not every touch browser sends `dblclick`. A two-finger pinch sets the field of view, like the wheel.
- The field-of-view handle is a double-headed radial arrow in the accent colour (`rimIcon`, MS-24; it was a red dot). The overlay is clipped to the circle, so an arrow centred on the rim lost its outer half: it sits just inside (`iconAt`), and `onRim` also accepts presses on the arrow, since its inner arrowhead lies past the rim band's inner edge (a press there on touch used to open the copy menu instead of dragging). Larger on touch (`ICONK`) and while the rim is hovered or dragged.
- `ovHandle(g, k)` says whether a press is on the dot or the rim (or neither); the pointerdown and the copy menu's long-press (MS-23) both use it. Presses with a button other than the left one are ignored, so a right-click opens the copy menu instead of starting a drag.
- The colour controls (MS-27) are wired at the end: two segmented switches, Exposure (`exA`, `exP`) and Brightness (`brE` Eye, `brQ` Equal power; MS-28 replaced the two checkboxes), described in one table `SEG` (button id → switch, value) with `segGet`/`segSet`. `colourUI` sets `aria-pressed` from the saved state; each change calls `update(false)`, and the cache keys pick it up (`EXMODE` in `ringInputs`, `colKey()` in the plots, `slKey` in the sub-bands).
