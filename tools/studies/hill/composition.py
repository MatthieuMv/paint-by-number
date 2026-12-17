"""Where the Hills Breathe. Original nocturne for The Large Blue Horses.

Each line lasts two 6/8 bars. The piano's right hand uses eighth-note
positions from zero. The other columns are cello, viola and horn. A dash
is a breath. Left-hand voicings are written from the bass upwards.
"""

VOICINGS = {
    "D": "D2 A2 F#3 A3", "D/F#": "F#2 A2 D3 A3", "D/A": "A2 D3 F#3 A3",
    "G": "G2 D3 B3 D4", "G/B": "B2 D3 G3 B3", "G/D": "D2 B2 D3 G3",
    "Bm": "B2 F#3 B3 D4", "Bm/A": "A2 D3 F#3 B3",
    "Em": "E2 B2 G3 B3", "Em/G": "G2 B2 E3 B3", "A": "A2 E3 A3 C#4",
    "Asus": "A2 E3 A3 D4", "A/C#": "C#3 E3 A3 C#4", "F#m": "F#2 C#3 A3 C#4",
    "C": "C3 E3 G3 C4", "C/G": "G2 C3 E3 G3", "Am": "A2 E3 A3 C4",
    "Bb": "Bb2 F3 Bb3 D4", "F": "F2 C3 A3 C4", "Dm": "D2 A2 F3 A3",
    "Gm": "G2 D3 Bb3 D4", "A7": "A2 E3 G3 C#4",
}

