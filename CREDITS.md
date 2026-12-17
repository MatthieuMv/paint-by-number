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
| Leonardo da Vinci, *Mona Lisa* (from about 1503) | Musée du Louvre, scanned by the C2RMF, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg) (`3840px-Mona_Lisa,_by_Leonardo_da_Vinci,_from_C2RMF_retouched.jpg`) | Public domain (the artist died in 1519) |
| Paul Klee, *Red Balloon* (*Roter Ballon*, 1922, 179) | Solomon R. Guggenheim Museum, New York, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Paul_Klee,_1922,_Red_Balloon,_oil_on_chalk-primed_gauze,_mounted_on_board,_31.7_x_31.1_cm,_Solomon_R._Guggenheim_Museum.jpg) (`Paul_Klee,_1922,_Red_Balloon,_oil_on_chalk-primed_gauze,_mounted_on_board,_31.7_x_31.1_cm,_Solomon_R._Guggenheim_Museum.jpg`, in its 3840-pixel version, `3840px-Paul_Klee,_1922,_Red_Balloon,_oil_on_chalk-primed_gauze,_mounted_on_board,_31.7_x_31.1_cm,_Solomon_R._Guggenheim_Museum.jpg`) | Public domain in Europe (the artist died in 1940), and in the United States according to the notice of Commons |
| Gustav Klimt, *The Kiss* (1907–08) | Belvedere, Vienna, scanned for the Google Cultural Institute, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg) (`3840px-The_Kiss_-_Gustav_Klimt_-_Google_Cultural_Institute.jpg`) | Public domain (the artist died in 1918) |
| Giuseppe Arcimboldo, *Autumn*, from *The Four Seasons* (1573) | Musée du Louvre, Paris, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Arcimboldo_-_Les_saisons_-_L%27automne.jpg) (`3840px-Arcimboldo_-_Les_saisons_-_L'automne.jpg`) | Public domain (the artist died in 1593) |
| Jean-Honoré Fragonard, *The Swing* (*Les Hasards heureux de l'escarpolette*, about 1767) | The Wallace Collection, London, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fragonard,_The_Swing.jpg) (`3840px-Fragonard,_The_Swing.jpg`) | Public domain (the artist died in 1806) |

The icon of the game is made from *Girl with a Pearl Earring* by `tools/pipeline/build_icon.py`.

The website of the Mauritshuis asks for non-commercial use of the photos that it offers for download. The files here come from Wikimedia Commons, which marks them as public domain: a faithful photo of a painting in the public domain gets no new right in the European Union (directive 2019/790, article 14).

The National Gallery claims rights on its photographs. Wikimedia Commons marks this one as public domain, for the same reason as above. To confirm before a release in the United Kingdom.

The picture of *Autumn* was photographed at Louvre-Lens by the Commons user JackyM59 after the restoration of 2024. The reflection of the room on its varnish was removed by `tools/pipeline/veil.py`.

The [Starry Night level](briefs/starry-night.md) and its [responsive study](briefs/two-skies/cypress/README.md) share thirteen WebP layers made with the built-in OpenAI image generator. The selected wide concept supplied the reference for the objects and terrain. The game’s wide sky supplied the reference for one repainted sky. See the [prompts and exports](briefs/two-skies/cypress/prompts.md). The numbered canvases, finished painting, piano and ambience come from the game. The release includes only the individual scenery assets. Study captures and concept sheets stay outside the app.

The nine [Two skies concepts](briefs/two-skies/README.md) were made with the built-in OpenAI image generator using [layout guides and prompts](briefs/two-skies/prompts.md). The three blue sky studies use a capture of the validated field as their reference. The Great Wave and its [First Visitor study](briefs/two-skies/visitor/README.md) use fourteen WebPs exported from five OpenAI images based on the wide veranda. See the [source prompts](briefs/two-skies/visitor/prompts.md). The wooden peg, koto, surf and Sakura come from The Great Wave. The game supplied the original scene captures, numbered panels and finished paintings. The comparison sheets remain outside the game.

*Girl with a Pearl Earring* and its [oak stand study](briefs/vermeer-v2/oak/README.md) share eight WebP exports from five images made with the built-in OpenAI image generator. The [prompts](briefs/vermeer-v2/oak/prompts.md) reference the selected wide composition. The pearls, thread, clasp and cast shadows are drawn in code. The numbered captures, portrait and sound come from the game. Only the eight scene layers ship with the portrait.

*Mona Lisa* and its [screw lift study](briefs/mona-lisa-v2/lift/README.md) share ten WebP exports from six images made with the built-in OpenAI image generator. The [prompts](briefs/mona-lisa-v2/lift/prompts.md) use the selected wide loggia as a reference. Numbered panels, portrait, music and stream come from the game. The game draws the cast shadows, rosemary stem and broken reflection in code.

The six [Autumn concept paintings](briefs/autumn-v2/README.md) were created for the project using the built-in OpenAI image generator. The [prompts](briefs/autumn-v2/prompts.md) identify each image. These comparison studies remain outside the game.

The [painted easel studies](briefs/easels/README.md) were made using the built-in OpenAI image generator with the existing pilot scenes and Autumn vineyard studies as references. The game panels are separate. The first easel designs, [earlier frames](briefs/frames/README.md) and animated swallow in [The Last Vintage](briefs/autumn-v2/vintage/README.md) are original drawings made in code. The earlier motion study and pilot used the front-facing Old Vine compositions, the dulcimer arrangements and the garden leaf ambience. The generated images remain under review for release.

The `cosy` and `detailed` folders (`regions.png`, `regions.json`, `palette.json`), `flow.png`, `thumbnail.webp` and `painting.webp` are computed from these images by `tools/pipeline/build_painting.py`.

The quote on the last screen is translated from Van Gogh's letter to his brother Theo, Arles, July 1888 (public domain). The one of The Great Wave is translated from Hokusai's own postscript to *One Hundred Views of Mount Fuji* (1834, public domain). The closing line for *Girl with a Pearl Earring* is original to Allegory in both languages. The one of *The Fighting Temeraire* is from the draft of a letter in a sketchbook of Turner (about 1845, British Museum), as printed in the catalog of the National Gallery by Judy Egerton (2000). Turner writes "consid[eratio]ns". The one of *The Kiss* is shortened and translated from an undated typescript by Klimt kept at the Wienbibliothek im Rathaus (AT-WBR-113407; the author died in 1918, public domain). The one of *Autumn* is translated from Gregorio Comanini's poem about Arcimboldo's *Vertumnus*, in *Il Figino* (Mantua, 1591, public domain). The one of the *Mona Lisa* is translated from Giorgio Vasari's life of Leonardo, in the edition of 1568 (public domain). The one of *The Swing* is translated from the journal of Charles Collé, October 1767 (the author died in 1783, public domain), where he tells what the painter Doyen told him. The one of *The Large Blue Horses* is translated from Franz Marc’s own notes of 1911–1912 (“Wie sieht ein Pferd die Welt?”, public domain), printed in his [*Briefe, Aufzeichnungen und Aphorismen*](https://www.gutenberg.org/ebooks/53845) (Paul Cassirer, Berlin, 1920).

The one of *Red Balloon* opens Paul Klee's *Pädagogisches Skizzenbuch* (Bauhaus book no. 2, Munich, 1925, page 6; public domain in Europe): "Eine aktive Linie, die sich frei ergeht, ein Spaziergang um seiner selbst willen, ohne Ziel." Read on a [scan of the first edition](https://luc.devroye.org/Bauhaus/PaulKlee-PaedagogischesSkizzenbuch-195.pdf), our own translations.

## Scenery

The [three Red Balloon concepts](briefs/red-balloon-v2/README.md) were painted with the built-in OpenAI image generator using the original painting and a paper placement guide. The [prompts](briefs/red-balloon-v2/prompts.md) document each setting. The same generator used the rooftop concept as a reference for [ten shared layers](briefs/red-balloon-v2/star/prompts.md). The thread, swifts, smoke and glints are drawn in code. The game and responsive study share [the same ten WebPs](public/paintings/red-balloon/scene/).

The [five responsive review studies](briefs/atelier/README.md) use 61 WebP elements exported from original images created with the built-in OpenAI image generator. Each prompt record identifies the reference artwork and any text-only requests. See [Autumn](briefs/atelier/autumn/prompts.md), [The Swing](briefs/atelier/the-swing/prompts.md), [The Large Blue Horses](briefs/atelier/large-blue-horses/prompts.md), [The Fighting Temeraire](briefs/atelier/fighting-temeraire/prompts.md) and [Red Balloon](briefs/atelier/red-balloon/prompts.md). The pen line, water glints, masks and motion are drawn in code. The panels and audio come from the game. The game and studies share fourteen elements for [Autumn](public/paintings/autumn/scene/), ten for [The Swing](public/paintings/the-swing/scene/), eleven for [The Large Blue Horses](public/paintings/large-blue-horses/scene/) and eleven for [The Fighting Temeraire](public/paintings/fighting-temeraire/scene/). The earlier Red Balloon study, A Walk in Ink, stays outside the release.

The original Starry Night field and sky were painted by code in `tools/pipeline/scenes/starry_night.py`. Its [wide sky](briefs/two-skies/cypress/sky-reference.webp) served as the reference for the current sky. The historical script now writes under `tools/pipeline/source/` to protect the release artwork.

The original Great Wave scenery supplied the peg from `tools/pipeline/scenes/great_wave.py`. The older Hokusai cutouts are archived as references. The historical generators now write to `tools/pipeline/source/great-wave-prints/`. The original scans came from the Metropolitan Museum of Art via Wikimedia Commons under CC0.

| Piece | Print | Scan |
| --- | --- | --- |
| Boy, mother and child, lady, master, apprentice, amazed man, pilgrims, bell | *Sazai Hall at the Temple of the Five Hundred Arhats* | DP141020 |
| Waitress, resting ladies, curtain, sign | *Yoshida on the Tōkaidō* | DP141007 |
| Mount Fuji, shore, rowing boat, waves at the balcony | *Tago Bay near Ejiri on the Tōkaidō* | DP141037 |
| Cargo ship | *At Sea off Kazusa* | DP141056 |

The [earlier lighting pilot](briefs/vermeer-v2/light/README.md) used an OpenAI-generated concept painting. It stays outside the release.

In the archived camera obscura for *Girl with a Pearl Earring*, the dark room, its light, the shutters, the pearls, the letter, the glass ball, the beam of light, the dust, the mill, the sails of the boat, the lid and the handle of the pitcher, and the swifts are original, made by code in `src/levels/girl-with-a-pearl-earring/` and `tools/pipeline/scenes/girl_with_a_pearl_earring.py`. Everything else is cut out of five other paintings by Johannes Vermeer by the same script:

| Piece | Painting | Source | License |
| --- | --- | --- | --- |
| Town, river, sky, hull of the boat, and the picture in the glass ball | *View of Delft* (about 1660–61) | Mauritshuis, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Johannes_Vermeer_-_View_of_Delft_-_92_-_Mauritshuis.jpg) | Public domain |
| Bread basket, rolls, blue jug, pot, blue cloth, plaster of the wall | *The Milkmaid* (about 1660) | [Rijksmuseum, SK-A-2344](https://www.rijksmuseum.nl/en/collection/SK-A-2344) | Public domain |
| Pitcher, jewelry box, map, carpet, window | *Young Woman with a Water Pitcher* (about 1662) | [The Metropolitan Museum of Art, 89.15.21](https://www.metmuseum.org/art/collection/search/437881) | CC0, open access |
| White jug, fruit and cloth | *A Maid Asleep* (about 1656–57) | [The Metropolitan Museum of Art, 14.40.611](https://www.metmuseum.org/art/collection/search/437878) | CC0, open access |
| Curtain, blue ribbon | *Allegory of the Catholic Faith* (about 1670–72) | [The Metropolitan Museum of Art, 32.100.18](https://www.metmuseum.org/art/collection/search/437877) | CC0, open access |

In the archived scene for *The Large Blue Horses*, the hills, the sky, the clouds, the tree trunks, the rainbow and the body of the great horse are original, painted by code in `tools/pipeline/scenes/large_blue_horses.py` and `marc_brush.py`; the threads of the canvas under their paint come from the photograph of *Blue Horse I*. The sleepers and the plants are cut out of other paintings by Franz Marc (who died in 1916), then repainted in the colors of the hill they sleep in, by the same script:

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

In the archived scene for *The Fighting Temeraire*, the canvas, spars, ropes and piles, the mist, the light of the sun and the moon, the lanterns and the fires are original, made by the original renderer and `tools/pipeline/scenes/fighting_temeraire.py`. The sky, the water, the ships and the gulls are cut out of other works by J. M. W. Turner, and the crimson cloud and the ghost of the Temeraire out of the painting itself, by the same script:

| Piece | Work | Source | License |
| --- | --- | --- | --- |
| Far ship, great ship, masts, buoy, raft, blue clouds, strokes of the water | *Keelmen Heaving in Coals by Moonlight* (1835) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner,_Keelmen_Heaving_in_Coals_by_Moonlight,_1835,_NGA_1225.jpg) | CC0, open access |
| Barge, brown sail, fishing smack, far bank, golden clouds | *Dort or Dordrecht: The Dort Packet-Boat from Rotterdam Becalmed* (1818) | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Dort_or_Dordrecht-_The_Dort_Packet-Boat_from_Rotterdam_Becalmed_-_Google_Art_Project.jpg) | Public domain |
| Hull on the stocks, men loading timber | *Teignmouth, Devonshire* | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Teignmouth,_Devonshire_-_Google_Art_Project.jpg) | Public domain |
| Steam tug, gulls | *Staffa, Fingal's Cave* (1831–32) | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Staffa,_Fingal%27s_Cave_-_Google_Art_Project.jpg) | Public domain |
| Afternoon sky | *Whalers* (about 1845) | The Metropolitan Museum of Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Whalers_MET_DP169567.jpg) | CC0, open access |
| Golden sky | *The Approach to Venice* (1844) | National Gallery of Art, Washington, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner,_Approach_to_Venice,_1844,_NGA_117.jpg) | CC0, open access |
| Evening sky | *Off the Nore* | Yale Center for British Art, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Joseph_Mallord_William_Turner_-_Off_the_Nore_-_Google_Art_Project.jpg) | Public domain |

