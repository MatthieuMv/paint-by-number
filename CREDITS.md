# Credits

Source and license of every asset in the game.

## Paintings

| Asset | Source | License |
| --- | --- | --- |
| Vincent van Gogh, *The Starry Night* (June 1889) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_Starry_Night.jpg) | Public domain (the artist died in 1890) |
| Katsushika Hokusai, *Under the Wave off Kanagawa*, known as *The Great Wave* (about 1830–32) | [The Metropolitan Museum of Art, JP1847](https://www.metmuseum.org/art/collection/search/45434), through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) | Public domain (the artist died in 1849), open access |

The `cosy` and `detailed` folders (`regions.png`, `regions.json`, `palette.json`), `flow.png`, `thumbnail.webp` and `painting.webp` are computed from these images by `tools/pipeline/build_painting.py`.

The quote on the last screen is translated from Van Gogh's letter to his brother Theo, Arles, July 1888 (public domain). The one of The Great Wave is translated from Hokusai's own postscript to *One Hundred Views of Mount Fuji* (1834, public domain).

## Scenery

Everything around The Starry Night is original, painted by code in `tools/pipeline/scenes/starry_night.py`. The irises, the chair, the wheat and the olive trees are nods to other paintings by Van Gogh, not copies.

Around The Great Wave, the sky, sea, Mount Fuji, long clouds, headland, kites, cranes, spray, bamboo and small birds are original, drawn by `tools/pipeline/scenes/great_wave.py`. The great wave is traced from the print itself. The other pieces are traced by `tools/pipeline/scenes/hokusai_views.py` from prints of the same series, *Thirty-six Views of Mount Fuji* (about 1830–32), scanned by the Metropolitan Museum of Art and published on Wikimedia Commons under CC0:

| Piece | Print | Scan |
| --- | --- | --- |
| Island and village | *Enoshima in Sagami Province* | DP141035 |
| Cargo ships | *At Sea off Kazusa* | DP141056 |
| Fisherman on his rock | *Kajikazawa in Kai Province* | DP141013 |
| Pines | *Hodogaya on the Tōkaidō* | DP141038 |
| Barge, ferry and fishing boat | *Tsukudajima in Musashi Province* | DP141039 |
| Small clouds | *South Wind, Clear Sky* (Red Fuji) | DP141053 |

## Music

### The Starry Night

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| Erik Satie, *Gymnopédie No. 1* (1888), while painting | Robin Alciatore, piano, via Musopen | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg) | Public domain |
| Erik Satie, *Gymnopédie No. 3* (1888), title | Teknopazzo | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gymnop%C3%A9die_no.3.ogg) | CC0 1.0 |
| Erik Satie, *Gymnopédie No. 1*, opening arranged for strings, harp and celesta, finished painting | Rendered by `tools/pipeline/build_audio.py` from the 1888 score | This repository | Public-domain score, original rendering |

Musopen asks to be credited and that its recordings are not sold on their own.

### The Great Wave

| Track | Source | License |
| --- | --- | --- |
| *Sakura Sakura*, traditional Japanese song, for shakuhachi and koto, finished painting | Arranged and rendered by `tools/pipeline/build_wave_audio.py` | Public-domain melody, original rendering |
| Koto pieces for the title and for painting | Written for the game and rendered by the same script | Original |

## Sounds

Every sound effect, the night ambience (wind) and the surf are synthesized by `tools/pipeline/build_audio.py` and `build_wave_audio.py`. No samples are used.

## Fonts

| Font | License |
| --- | --- |
| Cormorant, by Christian Thalmann (through Fontsource) | SIL Open Font License 1.1 |
| Shippori Mincho, by FONTDASU (through Fontsource) | SIL Open Font License 1.1 |
| Figtree, by Erik Kennedy (through Fontsource) | SIL Open Font License 1.1 |
