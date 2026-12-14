# Credits

Source and license of every asset in the game.

## Paintings

| Asset | Source | License |
| --- | --- | --- |
| Vincent van Gogh, *The Starry Night* (June 1889) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_Starry_Night.jpg) | Public domain (the artist died in 1890) |
| Katsushika Hokusai, *Under the Wave off Kanagawa*, known as *The Great Wave* (about 1830–32) | [The Metropolitan Museum of Art, JP1847](https://www.metmuseum.org/art/collection/search/45434), through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) | Public domain (the artist died in 1849), open access |
| Johannes Vermeer, *Girl with a Pearl Earring* (about 1665) | Mauritshuis, The Hague, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:1665_Girl_with_a_Pearl_Earring.jpg) (`1665_Girl_with_a_Pearl_Earring.jpg`) | Public domain (the artist died in 1675) |
| Jean-Honoré Fragonard, *The Swing* (*Les Hasards heureux de l'escarpolette*, about 1767) | The Wallace Collection, London, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fragonard,_The_Swing.jpg) (`3840px-Fragonard,_The_Swing.jpg`) | Public domain (the artist died in 1806) |

The icon of the game is made from *Girl with a Pearl Earring* by `tools/pipeline/build_icon.py`.

The website of the Mauritshuis asks for non-commercial use of the photos that it offers for download. The files here come from Wikimedia Commons, which marks them as public domain: a faithful photo of a painting in the public domain gets no new right in the European Union (directive 2019/790, article 14).

The `cosy` and `detailed` folders (`regions.png`, `regions.json`, `palette.json`), `flow.png`, `thumbnail.webp` and `painting.webp` are computed from these images by `tools/pipeline/build_painting.py`.

The quote on the last screen is translated from Van Gogh's letter to his brother Theo, Arles, July 1888 (public domain). The one of The Great Wave is translated from Hokusai's own postscript to *One Hundred Views of Mount Fuji* (1834, public domain). The one of *Girl with a Pearl Earring* is from Marcel Proust's letter to Jean-Louis Vaudoyer, May 1921 (the author died in 1922, public domain), as transcribed in the [catalog of the sale of the letter](https://www.aguttes.com/en/lot/102888/12607518-proust-marcel-1871-1922-lettre-autographe-signee-adressee-a). The one of *The Swing* is translated from the journal of Charles Collé, October 1767 (the author died in 1783, public domain), where he tells what the painter Doyen told him.

## Scenery

Everything around The Starry Night is original, painted by code in `tools/pipeline/scenes/starry_night.py`. The irises, the chair, the wheat and the olive trees are nods to other paintings by Van Gogh, not copies.

Around The Great Wave, the sky, the water, the floor, the rail, the roof, the clothes-pegs and the small birds are original, drawn by code in `src/scene/modules/` and `tools/pipeline/scenes/great_wave.py`. Everything else is cut out of prints of the same series, *Thirty-six Views of Mount Fuji* (about 1830–32), by `tools/pipeline/scenes/hokusai_views.py` and `cargo_ship.py`. The prints were scanned by the Metropolitan Museum of Art and published on Wikimedia Commons under CC0:

| Piece | Print | Scan |
| --- | --- | --- |
| Boy, mother and child, lady, master, apprentice, amazed man, pilgrims, bell | *Sazai Hall at the Temple of the Five Hundred Arhats* | DP141020 |
| Waitress, resting ladies, curtain, sign | *Yoshida on the Tōkaidō* | DP141007 |
| Mount Fuji, shore, rowing boat, waves at the balcony | *Tago Bay near Ejiri on the Tōkaidō* | DP141037 |
| Cargo ship | *At Sea off Kazusa* | DP141056 |

Around *Girl with a Pearl Earring*, the dark room, its light, the shutters, the pearls, the letter, the glass ball, the beam of light, the dust, the mill, the sails of the boat, the lid and the handle of the pitcher, and the swifts are original, made by code in `src/levels/girl-with-a-pearl-earring/` and `tools/pipeline/scenes/girl_with_a_pearl_earring.py`. Everything else is cut out of five other paintings by Johannes Vermeer by the same script:

| Piece | Painting | Source | License |
| --- | --- | --- | --- |
| Town, river, sky, barge, two women, and the picture in the glass ball | *View of Delft* (about 1660–61) | Mauritshuis, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_View_of_Delft_-_92_-_Mauritshuis.jpg) | Public domain |
| Bread basket, rolls, blue jug, pot, blue cloth, plaster of the wall | *The Milkmaid* (about 1660) | [Rijksmuseum, SK-A-2344](https://www.rijksmuseum.nl/en/collection/SK-A-2344) | Public domain |
| Pitcher, jewelry box, map, carpet, window | *Young Woman with a Water Pitcher* (about 1662) | [The Metropolitan Museum of Art, 89.15.21](https://www.metmuseum.org/art/collection/search/437881) | CC0, open access |
| White jug, fruit and cloth | *A Maid Asleep* (about 1656–57) | [The Metropolitan Museum of Art, 14.40.611](https://www.metmuseum.org/art/collection/search/437878) | CC0, open access |
| Curtain, blue ribbon | *Allegory of the Catholic Faith* (about 1670–72) | [The Metropolitan Museum of Art, 32.100.18](https://www.metmuseum.org/art/collection/search/437877) | CC0, open access |

Around *The Swing*, the ropes, the ribbon, the velvet seat and its fringe, the beam of light and the petals are original, made by code in `src/levels/the-swing/` and `tools/pipeline/scenes/the_swing.py`. The slipper is cut out of the painting itself, and so are many leaves. Everything else is cut out of other paintings by Jean-Honoré Fragonard by the same script:

| Piece | Painting | Source | License |
| --- | --- | --- | --- |
| The park behind the leaves, the lady on the far swing, some leaves | *The Swing* (about 1775–80) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean_Honor%C3%A9_Fragonard,_The_Swing,_c._1775-1780,_NGA_46116.jpg) | CC0, open access |
| The park behind the leaves | *Blindman's Buff* (about 1775–80) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean_Honor%C3%A9_Fragonard,_Blindman%27s_Buff,_c._1775-1780,_NGA_46115.jpg) | CC0, open access |
| Golden twig | *A Game of Horse and Rider* (about 1775–80) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean_Honor%C3%A9_Fragonard,_A_Game_of_Horse_and_Rider,_c._1775-1780,_NGA_32683.jpg) | CC0, open access |
| Hanging twig, some leaves | *A Game of Hot Cockles* (about 1775–80) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean_Honor%C3%A9_Fragonard,_A_Game_of_Hot_Cockles,_c._1775-1780,_NGA_32684.jpg) | CC0, open access |
| Urn, white roses, some leaves | *The Progress of Love: The Pursuit* (1771–72) | The Frick Collection, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Progress_of_Love_-_The_Pursuit_-_Fragonard_1771-72.jpg) | Public domain |
| Lover on the wall, Venus and Cupid, pink and red roses, some leaves | *The Progress of Love: The Meeting* (1771–72) | The Frick Collection, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Jean-Honor%C3%A9_Fragonard_-_Les_Progr%C3%A8s_de_l%27amour_-_Le_rendez-vous_-_Google_Art_Project.jpg) | Public domain |
| Cupid on his globe, some leaves | *The Progress of Love: Reverie* (1771–72) | The Frick Collection, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Progress_of_Love_-_Reverie_-_Fragonard_1771-72.jpg) | Public domain |
| Bouquet with its letter, spaniel | *The Love Letter* (early 1770s) | The Metropolitan Museum of Art, 49.7.49, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Love_Letter_MET_DP-1014-001.jpg) | CC0, open access |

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

