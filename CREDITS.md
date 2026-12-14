# Credits

Source and license of every asset in the game.

## Paintings

| Asset | Source | License |
| --- | --- | --- |
| Vincent van Gogh, *The Starry Night* (June 1889) | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vincent_van_Gogh_Starry_Night.jpg) | Public domain (the artist died in 1890) |
| Katsushika Hokusai, *Under the Wave off Kanagawa*, known as *The Great Wave* (about 1830–32) | [The Metropolitan Museum of Art, JP1847](https://www.metmuseum.org/art/collection/search/45434), through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tsunami_by_hokusai_19th_century.jpg) | Public domain (the artist died in 1849), open access |
| Johannes Vermeer, *Girl with a Pearl Earring* (about 1665) | Mauritshuis, The Hague, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:1665_Girl_with_a_Pearl_Earring.jpg) (`1665_Girl_with_a_Pearl_Earring.jpg`) | Public domain (the artist died in 1675) |
| Franz Marc, *The Large Blue Horses* (*Die großen blauen Pferde*, 1911) | Walker Art Center, Minneapolis, 1942.1. Scan of The Yorck Project (2002), through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Franz_Marc_005.jpg) (`Franz_Marc_005.jpg`) | Public domain (the artist died in 1916) |
| J. M. W. Turner, *The Fighting Temeraire tugged to her last Berth to be broken up, 1838* (1839) | National Gallery, London, NG524, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Turner,_J._M._W._-_The_Fighting_T%C3%A9m%C3%A9raire_tugged_to_her_last_Berth_to_be_broken.jpg) (its copy 3840 pixels wide, `3840px-Turner,_J._M._W._-_The_Fighting_Téméraire_tugged_to_her_last_Berth_to_be_broken.jpg`) | Public domain (the artist died in 1851) |
| Gustav Klimt, *The Kiss* (1907–08) | Belvedere, Vienna, scanned for the Google Cultural Institute, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg) (`3840px-The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg`) | Public domain (the artist died in 1918) |

The icon of the game is made from *Girl with a Pearl Earring* by `tools/pipeline/build_icon.py`.

The website of the Mauritshuis asks for non-commercial use of the photos that it offers for download. The files here come from Wikimedia Commons, which marks them as public domain: a faithful photo of a painting in the public domain gets no new right in the European Union (directive 2019/790, article 14).

The National Gallery claims rights on its photographs. Wikimedia Commons marks this one as public domain, for the same reason as above. To confirm before a release in the United Kingdom.

The `cosy` and `detailed` folders (`regions.png`, `regions.json`, `palette.json`), `flow.png`, `thumbnail.webp` and `painting.webp` are computed from these images by `tools/pipeline/build_painting.py`.

