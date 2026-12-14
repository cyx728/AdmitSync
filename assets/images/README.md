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

The seven WebP illustrations from commit `600690a` are unchanged. They serve
as fallback posters, references, and source textures for selected surfaces.
The homepage renders a folded Three.js plane over a 2D cloud layer.
The cloud shader samples only the cloud bank of the desktop or portrait
illustration. The aircraft moves along the scroll path independently.
The remaining dioramas and four crest layers share a renderer that draws
once on demand.

The archived Oxford diorama uses façade detail and shallow parallax near the original
view. The original paper globe combines the visible paper relief with worldwide Natural Earth
1:110m coastlines from `home/land.json`. Its unobserved hemisphere is a
reconstruction. Open `tests/home-models.html` through the static server to
inspect the material, untextured and clay views. The initial SSIM score
includes the contribution from the reference textures.

Three.js r180 is vendored under `assets/vendor/three/` with its MIT license.


### Satellite Earth and Princeton

The live Earth uses three NASA Earth Observatory maps, re-encoded as WebP.

- `home/earth-day.webp` uses the July 2004 [Blue Marble Next Generation, topography](https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/base-topography/) mosaic.
- `home/earth-clouds.webp` uses the [Blue Marble cloud composite](https://science.nasa.gov/earth/earth-observatory/the-blue-marble-true-color-global-imagery-at-1km-resolution/).
- `home/earth-night.webp` uses the [2016 Black Marble city lights](https://science.nasa.gov/earth/earth-observatory/earth-at-night/maps/).

The site's local time preset drives simulated illumination, cloud drift and the
sunset transition. These are historical composites. The `home/globe-*.webp`
fallbacks are still frames of this same shader at the initial angle.

The summer section uses Zeete's photograph
[Princeton University Graduate College, NJ – looking north](https://commons.wikimedia.org/wiki/File:Princeton_University_Graduate_College,_NJ_-_looking_north.jpg)
from Wikimedia Commons. The 1440 and 3000 pixel WebP versions and the
displayed adaptations (crop, sky extension, color grading and parallax) are
licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