### Girl with a Pearl Earring

| Track | Source | License |
| --- | --- | --- |
| *Doen Daphne d'over schoone maeght*, for lute, title and painting | Themes printed by Jacob van Eyck in *Der Fluyten Lust-hof* (Amsterdam, 1644–1649), arranged and rendered by `tools/pipeline/build_lute_audio.py` | Public-domain melody, original arrangement and rendering |
| *Wat zal men op den avond doen*, for lute, in the middle of the painting music | The same | The same |
| *Engels Nachtegaeltje*, for lute, finished painting | The same | The same |

The notes of the three tunes were read from the editions on [flutetunes.com](https://www.flutetunes.com/tunes.php?id=4873). The arrangement and the sound are ours: nothing else of these editions is in the game.

### The Swing

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| François Couperin, *L'Art de toucher le clavecin* (1716): five pieces while painting, one for the title, one for the finished painting | David Joseph Stith, harpsichord | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fran%C3%A7ois_Couperin_%22L%27Art_de_toucher_le_Clavecin%22.wav) | CC0 1.0 |

The passages are cut and softened by `tools/pipeline/build_harpsichord_audio.py`.

## Sounds

Every sound effect, the night ambience (wind), the surf, the quiet room and the leaves of the garden are synthesized by `tools/pipeline/build_audio.py`, `build_wave_audio.py`, `build_lute_audio.py` and `build_harpsichord_audio.py`. No samples are used.

## Fonts

| Font | License |
| --- | --- |
| Cormorant, by Christian Thalmann (through Fontsource) | SIL Open Font License 1.1 |
| Shippori Mincho, by FONTDASU (through Fontsource) | SIL Open Font License 1.1 |
| Figtree, by Erik Kennedy (through Fontsource) | SIL Open Font License 1.1 |
