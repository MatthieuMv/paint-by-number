"""A Pocketful of Sky, in 6/8. A dot holds the note and a dash lifts it.
Each bar gives the left hand's chord, the right mallet, cello and flute.
"""

LEFT = {
    "F": "F3 C4 A3", "Fa": "A3 C4 F4", "Fc": "C3 A3 F3",
    "C": "C3 G3 E4", "Ce": "E3 C4 G3", "C7": "C3 Bb3 E4",
    "Dm": "D3 A3 F4", "Df": "F3 D4 A3", "D7": "D3 A3 F#4",
    "Bb": "Bb2 F3 D4", "Bd": "D3 Bb3 F3", "Bbm": "Bb2 F3 Db4",
    "Gm": "G3 D4 Bb3", "G7": "G3 D4 B3", "A7": "A2 E3 C#4",
    "Am": "A3 E4 C4", "F7": "F3 C4 Eb4", "Eb": "Eb3 Bb3 G3",
}

# Passage, dotted quarters per minute, weight, accompaniment, twelve measures.
SECTIONS = [
    ("One window", 43, .96, "rock", """
F   F4 . C5 A4 . G4 | F2 .  | A4 . . - C5 .
Ce  E4 . . - G4 A4  | G2 C3 | G4 .
Dm  F4 . A4 D5 . C5 | A2 .  | F4 . . A4 . .
Fa  A4 . . G4 . F4  | C3 A2 | C5 . . . A4 .
Bb  D4 F4 . Bb4 . A4| Bb2 D3| F4 .
Gm  G4 . . - D4 F4  | G2 .  | Bb4 . . A4 G4 .
C7  E4 . G4 C5 Bb4 .| C3 E3 | G4 .
F   A4 . . - C4 .   | F3 .  | F4 . . G4 A4 .
Bd  F4 . Bb4 D5 . . | Bb2 . | Bb4 . . A4 F4 .
Fa  C5 . A4 - G4 A4 | A2 F2 | A4 . . G4 . .
C7  G4 . E4 G4 . .  | G2 C3 | Bb4 . . G4 . .
F   F4 . . . - .    | F2 .  | A4 . . . G4 .
"""),
    ("Soft paws", 49, .92, "skip", """
Dm  A4 . F4 - A4 D5 | D3 .  | F4 .
Am  C5 . . E4 . G4  | C3 A2 | A4 . . G4 . .
Bb  F4 . D4 - F4 Bb4| Bb2 . | D5 . . . C5 .
Fa  A4 . . - G4 F4  | A2 .  | C5 . . A4 . .
Gm  D4 . G4 Bb4 A4 G4| G2 D3| Bb4 . . D5 . .
Dm  F4 . . A4 . F4  | A2 .  | A4 . . F4 . .
A7  E4 . C#4 E4 G4 .| E3 A2 | A4 . . G4 E4 .
Dm  F4 . . - D4 E4  | D3 .  | F4 . . A4 . .
Df  F4 A4 . D5 . A4 | F2 A2 | D5 . . C5 . .
G7  B4 . G4 - F4 D4 | G2 B2 | G4 . . D5 . .
C   E4 . G4 C5 . .  | C3 G2 | E5 . . D5 . .
C7  Bb4 . . G4 . E4 | C3 .  | C5 . . . Bb4 .
"""),
    ("Swifts", 51, 1, "turn", """
F   A4 C5 . F5 . E5 | F3 C3 | A4 .
Bb  D5 . Bb4 F4 . G4| D3 .  | F4 . . Bb4 . .
Fa  A4 C5 . E5 . C5 | C3 A2 | C5 . . A4 . .
Dm  D5 . . - A4 .   | D3 .  | F4 . . G4 A4 .
Gm  Bb4 A4 G4 D5 . A4| Bb2 .| G4 .
C7  Bb4 . G4 E4 . . | G2 C3 | E5 . . D5 C5 .
F   F4 A4 . C5 . F5 | F2 A2 | A4 .
F7  Eb5 . . C5 . .  | C3 .  | G4 . . A4 . .
Bb  D5 Bb4 . F4 . D4| Bb2 D3| Bb4 . . C5 D5 .
Bbm F4 . Ab4 Db5 . .| Db3 . | Ab4 .
Fc  C5 A4 . G4 . F4 | C3 .  | A4 . . C5 . .
C7  E4 . . - C4 .   | E3 C3 | Bb4 . . G4 . .
"""),
    ("The thread", 42, .94, "rock", """
F   F4 . C5 A4 . G4 | F2 A2 | A4 . . C5 . .
Fa  F4 . . - A4 .   | C3 .  | F5 . E5 D5 . C5
Bb  Bb4 . F5 D5 . C5| D3 F3 | Bb4 .
Gm  Bb4 . . G4 . .  | D3 G2 | D5 . C5 Bb4 . A4
Am  A4 . E5 C5 . B4 | A2 C3 | E4 . . A4 . .
Dm  A4 . . F4 . A4  | D3 .  | F4 . A4 D5 . C5
G7  B4 . D5 G5 . F5 | B2 G2 | B4 . . G4 . .
C   E5 . . - C5 .   | C3 .  | G4 . . A4 G4 .
Ce  G4 . C5 E5 . G4 | E3 C3 | C5 . . . B4 .
Dm  A4 . . D5 . A4  | D3 A2 | F4 . . A4 . .
Bb  F4 . Bb4 D5 . F4| Bb2 . | D5 . . C5 Bb4 .
C7  G4 . . . E4 .   | G2 C3 | G4 . . . E4 .
"""),
    ("Indigo", 39, .87, "still", """
Dm  F4 . . A4 . D5  | D3 .  | A4 .
Bb  D5 . C5 Bb4 . . | Bb2 F2| F4 . . D5 . .
Gm  G4 . . - Bb4 .  | G2 .  | D5 . . C5 Bb4 .
A7  A4 . . E4 . C#4 | A2 C#3| G4 . . E4 . .
Dm  D4 . A4 F4 . E4 | D3 .  | F4 . . A4 . .
Df  D4 . . F4 . A4  | A2 F2 | D5 . . . C5 .
Eb  G4 . Bb4 Eb5 . .| G2 .  | Bb4 . . G4 . .
Bb  D5 . . Bb4 . F4 | Bb2 D3| F4 .
Gm  G4 . D5 Bb4 . A4| G2 .  | Bb4 . . D5 . .
Dm  F4 . . - A4 .   | A2 D3 | A4 . . F4 . .
A7  E4 . G4 E4 . C#4| E3 A2 | C#5 . . Bb4 A4 .
Dm  D4 . . . - .    | D3 .  | A4 . . F4 . .
"""),
    ("Loose sparks", 48, 1.01, "skip", """
Bb  F4 . D4 F4 Bb4 .| Bb2 . | D5 .
F   A4 . C5 - A4 F4 | A2 F2 | C5 . . A4 . .
Gm  G4 . D4 G4 Bb4 .| G2 .  | Bb4 . . D5 . .
Dm  A4 . D5 - A4 F4 | A2 D3 | F4 . . A4 . .
Eb  G4 Bb4 . Eb5 . G4| G2 . | Bb4 .
Bb  F4 Bb4 . D5 . F4| Bb2 D3| F4 . . Bb4 . .
C   G4 C5 . E5 . D5 | G2 C3 | C5 . . G4 . .
F   C5 . . A4 . .   | A2 F2 | A4 . . C5 D5 .
Bd  Bb4 . D5 F5 . D5| D3 .  | F4 . . Bb4 . .
D7  A4 . D5 F#5 . D5| F#2 A2| A4 . . C5 . .
Gm  G5 . D5 Bb4 A4 G4| G2 Bb2| Bb4 . . D5 . .
C7  E4 . . - G4 .   | C3 .  | C5 . Bb4 G4 . .
"""),
    ("First star", 43, .93, "rock", """
F   F4 . C5 A4 . G4 | F2 .  | A4 . . C5 . .
Ce  E4 . . G4 C5 .  | G2 C3 | E5 . . D5 C5 .
Dm  F4 . D5 A4 . F4 | D3 .  | A4 .
Am  E4 . . C5 . A4  | C3 A2 | C5 . . A4 G4 .
Bb  F4 . Bb4 D5 . F5| Bb2 D3| Bb4 .
Bbm Db5 . . Ab4 . F4| Db3 . | Ab4 . . F4 . .
Fc  A4 . C5 F5 . E5 | C3 .  | F4 . . A4 . .
Dm  D5 . . - A4 .   | D3 A2 | A4 . . D5 . .
Gm  Bb4 . G4 D4 . G4| G2 Bb2| D5 . . Bb4 . .
C7  E4 . G4 C5 . Bb4| C3 E3 | G4 .
F   A4 . F4 C4 . A3 | F3 C3 | A4 . . C5 . .
F   F4 . . C5 . .   | F2 .  | A4 . . F4 . .
"""),
]
