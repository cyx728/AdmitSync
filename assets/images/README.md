# University constellation background

`university-constellation.svg` is a self-contained rendering of the latest
[Canva design](https://canva.link/n8mcyuoh7hy8cle), read on 2026-12-11.
The source reports `updated_at: 1796925549` (Canva preview version 12).
It preserves the design's 63 emblems, positions, aspect ratios, colors and
decorative elements, including the user's latest background color, `#fbf5e7`.

The file has a 3840 × 2160 viewBox and a default output size of 7680 × 4320.
It was reconstructed from Canva's element data because native SVG export was
unavailable through the connector. Circles, dots and orbital paths are vectors;
seven emblems embed their original SVG assets. The remaining 56 emblems embed
the existing raster artwork using lossless WebP compression. Enlarging those
raster emblems remains limited by the source images' resolution.

## Homepage scenes

The earlier SVG is retained as an archive. The current page uses the 3840 × 2160
231-school design in `home/crests-231.webp`. Its 231 disc centers and radii are
in `home/crest-layout.json`, in the same pixel coordinates. The artwork is used
as a texture atlas and doubles as the fallback poster. The marks remain the
property of their respective institutions.

The seven WebP plates from commit `600690a` are unchanged. The six fixed
views in `scripts/dioramas.js` use plane (with a separate mobile composition),
america, hk, britain, earth and summer. Their orthographic UVs bake the original
view onto the geometry. Fine surface details and lighting come from the plates.
Changing the camera would require additional material and geometry work.

The home page renders each scene once on demand, using a shared WebGL 2
context. Open `tests/home-models.html` through the static server to compare
the seven full-resolution renders and inspect the untextured geometry.

The earlier flight rig, harbour posters and Natural Earth 1:110m polygons
in `home/land.json` are retained for reference. Three.js r180 is vendored under
`assets/vendor/three/` with its MIT license.
