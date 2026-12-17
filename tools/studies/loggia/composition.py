"""The Other Horizon, variations on the twelve notes of Leonardo's riddle.

Each bar gives two harmonies, the upper key of the viola organista and
the recorder. A slash divides a beat, a dot holds it and a dash takes air.
The first note of each voicing is the lower key. The lute uses the other
strings in different orders, sometimes anticipating the second beat.
"""

VOICINGS = {
    "Dm": "D3 A3 D4 F4", "Dm/A": "A2 F3 A3 D4", "Dm/F": "F3 A3 D4 F4",
    "Em": "E3 G3 B3 E4",
    "F": "F2 C3 A3 F4", "F/A": "A2 F3 C4 F4",
    "G": "G2 D3 B3 G4", "G/B": "B2 D3 G3 D4",
    "Gm": "G2 D3 Bb3 G4", "Gm/Bb": "Bb2 D3 G3 D4",
    "Am": "A2 E3 C4 E4", "Am/C": "C3 E3 A3 E4", "A": "A2 E3 A3 C#4",
    "Bb": "Bb2 F3 Bb3 D4", "C": "C3 G3 C4 E4", "C/E": "E3 G3 C4 G4",
    "D": "D3 A3 D4 F#4",
}

# Passage, nominal seconds per bar, intensity, lute figure and parts.
SECTIONS = [
    ("The riddle", 3.04, .92, "answer", """
Dm    Em    | D4 G4     | A4 E4
F     C     | A4 E4     | D4 G4
Dm    Dm/F  | F4 D4     | F4 A4
C     Dm/A  | E4 A4     | G4 D4
Em    C     | G4 E4     | E4 G4
Dm    C     | F4 G4     | F4 E4
F/A   G     | A4/G4 B4  | - D5
C     Em    | C5 B4/G4  | E5 E4
Dm    F/A   | F4 A4     | A4 C5
G     C/E   | B4 G4/E4  | D5 C5
Dm    Am    | F4 E4     | A4 G4/E4
Dm    Dm    | D4 .      | F4 -
"""),
    ("High road", 2.81, .97, "climb", """
Dm/A  C     | A4 E4     | D5 G4
Dm    Em    | D4 G4     | A4 E4
F     Dm    | F4 A4     | F4 D4
C     Dm/F  | G4 D4     | E4 A4
Am    C     | E4 G4     | C5 E5
Dm    Am    | F4 E4     | D5 C5
F/A   C     | A3/C4 E4  | - G4
Dm    Em    | F4/G4 B4  | A4 G4
F     C     | A4 G4/E4  | C5 E5
G/B   Am    | D4 E4     | D5 C5/A4
G     G/B   | G4 A4/B4  | B4 D5
C     C     | C5 .      | E5 -
"""),
    ("The stream", 2.57, .96, "water", """
Am/C  G     | E4/A4 G4  | C5 B4
F     C/E   | F4/A4 G4  | A4 C5
Dm    Am    | F4 E4/C4  | D5 C5
G/B   C     | D4 E4     | B4 G4
Dm    C     | D4/F4 G4  | A4 E4
F     C/E   | A4/G4 E4  | C5 G4
Dm    Dm/F  | F4/E4 D4  | D5 A4
C     Am    | E4/C4 A3  | G4 E4
G     Am    | B3/D4 E4  | - C5
F/A   G     | F4/A4 B4  | A4 G4
C     G/B   | C5/G4 D4  | E4 G4
Am    Am    | E4 .      | C5 -
"""),
    ("Low valley", 3.25, .92, "veil", """
Dm    Dm/A  | D4 .      | A4 E4
Bb    F     | F4 A4     | D4 C4
Gm    Gm/Bb | G4 D4     | Bb4 G4
Dm/A  Dm    | A3 D4     | F4 A4
Bb    F     | D4 F4     | - C5
Gm    Dm    | Bb4 A4    | D5 F4
C     C     | G4 .      | E4 G4
F/A   Bb    | F4 D4     | A4 Bb4
Gm    C     | D4/E4 G4  | Bb4 C5
F     Dm/F  | A4 F4     | C5 D5
Gm    A     | G4 E4     | D5 C#5
Dm    Dm    | D4 .      | D5 -
"""),
    ("Rosemary", 2.65, 1, "flower", """
F     C/E   | A4 G4/E4  | C5 G4
Dm    C     | F4 E4/C4  | A4 G4
G/B   Am    | D4 E4/G4  | G4 C5
F     G     | A4 B4     | A4 D5
C     G/B   | C5 B4/G4  | G4 D5
Am    Em    | A4 G4/E4  | C5 B4
F     C/E   | F4 A4/G4  | - E4
Dm    Am    | F4 E4     | F4 A4
F/A   G     | C4/D4 G4  | A4 B4
Am    C/E   | A4/C5 G4  | C5 E5
Dm    Em    | F4 D4/E4  | D5 B4
F/A   F     | F4 .      | A4 -
"""),
    ("Two banks", 2.89, 1.03, "cross", """
Dm    C     | D4 G4     | F4 E4
F/A   Em    | A4 E4/G4  | C5 B4
Dm    Bb    | F4 D4     | A4 D5
C     F     | E4 A4     | G4 F4
G     Am    | G4 E4     | B4 C5
Dm    C     | F4 G4     | D5 E5
F/A   G     | A4 B4     | C5 B4/G4
C     Dm    | C5 D5     | G4 F4
Em    F     | B4/G4 A4  | E4 C5
G     C/E   | B4 G4     | D5 E5
Dm    A     | F4 E4     | D5 C#5
Dm    Dm    | D4 .      | A4 -
"""),
    ("The bridge", 3.16, .91, "answer", """
Dm    Em    | D4 G4     | A4 E4
F     C     | A4 E4     | D4 G4
Dm/A  Dm    | F4 D4     | F4 A4
C     Dm    | E4 A4     | G4 D4
Em    C     | G4 E4     | E4 G4
Dm    C     | F4 G4     | F4 E4
F     C/E   | A4 G4     | - C5
Dm    Dm/F  | F4 D4     | A4 F4
C     G/B   | E4 G4     | C5 B4
Dm/A  Dm    | A4 F4     | A4 D5
Gm    A     | D4 E4     | Bb4 C#5
D     D     | F#4 D4    | A4 D5
"""),
]
