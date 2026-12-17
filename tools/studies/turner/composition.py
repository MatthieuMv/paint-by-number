"""A Light Astern, for The Fighting Temeraire.

One bar of common time per row. Harp voicing and right hand in eighths,
cello and distant calls in quarters. A dot holds a note, a dash rests.
The two callers share a line, h for horn and f for flute.
"""

VOICINGS = {
    "A": "A2 E3 A3 C#4", "A/C#": "C#3 E3 A3 E4", "A/E": "E2 E3 A3 C#4",
    "D": "D3 A3 D4 F#4", "D/A": "A2 D3 F#3 D4", "D/F#": "F#2 D3 A3 D4",
    "F#m": "F#2 C#3 F#3 A3", "Bm": "B2 F#3 B3 D4", "Bm/A": "A2 F#3 B3 D4",
    "E": "E2 B2 E3 G#3", "E/G#": "G#2 E3 B3 E4", "Esus": "E2 B2 E3 A3",
    "C#m": "C#3 G#3 C#4 E4", "G": "G2 D3 G3 B3", "Em": "E2 B2 E3 G3",
    "Dm/A": "A2 D3 F3 D4", "F": "F2 C3 F3 A3",
}

# Cue, seconds per bar, phrase dynamic, left-hand motion and score.
SECTIONS = [
    ("Two strokes", [4, 4, 4.12, 4.35, 4, 4.1, 4.28, 4.68], .91, "drift", """
A    A4 A4 . . E5 . C#5 . | E3 . C#3 . | - hA3 . .
D/A  B4 . A4 . F#4 . A4 . | D3 . F#3 . | hD4 . . -
A/C# E4 E4 . . A4 . B4 C#5 | E3 . A3 . | hC#4 . - fE5
Esus B4 . . . A4 . E4 . | B3 . E3 . | fF#5 fE5 . -
F#m  A4 A4 . . E5 . F#5 . | F#3 . C#3 . | hC#4 . hA3 .
D    E5 . D5 C#5 A4 . F#4 . | D3 . F#3 A3 | - fA4 . fD5
Bm   E4 . F#4 . B4 . A4 . | B3 . D3 . | fC#5 fB4 . -
E    G#4 . . . E4 . . - | E3 . B2 . | hB3 . hE3 .
"""),
    ("Far bank", [4.24, 4.11, 4.03, 4.38, 4.11, 4.08, 4.25, 4.67], .98, "pull", """
A    C#5 . B4 A4 E5 . . C#5 | A2 . E3 . | - hA3 hC#4 .
E/G# B4 . . G#4 E4 . F#4 G#4 | B2 . E3 . | hB3 . . -
F#m  A4 . C#5 . F#5 . E5 . | C#3 . F#3 . | fE5 . fA4 .
C#m  G#5 . . E5 C#5 . B4 . | G#3 . E3 . | fB4 fC#5 . -
D    A4 . F#4 A4 D5 . E5 . | F#3 . D3 . | hA3 . hD4 .
A/C# C#5 . . A4 B4 . C#5 . | E3 . A3 . | hE4 . hC#4 -
Bm   D5 . C#5 B4 A4 . F#4 . | B3 . F#3 D3 | - fF#5 fE5 fD5
Esus E4 . B4 . A4 . . . | E3 . B2 . | fB4 . hA3 .
"""),
    ("Under tow", [3.92, 3.88, 3.81, 4.14, 3.94, 3.93, 4, 4.39], 1, "tow", """
F#m  C#5 C#5 . A4 F#4 . C#4 . | F#3 . E3 . | hA3 . hC#4 .
D    D4 . F#4 A4 E5 . D5 . | D3 . A2 . | hF#3 . - fA4
Bm   B4 B4 . F#4 D4 . F#4 . | B2 . F#3 . | fD5 . fB4 .
A/C# E4 . A4 B4 C#5 . E5 . | E3 . A3 . | fA4 . - hE4
D    F#5 F#5 . E5 D5 . A4 . | D3 . F#3 . | hD4 . hA3 .
E    B4 . G#4 B4 E5 . F#5 . | E3 . G#3 . | hB3 . hE4 -
C#m  E5 . C#5 . G#4 . B4 . | C#3 . E3 G#3 | fB4 . fC#5 .
F#m  A4 . . . C#4 . F#4 . | F#3 . C#3 . | fE5 . fC#5 -
"""),
    ("Sun path", [4.46, 4.4, 4.26, 4.57, 4.42, 4.35, 4.51, 4.96], 1.06, "glint", """
D    A4 A4 . . F#5 . E5 D5 | D3 . F#3 A3 | hF#3 hA3 hD4 .
A/C# E5 . . C#5 B4 . A4 . | E3 . C#3 . | hE4 . - fC#5
Bm   F#4 . B4 C#5 D5 . F#5 . | B2 . D3 . | fD5 . fA4 fB4
A    E5 . . . C#5 . B4 . | E3 . A3 . | fC#5 . . -
G    A4 A4 . . G5 . F#5 . | G3 . D3 . | hD4 . hB3 .
D/F# E5 . D5 A4 F#4 . A4 . | F#3 . A3 . | hA3 . fD5 fE5
Em   B4 . G4 . E4 . B4 . | E3 . G3 . | fG5 . fE5 fD5
D/A  A4 . . . D5 . . . | F#3 . D3 . | fF#5 . hD4 .
"""),
    ("Old timber", [4.72, 4.55, 4.38, 4.75, 4.56, 4.22, 4.38, 4.9], .88, "still", """
Dm/A F5 . . E5 D5 . A4 . | F3 . D3 . | hA3 . . -
F    C5 . A4 . G4 . F4 . | C3 . A2 . | - fA4 . fC5
G    D4 . G4 . B4 . A4 . | B2 . D3 . | fB4 . fG4 .
Em   G4 . . . E4 . . . | E3 . B2 . | hB3 . hG3 .
Dm/A A4 A4 . . F4 . E4 . | F3 . E3 D3 | hD4 . hA3 -
D/A  D4 . F#4 . A4 . D5 . | D3 . F#3 . | fF#4 fA4 fD5 .
Bm/A C#5 . B4 A4 F#4 . D4 . | B2 . D3 . | fE5 . fD5 -
Esus E4 . . . B4 . A4 . | E3 . A3 . | hB3 . hE4 .
"""),
    ("Cast off", [4.15, 3.98, 3.95, 4.2, 3.94, 3.91, 4.21, 4.65], 1.04, "tow", """
A    C#5 . E5 . A5 . G#5 E5 | A2 E3 A3 . | hA3 . hC#4 .
E/G# F#5 . E5 B4 G#4 . B4 . | B2 . E3 . | hB3 - fB4 fE5
F#m  C#5 . A4 C#5 F#5 . E5 . | C#3 . F#3 . | fA4 . fC#5 .
D    D5 . . F#5 E5 . A4 . | A3 . F#3 D3 | fF#5 . fD5 -
Bm   B4 B4 . D5 F#5 . A5 . | B2 . F#3 . | hD4 . hB3 .
A/C# E5 E5 . C#5 A4 . E4 . | E3 . A3 . | hA3 hC#4 hE4 .
D    F#4 . A4 D5 E5 . D5 . | D3 F#3 A3 . | - fA4 fD5 fF#5
E    B4 . G#4 . E4 . . - | G#3 . E3 . | fE5 . fB4 -
"""),
    ("Last wake", [4.25, 4.2, 4.37, 4.65, 4.42, 4.65, 4.83, 5.32], .91, "drift", """
A    A4 A4 . . E5 . C#5 . | A2 . E3 . | hC#4 . hA3 .
D/A  B4 . A4 . F#4 . D4 . | F#3 . D3 . | hD4 . - fF#4
F#m  C#4 . F#4 A4 C#5 . B4 . | C#3 . F#3 . | fA4 fC#5 fE5 .
A/E  A4 . . . E4 . C#4 . | E3 . C#3 . | fC#5 . fA4 -
D    D4 . F#4 . A4 A4 . . | D3 . F#3 . | hF#3 . hD4 .
Dm/A F4 . . E4 D4 . A4 . | F3 . D3 . | hA3 . fF5 fD5
A/E  B4 . C#5 . E5 . C#5 . | E3 . A3 . | fE5 . fA4 -
A    A4 A4 . . . . . . | C#3 . A2 . | hE4 . hA3 .
"""),
]
