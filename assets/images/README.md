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

The summer section shows three separate photographs of Nassau Hall at
Princeton University. The dates and times below follow the source metadata.
Each photo and its displayed adaptation (registration on the central gable,
responsive crop, extended canopy above the night skyline and parallax layers) retain the licence linked in its row. The page links to the
matching photographer's original and licence. There is no time-based color
grading or artificial sky.

| Site time | Original and photographer | Taken | Licence | Local files |
| --- | --- | --- | --- | --- |
| Day | [Cannon Green and Nassau Hall, Princeton University](https://commons.wikimedia.org/wiki/File:Cannon_Green_and_Nassau_Hall,_Princeton_University.jpg) by Ken Lund | 2019-03-31 13:11 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | `home/nassau-green-day-{1600,3200}.webp`, from 5184 × 3539 |
| Sunset | [Nassau Hall, Princeton University, Princeton NJ](https://commons.wikimedia.org/wiki/File:Nassau_Hall,_Princeton_University,_Princeton_NJ.jpg) by John Phelan | 2013-11-04 16:13 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | `home/nassau-sunset-{1600,3200}.webp`, from 3264 × 2448 |
| Night | [Princeton University – Nassau Hall](https://commons.wikimedia.org/wiki/File:Princeton_University_-_Nassau_Hall_(28319503622).jpg) by Anthony Cuffari | 2016-05-11 21:33 | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) | `home/nassau-night-{1600,3200}.webp`, from 5184 × 3456 |

Day and golden-hour photographs look across Cannon Green. The night
exposure shows the entrance on the opposite elevation. The three photos
share a centreline, roof apex and ground line while preserving the different
sight lines to the cupola.

Archived Nassau Hall photographs from the previous layout

| Site time | Original and photographer | Taken | Licence | Local files |
| --- | --- | --- | --- | --- |
| Day | [Nassau Hall – Princeton University](https://commons.wikimedia.org/wiki/File:Nassau_Hall_-_Princeton_University_(55144981395).jpg) by Ajay Suresh (ajay_suresh) | 2026-03-10 11:47 | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | `home/nassau-day-{1600,3200}.webp`, resized and compressed |
| Sunset | [dusk falls over Nassau Hall](https://www.flickr.com/photos/klg19/6378484405/) by Karen Green (KLGreenNYC) | 2011-11-19 16:30 | [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/) | `home/nassau-sunset.jpg`, 1024 × 768 JPEG as served |

The retired `home/princeton-{1440,3000}.webp` files are resized copies of
Zeete's [Princeton University Graduate College, NJ – looking north](https://commons.wikimedia.org/wiki/File:Princeton_University_Graduate_College,_NJ_-_looking_north.jpg),
distributed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The current page does not request them.