The quote on the last screen is translated from Van Gogh's letter to his brother Theo, Arles, July 1888 (public domain). The one of The Great Wave is translated from Hokusai's own postscript to *One Hundred Views of Mount Fuji* (1834, public domain). The one of *Girl with a Pearl Earring* is from Marcel Proust's letter to Jean-Louis Vaudoyer, May 1921 (the author died in 1922, public domain), as transcribed in the [catalog of the sale of the letter](https://www.aguttes.com/en/lot/102888/12607518-proust-marcel-1871-1922-lettre-autographe-signee-adressee-a). The one of *The Fighting Temeraire* is from the draft of a letter in a sketchbook of Turner (about 1845, British Museum), as printed in the catalog of the National Gallery by Judy Egerton (2000). Turner writes "consid[eratio]ns". The one of *The Kiss* is shortened and translated from an undated typescript by Klimt kept at the Wienbibliothek im Rathaus (AT-WBR-113407; the author died in 1918, public domain). The one of *The Large Blue Horses* is translated from Franz Marc’s own notes of 1911–1912 (“Wie sieht ein Pferd die Welt?”, public domain), printed in his [*Briefe, Aufzeichnungen und Aphorismen*](https://www.gutenberg.org/ebooks/53845) (Paul Cassirer, Berlin, 1920).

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
| Town, river, sky, hull of the boat, and the picture in the glass ball | *View of Delft* (about 1660–61) | Mauritshuis, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_View_of_Delft_-_92_-_Mauritshuis.jpg) | Public domain |
| Bread basket, rolls, blue jug, pot, blue cloth, plaster of the wall | *The Milkmaid* (about 1660) | [Rijksmuseum, SK-A-2344](https://www.rijksmuseum.nl/en/collection/SK-A-2344) | Public domain |
| Pitcher, jewelry box, map, carpet, window | *Young Woman with a Water Pitcher* (about 1662) | [The Metropolitan Museum of Art, 89.15.21](https://www.metmuseum.org/art/collection/search/437881) | CC0, open access |
| White jug, fruit and cloth | *A Maid Asleep* (about 1656–57) | [The Metropolitan Museum of Art, 14.40.611](https://www.metmuseum.org/art/collection/search/437878) | CC0, open access |
| Curtain, blue ribbon | *Allegory of the Catholic Faith* (about 1670–72) | [The Metropolitan Museum of Art, 32.100.18](https://www.metmuseum.org/art/collection/search/437877) | CC0, open access |

Around *The Large Blue Horses*, the hills, the sky, the clouds, the tree trunks, the rainbow and the body of the great horse are original, painted by code in `tools/pipeline/scenes/large_blue_horses.py` and `marc_brush.py`; the threads of the canvas under their paint come from the photograph of *Blue Horse I*. The sleepers and the plants are cut out of other paintings by Franz Marc (who died in 1916), then repainted in the colors of the hill they sleep in, by the same script:

| Piece | Painting | Source | License |
| --- | --- | --- | --- |
| Head and mane of the great horse | *The Little Blue Horses* (1911), Staatsgalerie Stuttgart | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marc_die-kleinen-blauen-pferde.jpg) | Public domain |
| Green blades, first horse of the finale, threads of the canvas | *Blue Horse I* (1911), Lenbachhaus, Munich | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marc%2C_Franz_-_Blue_Horse_I_-_Google_Art_Project.jpg) | Public domain |
| Second horse of the finale, with its orange turned into blue | *Grazing Horses IV* (*The Red Horses*, 1911), Busch-Reisinger Museum | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Franz_Marc_-_Grazing_Horses_IV_-_2014.301_-_Busch%E2%80%93Reisinger_Museum.jpg) | Public domain |
| White dog | *Dog Lying in the Snow* (about 1911), Städel Museum, Frankfurt | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Dog_Lying_in_the_Snow_by_Franz_Marc_%28SM_2085%29.png) | Public domain |
| Fox | *Three Animals (Dog, Fox and Cat)* (1912), Kunsthalle Mannheim | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Franz_Marc_Drei_Tiere.jpg) | Public domain |
| Yellow cat | *The White Cat* (*Tomcat on a Yellow Cushion*, 1912), Kunstmuseum Moritzburg, Halle | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Franz_Marc_-_Kater_auf_gelbem_Kissen.jpg) | Public domain |
| Rose bull | *The White Bull* (1911), Solomon R. Guggenheim Museum, New York | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marc-bull.jpg) | Public domain |
| Green cow | *The World Cow* (1913), Museum of Modern Art, New York | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_World_Cow_by_Franz_Marc.jpg) | Public domain |
| Gray peaks, dark plant | *The Yellow Cow* (1911), Solomon R. Guggenheim Museum, New York | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Marc_die-gelbe-kuh.jpg) | Public domain |

Around *The Fighting Temeraire*, the canvas, spars, ropes and piles, the mist, the light of the sun and the moon, the lanterns and the fires are original, made by code in `src/levels/fighting-temeraire/` and `tools/pipeline/scenes/fighting_temeraire.py`. The sky, the water, the ships and the gulls are cut out of other works by J. M. W. Turner, and the crimson cloud and the ghost of the Temeraire out of the painting itself, by the same script:

| Piece | Work | Source | License |
| --- | --- | --- | --- |
| Far ship, great ship, masts, buoy, raft, blue clouds, strokes of the water | *Keelmen Heaving in Coals by Moonlight* (1835) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner,_Keelmen_Heaving_in_Coals_by_Moonlight,_1835,_NGA_1225.jpg) | CC0, open access |
| Barge, brown sail, fishing smack, far bank, golden clouds | *Dort or Dordrecht: The Dort Packet-Boat from Rotterdam Becalmed* (1818) | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Dort_or_Dordrecht-_The_Dort_Packet-Boat_from_Rotterdam_Becalmed_-_Google_Art_Project.jpg) | Public domain |
| Hull on the stocks, men loading timber | *Teignmouth, Devonshire* | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Teignmouth,_Devonshire_-_Google_Art_Project.jpg) | Public domain |
| Steam tug, gulls | *Staffa, Fingal's Cave* (1831–32) | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Staffa,_Fingal%27s_Cave_-_Google_Art_Project.jpg) | Public domain |
| Afternoon sky | *Whalers* (about 1845) | The Metropolitan Museum of Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whalers_MET_DP169567.jpg) | CC0, open access |
| Golden sky | *The Approach to Venice* (1844) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner,_Approach_to_Venice,_1844,_NGA_117.jpg) | CC0, open access |
| Evening sky | *Off the Nore* | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Off_the_Nore_-_Google_Art_Project.jpg) | Public domain |