**The Loggia of Two Horizons** was first explored in a paired development pilot for *Mona Lisa*. OpenAI image generation supplied the original [phone](briefs/mona-lisa-v2/loggia-phone.webp) and [wide](briefs/mona-lisa-v2/loggia-wide.webp) paintings and the four mist and valley studies in [the pilot brief](briefs/mona-lisa-v2/loggia/README.md). The masks, animation and reflected arch are original work for Allegory. The original paired studies remain outside the release. The pilot uses the existing viola organista recordings and thin stream.

In the retired dry valley scene for *Mona Lisa*, the landscape, the plants, the cat and the writing used the strokes of Leonardo da Vinci himself, taken from his sheets in the Royal Collection, Windsor, by `tools/pipeline/scenes/mona_lisa.py`. The scans come from Wikimedia Commons, which marks them as public domain (the artist died in 1519). The colors are ours. The water, the machine, the bridge, the boat, the cage and the birds were original drawings made in code. The generator in `tools/pipeline/scenes/mona_lisa.py` now writes reference material only.

| Piece | Sheet | Scan |
| --- | --- | --- |
| Blue range, and the grain of the red paper | *The Alps seen from Milan* (about 1510–12) | [RCIN 912410](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912410%2C_The_Alps_seen_from_Milan_c.1510-12.jpg) |
| Rocky mountains | *A mountainous landscape* (about 1506–10) | [RCIN 912406](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912406%2C_A_mountainous_landscape_c.1506-10.jpg) |
| Crag | *A mountain landscape* (about 1505–10) | [RCIN 912405](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912405%2C_A_mountain_landscape_c.1505-10.jpg) |
| Valley | *A view of the Adda river valley* (about 1511–13) | [RCIN 912398](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912398%2C_A_view_of_the_Adda_river_valley_c.1511-13.jpg) |
| Ferry | *A river landscape* (about 1511–13) | [RCIN 912400](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912400%2C_A_river_landscape_c.1511-13.jpg) |
| Layers of rock with the fall | *A hillside with an outcrop of stratified rock* (about 1510–13) | [RCIN 912394](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912394%2C_A_hillside_with_an_outcrop_of_stratified_rock_c.1510-13.jpg) |
| Willows | *Two willow trees (Salix sp.)* (about 1511–13) | [RCIN 912402](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912402%2C_Two_willow_trees_%28Salix_sp.%29_c.1511-13.jpg) |
| Oak with acorns | *Sprigs of oak and dyer's greenweed* (about 1506–12) | [RCIN 912422](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912422%2C_Sprigs_of_oak_and_dyer%27s_greenweed_c.1506-12.jpg) |
| Bramble | *A branch of blackberry* (about 1506–12) | [RCIN 912419](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912419%2C_A_branch_of_blackberry_c.1506-12.jpg) |
| Marsh marigold | *Marsh marigold (Caltha palustris) and wood anemone (Anemone nemorosa)* (about 1505–10) | [RCIN 912423](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912423%2C_Marsh_marigold_%28Caltha_palustris%29_and_wood_anemone_%28Anemone_nemorosa%29_c.1505-10.jpg) |
| Sedge | *Studies of two sedges* (about 1510–15) | [RCIN 912427](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912427%2C_Studies_of_two_sedges_c.1510-15.jpg) |
| The cat | *Cats, lions, and a dragon* (about 1517–18) | [RCIN 912363](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912363%2C_Cats%2C_lions%2C_and_a_dragon_c.1517-18.jpg) |
| Writing | *A note on the sky* (about 1503–4) | [RCIN 912327](https://commons.wikimedia.org/wiki/File:Leonardo_da_Vinci_-_RCIN_912327%2C_Verso_A_note_on_the_sky_c.1503-4.jpg) |

*The Kiss* and its [responsive Hanging Meadow study](briefs/the-kiss-v2/suspension/README.md) share ten cutouts from three transparent sheets made with the built-in OpenAI image generator. The [prompts](briefs/the-kiss-v2/suspension/prompts.md) reference the selected suspended easel. The sky comes from the original wide garden. The chains, fastenings, crescent and fallen petals are drawn in code. The numbered panels, finished painting, Brahms recording, ambience and glass chime come from the game. The eleven shared images ship with the game.

**The Hanging Meadow** began as a development pilot for *The Kiss*. OpenAI image generation supplied the original [phone](briefs/the-kiss-v2/garden-phone.webp) and [wide](briefs/the-kiss-v2/garden-wide.webp) paintings. The masks, animation and crescent effect are original work for Allegory. The [pilot](briefs/the-kiss-v2/meadow/README.md) reuses the Brahms recordings, gold room and glass finale. The original paired backgrounds remain outside the release.

The retired golden trees scene for *The Kiss* used original code to draw the trees, gold leaf, brass band, dust and loose leaves. The dark wall and meadow were sewn together from small pieces of the painting itself, and the ornaments were cut out of five working drawings by Gustav Klimt for the dining room of the Stoclet Palace in Brussels (about 1910–11), by `tools/pipeline/scenes/the_kiss.py`. The drawings belong to the MAK – Museum of Applied Arts, Vienna, and were scanned for Google Arts & Culture. All are in the public domain:

| Drawing | Source |
| --- | --- |
| *Expectation* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Expectation.jpg) |
| *Fulfilment* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:KlimtDieUmarmung.jpg) |
| *Rosebush* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:KlimtRosebush.jpg) |
| *Knight* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Ritter_Design.jpg) |
| *Tree of Life, part 4* | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Klimt_-_Nine_Cartoons_for_the_Stoclet_Frieze-_Part_4,_Part_of_the_tree_of_life_(1910-11).jpg) |

