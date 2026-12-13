# Credits

Source and license of every asset in the game.

## Paintings

| Asset | Source | License |
| --- | --- | --- |
| Vincent van Gogh, *The Starry Night* (June 1889) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_Starry_Night.jpg) | Public domain (the artist died in 1890) |
| Katsushika Hokusai, *Under the Wave off Kanagawa*, known as *The Great Wave* (about 1830–32) | [The Metropolitan Museum of Art, JP1847](https://www.metmuseum.org/art/collection/search/45434), through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) | Public domain (the artist died in 1849), open access |

The icon of the game is made from another painting by `tools/pipeline/build_icon.py`: Johannes Vermeer, *Girl with a Pearl Earring* (about 1665), [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:1665_Girl_with_a_Pearl_Earring.jpg), public domain (the artist died in 1675).

The `cosy` and `detailed` folders (`regions.png`, `regions.json`, `palette.json`), `flow.png`, `thumbnail.webp` and `painting.webp` are computed from these images by `tools/pipeline/build_painting.py`.

The quote on the last screen is translated from Van Gogh's letter to his brother Theo, Arles, July 1888 (public domain). The one of The Great Wave is translated from Hokusai's own postscript to *One Hundred Views of Mount Fuji* (1834, public domain).

## Scenery

Everything around The Starry Night is original, painted by code in `tools/pipeline/scenes/starry_night.py`. The irises, the chair, the wheat and the olive trees are nods to other paintings by Van Gogh, not copies.

Around The Great Wave, the sky, the water, the floor, the rail, the roof, the clothes-pegs and the small birds are original, drawn by code in `src/scene/modules/` and `tools/pipeline/scenes/great_wave.py`. Everything else is cut out of prints of the same series, *Thirty-six Views of Mount Fuji* (about 1830–32), by `tools/pipeline/scenes/hokusai_views.py` and `cargo_ship.py`. The prints were scanned by the Metropolitan Museum of Art and published on Wikimedia Commons under CC0:

| Piece | Print | Scan |
| --- | --- | --- |
| Boy, mother and child, lady, master, apprentice, amazed man, pilgrims, bell | *Sazai Hall at the Temple of the Five Hundred Arhats* | DP141020 |
| Waitress, resting ladies, curtain, sign | *Yoshida on the Tōkaidō* | DP141007 |
| Mount Fuji, shore, rowing boat, waves at the balcony | *Tago Bay near Ejiri on the Tōkaidō* | DP141037 |
| Cargo ship | *At Sea off Kazusa* | DP141056 |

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