Around *The Kiss*, the two trees, their gold leaf, the band of hammered brass, the dust and the loose leaves are original, made by code in `src/levels/the-kiss/`. The dark wall and the meadow are sewn together from small pieces of the painting itself, and the ornaments are cut out of five working drawings by Gustav Klimt for the dining room of the Stoclet Palace in Brussels (about 1910–11), by `tools/pipeline/scenes/the_kiss.py`. The drawings belong to the MAK – Museum of Applied Arts, Vienna, and were scanned for Google Arts & Culture. All are in the public domain:

| Drawing | Source |
| --- | --- |
| *Expectation* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Expectation.jpg) |
| *Fulfilment* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:KlimtDieUmarmung.jpg) |
| *Rosebush* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:KlimtRosebush.jpg) |
| *Knight* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Ritter_Design.jpg) |
| *Tree of Life, part 4* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Nine_Cartoons_for_the_Stoclet_Frieze-_Part_4,_Part_of_the_tree_of_life_(1910-11).jpg) |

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

### The Large Blue Horses

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| Alexander Borodin, *String Quartet No. 2*, III. *Notturno* (1881), while painting | Musopen String Quartet | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Borodin_-_String_Quartet_No._2_in_D_major_-_III._Notturno._Andante_%28Musopen_String_Quartet%29.flac) | Public domain, composition and recording |
| Alexander Borodin, *String Quartet No. 1*, II. *Andante con moto* (1879), its opening for the title and its last page for the finished painting | Musopen String Quartet | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Borodin_-_String_Quartet_No._1_in_A_major_-_II._Andante_con_moto_%28Musopen_String_Quartet%29.flac) | Public domain, composition and recording |

The mp3 copies made by Wikimedia Commons were cut, evened out a little and made less bright by `tools/pipeline/build_marc_audio.py`. Its mountain air, far bell, plucked double bass and wooden bars are synthesized.

### The Fighting Temeraire

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| Felix Mendelssohn, *Symphony No. 3 "Scottish"*, Op. 56, III. Adagio, without its three marches, while painting | Musopen Symphony Orchestra | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mendelssohn_-_Symphony_No._3_in_A_minor,_Op._56_%27Scottish%27_-_III._Adagio_(Musopen_Symphony).flac) | Public domain, composition and recording |
| Felix Mendelssohn, *The Hebrides*, Op. 26, two passages: the clarinets for the title, the opening for the finished painting | Musopen Symphony Orchestra | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mendelssohn_-_Hebrides_Overture_Fingal%27s_Cave.ogg) | Public domain, composition and recording |

Cut, joined and evened out by `tools/pipeline/build_turner_audio.py`. The same request of Musopen applies.

### The Kiss

Johannes Brahms, *Clarinet Trio in A minor*, op. 114 (1891), played by Paul Pitman (piano), Bang-Eun Lee (cello) and Michael Arnold (clarinet):

| Track | Source | License |
| --- | --- | --- |
| I. Allegro, opening, title | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_1.oga) | Public-domain score, CC0 recording |
| II. Adagio, while painting | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_2.oga) | The same |
| III. Andantino grazioso, opening, finished painting | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_3.oga) | The same |

## Sounds

Every sound effect, the night ambience (wind), the surf, the quiet room, the gold room, and the tide and bells of the Temeraire are synthesized by `tools/pipeline/build_audio.py`, `build_wave_audio.py`, `build_lute_audio.py`, `build_glass_audio.py` and `build_turner_audio.py`. No samples are used.

## Fonts

| Font | License |
| --- | --- |
| Cormorant, by Christian Thalmann (through Fontsource) | SIL Open Font License 1.1 |
| Shippori Mincho, by FONTDASU (through Fontsource) | SIL Open Font License 1.1 |
| Figtree, by Erik Kennedy (through Fontsource) | SIL Open Font License 1.1 |
