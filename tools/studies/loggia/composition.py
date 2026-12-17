"""Before She Smiles, a slow waltz in E flat for piano, cello and viola.

One bar per line. Left-hand voicing, right hand in eighths, and two
independent bowed lines in quarters. A dot holds a note, a dash rests.
"""

VOICINGS = {
    "Eb": "Eb3 Bb3 Eb4 G4", "Eb/G": "G2 Eb3 Bb3 Eb4", "Eb/Bb": "Bb2 Eb3 G3 Eb4",
    "Eb7": "Eb3 Bb3 Db4 G4",
    "Cm": "C3 G3 C4 Eb4", "Cm/Bb": "Bb2 G3 C4 Eb4",
    "Ab": "Ab2 Eb3 C4 Eb4", "Ab/C": "C3 Ab3 C4 Eb4", "Abm": "Ab2 Eb3 Cb4 Eb4",
    "Fm7": "F2 C3 Ab3 Eb4", "Fm/Ab": "Ab2 F3 C4 F4",
    "Bb": "Bb2 F3 Bb3 D4", "Bb/D": "D3 F3 Bb3 F4", "Bb7": "Bb2 F3 Ab3 D4",
    "Bbsus": "Bb2 F3 Bb3 Eb4", "Gm": "G2 D3 Bb3 D4", "G7": "G2 D3 B3 F4",
    "G/B": "B2 G3 B3 D4", "F/A": "A2 F3 C4 F4", "F7": "F2 C3 A3 Eb4",
    "Db": "Db3 Ab3 Db4 F4", "Bbm": "Bb2 F3 Bb3 Db4", "Bbm/Db": "Db3 F3 Bb3 F4",
}