The original cellar and harvest giant for *Autumn* are archived. The historical generators in `tools/pipeline/scenes/autumn_vat.py` and `tools/pipeline/scenes/autumn.py` sample the barrel in the painting and the two public-domain works below.

| Piece | Painting | Source | License |
| --- | --- | --- | --- |
| The face and its body: melon, cheeks, nose, mouth, beard, pods, maize, cabbages, squash, leeks, artichoke, peppers, and most of the crown | *Vertumnus* (1591) | Skokloster Castle, Sweden, through [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Vertumnus_%C3%A5rstidernas_gud_m%C3%A5lad_av_Giuseppe_Arcimboldo_1591_-_Skoklosters_slott_-_91503.jpg) | Public domain |
| Sheaves of wheat, apples, ivy, the black grapes (recolored from the white ones) and the bunch with its leaves | *Four Seasons in One Head* (about 1590) | [National Gallery of Art, Washington](https://commons.wikimedia.org/wiki/File:Giuseppe_Arcimboldo,_Four_Seasons_in_One_Head,_c._1590,_NGA_142008.jpg), through Wikimedia Commons | CC0 |

In the archived scene for *The Swing*, the ropes, the ribbon, the velvet seat and its fringe, the slipper, the beam of light and the petals are original, made by the original renderer and `tools/pipeline/scenes/the_swing.py`. Many leaves are cut out of the painting itself. Everything else is cut out of other paintings by Jean-Honoré Fragonard by the same script:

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
| Erik Satie, *Gymnopédie No. 1*, orchestrated by Claude Debussy, while painting and at completion | Trio to orchestra, performed live in the game with added viola and cello lines | [Transcription and sample credits below](#listening-room-study) | Public-domain score, CC0 samples, original rendering |
| Erik Satie, *Gymnopédie No. 1* (1888), piano fallback | Robin Alciatore, piano, via Musopen | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Erik_Satie_-_gymnopedies_-_la_1_ere._lent_et_douloureux.ogg) | Public domain |
| Erik Satie, *Gymnopédie No. 3* (1888), title | Teknopazzo | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Gymnop%C3%A9die_no.3.ogg) | CC0 1.0 |
| Erik Satie, *Gymnopédie No. 1*, opening arranged for strings, harp and celesta, previous ending | Rendered by `tools/pipeline/build_audio.py` from the 1888 score | This repository | Public-domain score, original rendering |

