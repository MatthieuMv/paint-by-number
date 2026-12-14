# Painting roadmap

The paintings planned for the game, by art movement. The list comes from the user and is not exhaustive: more can be added.

## Status

| Status | Meaning |
| --- | --- |
| `todo` | Not in the game yet |
| `to rework` | Playable. Rebuild the environment using the [shared artwork method](ART_DIRECTION.md#one-scene-across-screen-sizes). Keep the existing painting and saves. |
| `implemented` | The responsive scene is in the game and awaits human review |
| `human reviewed` | The user approved the responsive art direction. Device performance and release checks are recorded separately. |
| `license to verify` | Not 100% sure to be usable commercially. Do not start it |
| `not found` | No painting was found with this title. Do not start it |

Use this table for the current review state. Prior approvals, concept choices and studies remain useful design references. Move a rework to `implemented` once the playable version follows the method. Only the user can grant `human reviewed`.

## Rights

- The rule is the European one: a painting is free 70 years after the death of its painter. Any doubt means `license to verify`.
- Some paintings may not be free in the United States. They may be disabled there later: nothing to do for now.
- **Spain** keeps 80 years for painters who died before December 1987. Russolo, Schwitters, Manguin, Picabia, Dufy, Matisse, Derain, Kahlo, Léger and Tanguy are free there only between about 2028 and 2036. Disable their paintings in Spain, like in the United States.
- **Italy** asks for a permission and a fee for the commercial use of works held by its public museums, even very old ones. The Uffizi sued Jean Paul Gaultier over *La Naissance de Vénus*. Those works are `license to verify`.
- The rights on a photograph or on a modern copy are separate from those on the painting. Record the source of each picture in `CREDITS.md`.

When a painting has several versions, the best known is used. The notes say which one.

## Paintings

Of 74 paintings, 1 is human reviewed, 9 need rework, 52 are todo, 9 need license verification and 3 were not found.

### Before the Renaissance (prehistory to 1400)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Grotte du Pech Merle | Unknown | `license to verify` | Panel of the spotted horses. The photographs belong to their photographers, and the cave sets conditions |
| Papyrus mythologique de Nespakachouty | Unknown | `todo` | Choose the scene |
| Relevé de peinture murale : bordure décorative avec génies ailés | Unknown | `license to verify` | Probably a copy made by Lucien Cavro around 1930 (Louvre, Tell Ahmar). The date of his death was not found |
| Saint Eldrade, peinture de l'abbaye de Novalesa | Unknown | `license to verify` | Fresco owned by a public body in Italy |

### Renaissance (1400 to 1520)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| La Naissance de Vénus | Sandro Botticelli | `license to verify` | About 1485, Uffizi, Florence (Italian rule) |
| La Joconde | Léonard de Vinci | `to rework` | [Loggia pilot](briefs/mona-lisa-v2/loggia/README.md) predates the shared artwork method. Dry valley release at 11.4 MB, over the budget of 10 |
| La Création d'Adam | Michel-Ange | `todo` | |
| Le Jardin des délices | Jérôme Bosch | `todo` | Triptych, very dense: use the central panel |

### Mannerism (1520 to 1600)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Les Quatre Saisons : Automne | Giuseppe Arcimboldo | `to rework` | `src/levels/autumn`. 1573, Louvre: the only complete set. 10.5 MB, over the budget of 10. [Vineyard pilot](briefs/autumn-v2/vintage/README.md) in development and `vintage-study` |
| Les Quatre Saisons : Hiver | Giuseppe Arcimboldo | `todo` | 1573, Louvre: the only complete set |
| Les Quatre Saisons : Printemps | Giuseppe Arcimboldo | `todo` | 1573, Louvre: the only complete set |
| Les Quatre Saisons : Été | Giuseppe Arcimboldo | `todo` | 1573, Louvre: the only complete set |

### Baroque (1600 to 1750)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| La Jeune Fille à la perle | Johannes Vermeer | `to rework` | [The Room of Light](briefs/vermeer-v2/light/README.md) was approved under the earlier method. Keep the oak stand. Also the game icon |
| La Laitière | Johannes Vermeer | `todo` | |
| Le Tricheur à l'as de carreau | Georges de La Tour | `todo` | |
| Le Triomphe de la Divine Providence | Pierre de Cortone | `license to verify` | Ceiling of the Palazzo Barberini, a public museum in Rome (Italian rule) |

### Classicism (1630 to 1750)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Port de mer au soleil couchant | Claude Gellée | `todo` | |
| Paysage avec le mariage d'Isaac et Rebecca | Claude Gellée | `todo` | |
| La Cène | Philippe de Champaigne | `todo` | About 1652, the large version of the Louvre |
| L'Arrivée d'Ulysse à la cour du roi | Claude Gellée | `not found` | Not found among the works of Claude Gellée |

### Rococo (1720 to 1790)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Les Hasards heureux de l'escarpolette | Jean-Honoré Fragonard | `to rework` | `src/levels/the-swing`. 12.2 MB, over the budget of 10 |
| Les Bulles de savon | Jean Siméon Chardin | `todo` | About 1733–34, The Metropolitan Museum of Art: the oldest known version |
| Le Jardin chinois | François Boucher | `todo` | |
| Bouquet de fleurs dans un verre d'eau | Anne Vallayer-Coster | `not found` | |

### Neoclassicism (1760 to 1830)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Napoléon Ier sur le trône impérial | Jean-Auguste-Dominique Ingres | `todo` | |
| Le Serment des Horaces | Jacques-Louis David | `todo` | |
| Les Licteurs rapportent à Brutus les corps de ses fils | Jacques-Louis David | `todo` | |

### Ukiyo-e

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| La Grande Vague de Kanagawa | Katsushika Hokusai | `to rework` | Keep [The First Visitor](briefs/two-skies/visitor/README.md) as the chosen direction. Rebuild with shared elements. |
| Takiyasha la sorcière et le spectre du squelette | Utagawa Kuniyoshi | `todo` | Triptych, very wide |
| Le Fuji par temps clair | Katsushika Hokusai | `todo` | |
| Les Cinquante-trois Stations du Tōkaidō : Averse soudaine à Shōno | Utagawa Hiroshige | `todo` | 1833–34, Hōeidō edition |

### Romanticism (1820 to 1855)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Le Désespéré | Gustave Courbet | `todo` | |
| Le Dernier Voyage du Téméraire | J.M.W. Turner | `to rework` | `src/levels/fighting-temeraire`. 10.2 MB, over the budget of 10 |
| La Liberté guidant le peuple | Eugène Delacroix | `todo` | |
| Ophélie | John Everett Millais | `todo` | 1851–52, Pre-Raphaelite, a late branch of Romanticism |

### Realism (1848 to 1880)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Des glaneuses | Jean-François Millet | `todo` | |
| Le Marché aux chevaux | Rosa Bonheur | `todo` | 1852–55, The Metropolitan Museum of Art |
| Labourage nivernais | Rosa Bonheur | `todo` | 1849 |
| La Blanchisseuse | Honoré Daumier | `todo` | |

### Impressionism (1874 to 1900)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Le Bassin aux nymphéas | Claude Monet | `todo` | 1899, *harmonie verte*, Musée d'Orsay. Set aside on 14 December 2026: no open picture of this version reaches 2000 pixels. The National Gallery in London has a sister painting of the same year, the same bridge, 6000 pixels wide and marked public domain on Commons: the user chooses. Its brief is ready (`briefs/water-lily-pond.md`) |
| Le Déjeuner des canotiers | Pierre-Auguste Renoir | `todo` | |
| Danseuses bleues | Edgar Degas | `todo` | About 1897, pastel, Pushkin Museum. The oil of the Musée d'Orsay is another work |
| Les Raboteurs de parquet | Gustave Caillebotte | `todo` | |

### Post-Impressionism and Symbolism (1875 to 1910)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| La Nuit étoilée | Vincent van Gogh | `human reviewed` | [The Cypress and the Wind](briefs/starry-night.md) is the reference for the nine reworks. |
| Le Cri | Edvard Munch | `todo` | 1893, National Museum, Oslo |
| Le Baiser | Gustav Klimt | `to rework` | [Hanging Meadow pilot](briefs/the-kiss-v2/meadow/README.md) predates the shared artwork method. Golden trees release at 11.6 MB with the full Adagio |
| La Danse de la vie | Edvard Munch | `todo` | 1899–1900, National Museum, Oslo. Same cycle as *Le Cri*, before Expressionism |
| La Fée aux griffons | Gustave Moreau | `todo` | About 1876, Musée Gustave Moreau, Paris |

### Fauvism (1903 to 1910)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Fenêtre ouverte, Collioure | Henri Matisse | `todo` | |
| Bateaux dans le port de Collioure | André Derain | `todo` | |
| Les Affiches à Trouville | Raoul Dufy | `todo` | |
| Le Rocking-chair | Henri Manguin | `todo` | 1905, also called *La Sieste*, Villa Flora, Winterthur |

### Cubism (1907 to 1915)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| La Tour Eiffel | Robert Delaunay | `todo` | 1911, *Champs de Mars : La Tour rouge*, Art Institute of Chicago |
| Le Petit Déjeuner | Juan Gris | `todo` | 1915, Centre Pompidou, all painted. The one of 1914 (MoMA) is made of pasted papers |
| Contrastes de formes | Fernand Léger | `todo` | 1913, MoMA |
| La Conquête de l'air | Roger de La Fresnaye | `todo` | |

### Expressionism (1905 to 1920)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Cinq femmes dans la rue | Ernst Ludwig Kirchner | `todo` | |
| Les Grands Chevaux bleus | Franz Marc | `to rework` | `src/levels/large-blue-horses`. 10.4 MB, over the budget of 10 |
| Promenade | August Macke | `todo` | 1913, Lenbachhaus, Munich |

### Futurism (1910 to 1920)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Dynamisme d'un cycliste | Umberto Boccioni | `license to verify` | Private Italian collection, lent to a public museum in Milan (Italian rule) |
| Le Rémouleur | Kasimir Malevitch | `todo` | |
| Dynamisme d'une automobile | Luigi Russolo | `todo` | |
| Élasticité | Umberto Boccioni | `license to verify` | Museo del Novecento, Milan, a public museum (Italian rule) |

### Abstract art (1906 to today)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Les Peintures du temple : Les Dix Plus Grands, n° 7, L'Âge adulte | Hilma af Klint | `todo` | 1907, the best known of the 193 works of the series |
| Ballon rouge | Paul Klee | `to rework` | `src/levels/red-balloon`. 10.7 MB, over the budget of 10, but a screen loads only one of its three drawings |
| Udnie | Francis Picabia | `todo` | 1913, Centre Pompidou. An abstract work, painted before Dada |
| Soleil, Lune | Robert Delaunay | `todo` | 1913, *Contrastes simultanés : Soleil et Lune*, MoMA |

### Dada (1916 to 1923)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Parade amoureuse | Francis Picabia | `todo` | |
| L'Œil cacodylate | Francis Picabia | `license to verify` | Signed by many friends, some still protected (Cocteau, Duchamp, Man Ray). Mostly handwriting |
| Das Undbild | Kurt Schwitters | `license to verify` | Collage: the printed papers may have their own authors |

### Surrealism (1919 to 1966)

| Painting | Painter | Status | Notes |
| --- | --- | --- | --- |
| Catax | Francis Picabia | `todo` | About 1929. Picabia was close to the Surrealists without joining them |
| Lydia | Francis Picabia | `not found` | |
| Maman, Papa est blessé ! | Yves Tanguy | `todo` | |
| La Colonne brisée | Frida Kahlo | `todo` | 1944 |