# Passage, nominal quarter-note tempo, dynamic, left hand and score.
SECTIONS = [
    ("A glance", 61, .94, "lean", """
Eb     - . Bb4 C5 D5 .    | G3 . .    | - Eb4 .
Bb/D   Eb5 . . D5 Bb4 .   | F3 . D3   | Bb3 . .
Cm     G4 . . . Eb4 G4    | Eb3 . .   | C4 . Eb4
Ab     C5 . . Bb4 Ab4 .   | C3 . Eb3  | Eb4 . C4
Eb/G   G4 . . . - Bb4     | Bb2 . .   | Bb3 . G3
Fm7    Ab4 . G4 F4 Eb4 .  | C3 . F3   | C4 . .
Bbsus  F4 . . . Bb4 .     | Eb3 . F3  | Bb3 . F4
Bb7    D5 . C5 . Bb4 .    | F3 . Ab3  | D4 . -
Eb/G   G4 . Bb4 C5 Eb5 .  | G3 . Eb3  | Bb3 . G3
Abm    Db5 . Cb5 . Ab4 .  | Eb3 . .   | Eb4 . Cb4
Eb/Bb  G4 . . F4 Eb4 .    | G3 . F3   | Bb3 . .
Eb     Bb3 . . . - .      | Eb3 . .   | G3 . -
"""),
    ("Folded hands", 64, .97, "turn", """
Cm     Eb4 . G4 . Bb4 .   | C3 . Eb3  | G3 . C4
G/B    D5 . . C5 B4 .     | D3 . G3   | G3 . D4
Cm/Bb  C5 . G4 . Eb4 .    | Eb3 . .   | C4 . G3
F/A    F4 . . . G4 A4     | C3 . F3   | A3 . C4
Ab     Bb4 . Ab4 . Eb4 .  | Eb3 . C3  | C4 . Eb4
Eb/G   G4 . . . D4 Eb4    | Bb2 . .   | Bb3 . -
Fm7    F4 Ab4 C5 . Eb5 .  | C3 . Ab3  | Ab3 . C4
Bb7    D5 . . Bb4 Ab4 .   | F3 . D3   | F4 . D4
Gm     G4 . Bb4 . D5 .    | Bb2 . D3  | Bb3 . G3
Ab/C   Eb5 . C5 . Ab4 .   | Eb3 . .   | Ab3 . Eb4
Bbsus  Bb4 . F4 . Eb4 .   | Bb2 . F3  | Eb4 . Bb3
Bb     D4 . . . - .       | D3 . .    | F3 . -
"""),
    ("Silk", 69, 1, "flow", """
Eb     G4 . Bb4 C5 D5 .   | Eb3 . G3  | Bb3 . Eb4
Bb/D   F5 . . Eb5 D5 .    | F3 . Bb2  | D4 . Bb3
Cm     Eb5 . G4 Bb4 C5 .  | C3 . G3   | G3 . Eb4
Gm     D5 . . C5 Bb4 .    | D3 . .    | Bb3 . G3
Ab     C5 . Eb5 F5 G5 .   | Eb3 . C3  | C4 . Eb4
Eb/G   Bb5 . . G5 Eb5 .   | Bb2 . Eb3 | G4 . Eb4
Fm7    Ab5 . G5 F5 Eb5 .  | F3 . Ab3  | C4 . Ab3
Bb7    D5 . . . C5 Bb4    | F3 . D3   | D4 . -
Eb     G4 Bb4 Eb5 . D5 .  | G3 . .    | Bb3 . G3
Eb7    Db5 . Bb4 . G4 .   | Db3 . Eb3 | G3 . Db4
Ab     Ab4 . C5 . Eb5 .   | C3 . .    | C4 . Ab3
Abm    Cb5 . . . - .      | Eb3 . .   | Eb4 . -
"""),
    ("Half-light", 57, .88, "still", """
Eb/Bb  Bb4 . . . G4 .     | Eb3 . .   | G3 . Bb3
Ab/C   Ab4 . . . Eb4 .    | Ab3 . G3  | Eb4 . C4
Bbm/Db F4 . . Ab4 Bb4 .   | F3 . .    | Bb3 . Db4
Eb7    G4 . . . - .       | Db3 . Bb2 | Db4 . G3
Ab     Eb4 . . F4 G4 .    | C3 . Eb3  | Ab3 . C4
Db     Ab4 . . . F4 .     | F3 . .    | F4 . Db4
Bbm    Db4 . . Eb4 F4 .   | Db3 . F3  | Bb3 . -
Fm/Ab  C4 . . . - .       | C3 . .    | Ab3 . C4
Gm     D4 . G4 . A4 .     | Bb2 . D3  | G3 . Bb3
Cm     Bb4 . G4 . Eb4 .   | C3 . .    | Eb4 . C4
G7     F4 . . D4 B3 .     | D3 . B2   | B3 . G3
Cm     C4 . . . - .       | G2 . .    | Eb4 . -
"""),
    ("The sitter", 63, .99, "turn", """
Cm     - . G4 A4 B4 .     | Eb3 . .   | C4 . G3
G/B    C5 . . B4 G4 .     | D3 . G3   | G3 . D4
Cm/Bb  Eb4 . . . G4 Bb4   | C3 . Eb3  | G3 . C4
F/A    C5 . . Bb4 A4 .    | F3 . .    | C4 . F4
Fm/Ab  Ab4 . F4 . C4 .    | C3 . F3   | C4 . Ab3
Cm     Eb4 . . . D4 Eb4   | G3 . Eb3  | G3 . C4
G7     F4 . G4 B4 D5 .    | D3 . F3   | B3 . D4
Cm     Eb5 . . . - G4     | Eb3 . C3  | G3 . -
Ab     C5 . Bb4 Ab4 Eb4 . | C3 . Eb3  | Ab3 . C4
Eb/G   G4 . Eb4 . Bb3 .   | Bb2 . .   | G3 . Eb4
F7     A4 . G4 F4 Eb4 .   | C3 . A2   | Eb4 . C4
Bb     D4 . . . - .       | D3 . .    | Bb3 . -
"""),
    ("Sunlit path", 68, 1.04, "flow", """
Eb     Bb4 . Eb5 F5 G5 .  | G3 . Eb3  | Eb4 . Bb3
Bb/D   F5 . . D5 Bb4 .    | F3 . D3   | D4 . F4
Cm     G4 . C5 D5 Eb5 .   | Eb3 . G3  | C4 . G3
Cm/Bb  G5 . . Eb5 C5 .    | G3 . Eb3  | Eb4 . C4
Ab     Ab4 . C5 Eb5 F5 .  | C3 . Eb3  | C4 . Ab3
F/A    A5 . . G5 F5 .     | F3 . C3   | F4 . C4
Bbsus  Eb5 . C5 . Bb4 .   | F3 . Eb3  | Bb3 . Eb4
Bb7    D5 . . . - F5      | D3 . .    | F4 . -
Eb/G   G5 . F5 Eb5 Bb4 .  | Eb3 . G3  | G4 . Eb4
Ab     C5 . Eb5 . Ab5 .   | C3 . Eb3  | Eb4 . C4
Abm    Gb5 . Eb5 . Cb5 .  | Eb3 . .   | Cb4 . Ab3
Bb7    Bb4 . . . - .      | D3 . .    | Ab3 . -
"""),
    ("Almost", 59, .93, "lean", """
Eb     - . Bb4 C5 D5 .    | G3 . .    | - Eb4 .
Bb/D   Eb5 . . D5 Bb4 .   | F3 . D3   | Bb3 . .
Cm     G4 . . . Eb4 G4    | Eb3 . C3  | C4 . Eb4
Ab     C5 . . Bb4 Ab4 .   | C3 . Eb3  | Eb4 . C4
Eb/G   G4 . . Bb4 C5 .    | Bb2 . Eb3 | Bb3 . G3
Fm7    F5 . Eb5 . C5 .    | Ab3 . F3  | C4 . Ab3
Bb7    D5 . . C5 Bb4 .    | F3 . D3   | Ab3 . D4
Eb     G4 . . . - .       | Eb3 . .   | Bb3 . -
Ab/C   Eb4 . Bb4 C5 Eb5 . | Ab3 . Eb3 | C4 . Ab3
Abm    Cb5 . Ab4 . Eb4 .  | Eb3 . .   | Ab3 . Cb4
Eb/Bb  G4 . F4 . Eb4 .    | G3 . F3   | Bb3 . G3
Eb     Bb3 . . . - .      | Eb3 . .   | G3 . .
"""),
]