Musopen asks to be credited and that its recordings are not sold on their own.

#### Listening room study

The comparison page reuses the Robin Alciatore recording and the night wind. Virtual piano and Evolving ensemble use [Evin Robertson’s public-domain edition of Gymnopédie No. 1](https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=37). The piano arrangement follows the bar timings of the recording. The celesta tone, variations and room response are generated in the browser.

- The Steinway B piano comes from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL/tree/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e), CC0 1.0. The study uses the close sustained samples at velocity layer 2.
- The cello and viola sections and concert harp come from [VS Chamber Orchestra Community Edition](https://github.com/sgossner/VSCO-2-CE/tree/440300901dfe9275fd84e0b7763af1f8443ae62e), CC0 1.0. Sam Gossner and Simon Dalzell recorded the sounds. Elan Hickler of Soundemote cut the samples. The strings use sustained vibrato at velocity layer 1 and the harp uses mezzo forte.
- Claude Debussy’s orchestration of Erik Satie’s *Gymnopédie No. 1* appears as II, *Lent et douloureux*, in E. Baudoux, plate 403. The [full score, pp. 4–7](https://e-voice.org.uk/policephilharmonic/downloads/view/archive/satie-gymnopedies-1-and-3-orchestrated-by-debussey/Full_Score.pdf#page=4) and [instrumental parts](https://s9.imslp.org/files/imglnks/usimg/b/b5/IMSLP285717-PMLP04215-ESatie_Gymnopedies_DebussyOrch_parts.pdf) are listed as public domain on [IMSLP](https://imslp.org/wiki/3_Gymnop%C3%A9dies_(Satie,_Erik)). The [digital transcription](tools/studies/music/debussy/orchestration.py), MIDI and stereo performance were made for this study. Strings, harps, flutes, oboe, horns and suspended cymbal use the same CC0 VSCO library, with [source paths and hashes](tools/studies/music/debussy/samples.json).
- Trio to orchestra, Layered Debussy and Evolving Debussy reuse the transcription, the synthetic room response and 63 of the same CC0 orchestral samples. The [additional viola and cello lines](tools/studies/music/debussy/export_live.py) and [orchestral player](src/levels/starry-night/music/orchestra.ts) are shared with the playable painting. The game uses the [Trio to orchestra arrangement](src/levels/starry-night/music/arrangement.ts). The stereo bank is encoded at 32 kHz and 112 kbps.
- The four piano and ensemble banks contain six-second mono slots, trimmed, levelled and encoded at 32 kHz and 80 kbps. The MIDI root notes in slot order are in [player.ts](tools/studies/music/player.ts).

### The Great Wave

| Track | Source | License |
| --- | --- | --- |
| *Before the Tea Cools*, painting and completion | [Original composition and rendering](tools/studies/wave/README.md) with synthesized koto and sampled cello, viola and concert flute. Uses the [VSCO sample manifest](tools/studies/music/debussy/samples.json) and synthetic room response from [The Starry Night](#listening-room-study). | Original score and synthesis, CC0 1.0 samples |
| *Sakura Sakura*, traditional Japanese song, for shakuhachi and koto, previous finale | Arranged and rendered by `tools/pipeline/build_wave_audio.py` | Public-domain melody, original rendering |
| Koto pieces for the title and painting fallback | Written for the game and rendered by the same script | Original |

### Girl with a Pearl Earring

| Track | Source | License |
| --- | --- | --- |
| *A Thread of Light*, painting and completion | [New variations on Daphne](tools/studies/pearl/README.md). Synthesized lute and chamber organ, cello section from the [VSCO sample manifest](tools/studies/music/debussy/samples.json) and synthetic room response from [The Starry Night](#listening-room-study) | Public-domain tune, original arrangement and synthesis, CC0 1.0 cello samples |
| *Doen Daphne d'over schoone maeght*, for lute, title and painting fallback | Themes printed by Jacob van Eyck in *Der Fluyten Lust-hof* (Amsterdam, 1644–1649), arranged and rendered by `tools/pipeline/build_lute_audio.py` | Public-domain melody, original arrangement and rendering |
| *Wat zal men op den avond doen*, for lute, in the middle of the painting fallback | The same | The same |
| *Engels Nachtegaeltje*, for lute, previous finale | The same | The same |

The notes of the three tunes were read from the editions on [flutetunes.com](https://www.flutetunes.com/tunes.php?id=4873). The arrangement and the sound are ours: nothing else of these editions is in the game.

### The Large Blue Horses

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| *Where the Hills Breathe*, painting and completion | Original music for piano, cello, viola and French horn | [Score and rendering](tools/studies/hill/README.md), [Steinway B and VSCO sample credits](#listening-room-study) | Original composition, CC0 1.0 samples |
| Alexander Borodin, *String Quartet No. 2*, III. *Notturno* (1881), painting fallback | Musopen String Quartet | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Borodin_-_String_Quartet_No._2_in_D_major_-_III._Notturno._Andante_%28Musopen_String_Quartet%29.flac) | Public domain, composition and recording |
| Alexander Borodin, *String Quartet No. 1*, II. *Andante con moto* (1879), its opening for the title and its last page for the previous finale | Musopen String Quartet | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Borodin_-_String_Quartet_No._1_in_A_major_-_II._Andante_con_moto_%28Musopen_String_Quartet%29.flac) | Public domain, composition and recording |

The mp3 copies made by Wikimedia Commons were cut, evened out a little and made less bright by `tools/pipeline/build_marc_audio.py`. The mountain air is synthesized. The original bell and bass effects are archived.

### The Fighting Temeraire

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| *A Light Astern*, painting and completion | Original music for harp, cello, French horn and flute | [Score and rendering](tools/studies/turner/README.md), [VSCO sample credits and room response](#listening-room-study) | Original composition, CC0 1.0 samples |
| Felix Mendelssohn, *Symphony No. 3 "Scottish"*, Op. 56, III. Adagio, without its three marches, painting fallback and comparison | Musopen Symphony Orchestra | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mendelssohn_-_Symphony_No._3_in_A_minor,_Op._56_%27Scottish%27_-_III._Adagio_(Musopen_Symphony).flac) | Public domain, composition and recording |
| Felix Mendelssohn, *The Hebrides*, Op. 26, two passages: the clarinets for the title, the opening for the finale comparison | Musopen Symphony Orchestra | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Mendelssohn_-_Hebrides_Overture_Fingal%27s_Cave.ogg) | Public domain, composition and recording |

Cut, joined and evened out by `tools/pipeline/build_turner_audio.py`. The same request of Musopen applies.

### Mona Lisa

| Track | Source | License |
| --- | --- | --- |
| *Before She Smiles*, title prelude, painting and completion | [Original waltz and rendering](tools/studies/loggia/README.md) with the [Steinway B, VSCO cello and viola samples and shared room response](#listening-room-study) | Original composition, CC0 1.0 samples |
| The musical riddle of Leonardo da Vinci, for a viola organista, painting fallback and comparison recordings | The notes D G A E F D E and A G E F G, which Leonardo wrote in a picture riddle (about 1490, Windsor, folio 12697), with their mirror and with voices of our own, rendered by `tools/pipeline/build_riddle_audio.py` | Public-domain melody, original arrangement and rendering |

The notes were read in Charles Nicholl, *Leonardo da Vinci: The Flights of the Mind*, and the folio in the work of Plinio Innocenzi. The viola organista is an instrument that Leonardo designed and never built: a wheel rubs strings that the keys press against it. Its sound is computed string by string in `viola_organista.py`.

### Red Balloon

| Track | Source | License |
| --- | --- | --- |
| *A Pocketful of Sky*, painting and completion, in review | [Original score and rendering](tools/studies/klee/README.md) with the [wooden bars](tools/pipeline/build_bars_audio.py), [VSCO cello and flute samples and shared room response](#listening-room-study) | Original composition and bar synthesis, CC0 1.0 samples |
| Johann Sebastian Bach, two-part *Invention No. 8* (BWV 779), for wooden bars, title and comparison finale | Notes typed by Allen Garvin from the edition of the Bach-Gesellschaft, [Mutopia](https://www.mutopiaproject.org/ftp/BachJS/BWV779/bach-invention-08/), rendered by `tools/pipeline/build_bars_audio.py` | Public-domain score, notes given to the public domain, original rendering |
| *Inventions No. 14, 11, 5 and 2* (BWV 785, 782, 776, 773), for wooden bars, painting fallback and comparison recording | The same, [Mutopia](https://www.mutopiaproject.org/cgibin/make-table.cgi?Composer=BachJS) | The same |

### The Kiss

Johannes Brahms, *Clarinet Trio in A minor*, op. 114 (1891), played by Paul Pitman (piano), Bang-Eun Lee (cello) and Michael Arnold (clarinet):

| Track | Source | License |
| --- | --- | --- |
| I. Allegro, opening, title | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_1.oga) | Public-domain score, CC0 recording |
| II. Adagio, while painting | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_2.oga) | The same |
| III. Andantino grazioso, opening, finished painting | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Brahms_Clarinet_Trio_3.oga) | The same |

### Autumn

| Track | Source | License |
| --- | --- | --- |
| Heinrich Isaac, *Innsbruck, ich muss dich lassen* (about 1495), for hammered dulcimer, harp and bass, title and painting | The four voices of the score, arranged and rendered by `tools/pipeline/build_dulcimer_audio.py` | Public-domain work, original arrangement and rendering |
| The same song turned into a dance in three beats, finished painting | The same | The same |

The notes were read from the score on [Wikipedia](https://en.wikipedia.org/wiki/Innsbruck,_ich_muss_dich_lassen). The arrangement and the sound are ours.

### The Swing

| Track | Performer | Source | License |
| --- | --- | --- | --- |
| François Couperin, *L'Art de toucher le clavecin* (1716): five pieces while painting, one for the title, one for the finished painting | David Joseph Stith, harpsichord | [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Fran%C3%A7ois_Couperin_%22L%27Art_de_toucher_le_Clavecin%22.wav) | CC0 1.0 |

The passages are cut and softened by `tools/pipeline/build_harpsichord_audio.py`.

## Sounds

Every sound effect, the night ambience (wind), the surf, the quiet room, the gold room, the tide and bells of the Temeraire, the thin stream, the leaves of the garden, the mountain air, the quiet studio and the pen on paper are synthesized by `tools/pipeline/build_audio.py`, `build_wave_audio.py`, `build_lute_audio.py`, `build_glass_audio.py`, `build_turner_audio.py`, `build_dulcimer_audio.py`, `build_riddle_audio.py`, `build_harpsichord_audio.py`, `build_marc_audio.py` and `build_bars_audio.py`. No samples are used.

## Fonts

| Font | License |
| --- | --- |
| Cormorant, by Christian Thalmann (through Fontsource) | SIL Open Font License 1.1 |
| Shippori Mincho, by FONTDASU (through Fontsource) | SIL Open Font License 1.1 |
| Figtree, by Erik Kennedy (through Fontsource) | SIL Open Font License 1.1 |