# Passage, phrase lengths in seconds, dynamics, piano figure, parts.
SECTIONS = [
    ("Closed eyes", [7, 7, 7, 7, 7], .86, "rock", """
D    0:A4 3:F#4 5:E4 6:D4 10:F#4      | D3 A2    | F#3 A3   | - D4 A3
G    0:G4 4:B4 6:A4 9:G4              | G2 D3    | B3       | B3 D4 -
D/F# 0:F#4 2:E4 3:D4 7:A3 9:D4        | F#2 A2   | A3 F#3   | A3
Em   0:B3 3:E4 6:G4 9:F#4 10:E4       | E3 B2    | G3 B3    | - G3 B3
Bm   0:F#4 5:A4 6:B4 10:D5            | B2       | D4 B3    | D4 F#3
G    0:B4 3:A4 6:G4 8:F#4 9:E4        | G2 B2    | D4 G3    | G3 B3 -
Em/G 1:B3 3:E4 7:G4 9:B4              | E3 D3    | G3 B3    | E4 B3
Asus 0:A4 4:E4 6:D4 10:A3             | A2 E3    | E4 D4    | A3 -
A    0:C#4 3:E4 6:A4 9:B4 10:C#5      | A2 C#3   | E3 A3    | - E4 C#4
D    0:D5 4:A4 6:F#4                  | D3       | F#3 A3   | D4 -
"""),
    ("The red ridge", [6.8, 6.7, 6.6, 6.8, 7.1], .95, "rise", """
G    1:B4 3:A4 5:G4 6:D5 10:B4        | G2 B2 D3 | G3 D4    | B3 D4
D    0:A4 3:F#4 4:E4 6:D4 9:A4        | D3 A2    | F#3      | A3 F#3 -
Em   0:G4 2:F#4 3:E4 6:B4 8:G4 10:E4  | E3 B2    | B3 G3    | G3 B3
A    0:C#4 4:E4 6:A4 10:C#5           | A2 E3    | A3 C#4   | E4 C#4
Bm   0:D5 3:C#5 4:B4 6:F#4 9:D4       | B2 D3    | F#3 B3   | D4 -
F#m  0:C#4 2:E4 3:F#4 6:A4 9:C#5      | F#2 A2   | A3 C#4   | - A3 C#4
G    0:B4 3:D5 6:G5 8:F#5 9:D5        | G2 D3    | B3 D4    | D4 G3
Em   0:E5 4:B4 6:G4 10:E4             | E3 G3    | G3 E4    | B3 E4 -
Asus 0:D4 3:E4 5:G4 6:A4 10:D5        | A2 D3    | A3 D4    | A3 D4
A    0:C#5 3:B4 6:A4                  | E3 A2    | C#4 A3   | E4 -
"""),
    ("Green folds", [7.1, 7.2, 7.25, 7.15, 7.3], .83, "echo", """
Bm   0:F#4 4:D4 6:B3 10:F#4           | B2 F#3   | D4 B3    | - B3 D4
Bm/A 0:D4 6:F#4 9:A4                  | A2 D3    | F#3 A3   | F#3 A3
G    1:B4 5:A4 6:G4 9:D4              | G2 B2    | D4       | B3 -
D/F# 0:A4 3:F#4 5:E4 6:D4             | F#2 A2   | A3 F#3   | - D4 A3
Em   0:E4 4:B3 6:G3 9:B3              | E3 D3    | G3 E4    | G3 B3
C    0:C4 3:E4 7:G4 10:C5             | C3 G2    | G3 C4    | E4 C4
G/B  0:B4 4:G4 6:D4 9:G4              | B2 D3    | D4 B3    | D4 -
Am   1:A4 4:E4 6:C4 10:A3             | A2 E3    | E4 C4    | - C4 E4
Em/G 0:B3 3:E4 6:B4 9:G4              | G2 B2    | E4 G3    | B3 G3
D    0:F#4 4:E4 6:D4 10:A3            | D3 A2    | A3       | F#3 -
"""),
    ("Over the pass", [7.5, 7.4, 7.3, 7.5, 7.8], .78, "still", """
Dm   0:F4 3:E4 6:D4 9:F4              | D3 A2    | A3 F3    | D4 A3
Bb   0:Bb4 5:A4 6:F4                  | Bb2 D3   | F3 D4    | Bb3 -
F    1:A4 6:C5 9:A4                   | F2 C3    | A3 C4    | - C4 A3
C    0:G4 3:E4 6:C4 10:E4             | C3 G2    | G3       | E4 C4
Gm   0:D4 3:G4 7:Bb4 9:D5             | G2 Bb2   | Bb3 G3   | D4 G3
Dm   0:A4 6:F4 10:D4                  | A2 D3    | F3 A3    | A3 -
Bb   0:F4 3:D4 6:Bb3 9:F4             | Bb2 F3   | D4 Bb3   | - D4 F3
Gm   0:G4 4:F4 6:D4 9:Bb3             | G2 D3    | Bb3 G3   | G3 Bb3
Asus 0:A3 3:D4 6:E4 10:G4             | A2 E3    | D4 A3    | D4 E4
A7   0:E4 6:C#4                       | E3 A2    | G3 E3    | C#4 -
"""),
    ("Yellow flowers", [6.95, 6.65, 6.5, 6.6, 7], .94, "skip", """
D    0:A4 2:F#4 3:E4 4:D4 6:F#4 9:A4  | D3 F#3   | F#3 D4   | A3 D4
G/D  0:B4 4:G4 6:D5 8:B4 9:G4         | D3 B2    | G3 B3    | G3 B3 -
D    0:F#4 2:E4 3:D4 5:F#4 6:A4 9:D5  | D3 A2    | A3 D4    | F#3 A3
A/C# 0:E5 3:C#5 6:B4 8:A4 9:E4        | C#3 E3   | E4 C#4   | E4 C#4
Bm   0:D4 2:F#4 3:B4 6:D5 10:B4       | B2 D3    | F#3 B3   | D4 -
G    0:G4 2:A4 3:B4 5:D5 6:G5 9:D5    | G2 D3    | D4 B3    | - B3 D4
C    0:E5 3:G5 6:E5 9:C5 10:B4        | C3 E3    | G3 C4    | E4 C4
G/B  0:D5 4:B4 6:G4 8:A4 9:B4         | B2 D3    | B3 D4    | D4 G3
Em   0:B4 2:G4 3:E4 6:G4 9:B4         | E3 G3    | G3 E4    | B3 E4
A    0:C#5 4:E5 6:A4                  | E3 A2    | C#4 A3   | C#4 -
"""),
    ("Three backs", [6.9, 6.75, 6.65, 6.8, 7.25], 1, "rise", """
D    0:F#4 3:A4 6:D5 9:F#5            | D3 A2    | A3 F#3   | D4 A3
F#m  0:E5 3:C#5 6:A4 9:F#4            | F#2 C#3  | C#4 A3   | C#4 E4
Bm   0:B4 2:C#5 3:D5 6:F#5 10:D5      | B2 F#3   | D4 B3    | D4 -
G    0:B4 4:D5 6:G5 9:D5              | G2 B2 D3 | G3 D4    | - B3 G3
Em   0:E5 3:B4 5:G4 6:E4 9:G4         | E3 B2    | B3 G3    | E4 B3
A    0:C#5 4:A4 6:E4 10:C#4           | C#3 A2   | A3 C#4   | C#4 A3
D/F# 0:D4 3:F#4 6:A4 9:D5             | F#2 A2   | F#3 D4   | A3 D4
G    0:G5 3:F#5 5:D5 6:B4 9:G4        | G2 D3    | B3 G3    | B3 -
Em/G 0:B4 3:G4 6:E4 10:D4             | G2 B2    | G3 B3    | - E4 B3
A7   0:C#4 4:E4 6:A4                  | E3 A2    | G3 E3    | C#4 -
"""),
    ("One breath", [7, 7.1, 7.25, 7.45, 8.2], .84, "rock", """
D    0:A4 3:F#4 5:E4 6:D4 10:F#4      | D3 A2    | F#3 A3   | - D4 A3
G    0:G4 4:B4 6:A4 9:G4              | G2 D3    | B3       | B3 D4 -
D/F# 0:F#4 3:D4 6:A3 10:D4            | F#2 A2   | A3 F#3   | A3
Em   0:E4 4:G4 6:B4 9:E5              | E3 B2    | G3 B3    | G3 E4
Bm   0:D5 3:A4 6:F#4 10:D4            | B2 F#3   | D4 B3    | D4 -
G    0:B3 3:D4 6:G4 9:B4              | G2 D3    | G3 D4    | - G3 B3
Em   0:G4 3:F#4 6:E4                  | E3 G3    | B3 G3    | E4 B3
Asus 0:D4 4:E4 7:A4                   | A2 D3    | A3 E4    | D4 A3
A    0:C#5 3:B4 6:A4 10:E4            | A2 C#3   | E4 C#4   | E4 C#4
D    0:F#4 3:E4 6:D4                  | D3       | A3       | D4 -
"""),
]
