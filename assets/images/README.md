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

The harbour posters are still renders of the site's own low-poly ferry and
skyline. The globe projects [Natural Earth 1:110m land polygons](https://www.naturalearthdata.com/downloads/110m-physical-vectors/110m-land/)
from `home/land.json` onto a sphere. Three.js r180 is vendored under
`assets/vendor/three/` with its MIT license.
