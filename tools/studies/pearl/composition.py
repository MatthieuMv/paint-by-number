"""A Thread of Light. Lute bass, lute treble, bowed bass and a stopped organ pipe.

Bars have three beats. One note fills the bar, two divide it 2+1, three
divide it evenly. Four make a turn on the middle beat. A dash is a rest.
The first eight treble bars quote the game's Daphne in A minor.
"""

SECTIONS = [
    ("Daphne", 59, .87, """
A2   C4 D4       | A2          | - E4 A3
C3   E4 A4       | E3          | C4
E3   G#4:3 A4:1 B4:2   | B2 E3       | B3 E4
A2   A4 E4       | C3          | C4 -
C3   G4 E4 C4    | E3 G3       | - C5 G4
G2   D4 B3 G3    | G3 D3       | B4 G4
D3   A3 C4 B3    | F3 E3       | F4 E4
A2   A3          | A2 -        | C4 B3 A3
F2   - C4 E4     | C3          | A3
D3   F4 E4 D4    | D3 F3       | A3 D4
E3   B3 C4 B3    | E3          | G#3 E4
A2   C4 A3       | C3 A2       | A3 -
"""),
    ("Window glass", 65, .95, """
A2   E4 A4 G4 E4 | C3          | - C4
F2   F4 D4       | A2 D3       | D4 A3
G2   B3 D4 E4 G4 | B2          | G3 D4
C3   E4 G4       | C3 G2       | C4 -
A2   C5:1 B4:1 A4:2 G4:2 | A2 C3       | E4
D3   F4 E4 D4    | F3 E3 D3    | A4 F4
G2   D4 G4       | B2          | B4 A4 G4
C3   E4 D4 C4    | C3          | G4 -
F2   A3 C4 D4 F4 | A2          | C4 A4
G2   G4 F4 E4 D4 | B2 D3       | B4 G4
E3   B3 E4 G#4   | E3 B2       | E4 D4
A2   A4          | A2 -        | C4 E4
"""),
    ("On the linen", 69, .90, """
C3   G4 E4 C4 E4 | E3          | G3
G2   D4 B3 G3 B3 | D3 B2       | - G4 D4
A2   C4:1 E4:1 A4:2 G4:2 | C3 E3       | E4 C4
F2   F4 E4       | A2          | A3 C4
D3   D4 F4 E4 D4 | F3          | A3 F4
A2   C4 A3 C4 E4 | E3 C3       | E4 -
D3   F4 A4 G4 F4 | D3 A2       | - D4
G2   D4          | B2 D3       | B3 A3 G3
C3   E4 G4 C5 B4 | E3          | G3 E4
A2   A4 G4 E4    | C3          | C4 -
D3   F4 E4 D4 A3 | D3 F3       | A3 D4
E3   B3 G#3      | E3 -        | E4 B3
"""),
    ("The still room", 54, .77, """
A2   A3 E4       | - C3 E3     | C4
G2   B3          | D3          | - D4 G4
F2   C4 A3       | C3 A2       | A4 F4
E3   G#3 B3      | B2          | E4 -
D3   A3          | D3 E3 F3    | F4 E4 D4
C3   G3 B3 C4    | E3          | E4 G4
G2   D4 B3       | B2 D3       | G4 -
E3   E4 B3       | E3 B2       | G#4 B4
A2   C4 E4       | A2 C3       | A4 E4
F2   A3          | C3          | - C4 A3
D3   F3 A3 D4    | D3 A2       | F4 E4 D4
E3   B3          | E3 -        | E4 -
"""),
    ("Blue velvet", 63, .99, """
A2   C4 D4 E4 A4 | A2 B2 C3    | E4 C4
C3   G4 E4       | E3          | - G3
D3   F4 G4 A4 F4 | F3 A3       | A3 D4
E3   E4 G#4      | G#3 E3      | B3 -
F2   A4 C5 B4 A4 | A2 C3       | C4 F4
C3   G4 C5       | E3          | G4 E4
G2   B4 A4 G4 D4 | D3 B2       | D4 B3
A2   E4          | C3 A2       | C4 E4 A4
F2   C5 A4 F4    | F2 A2       | A4 C4
D3   A4 F4 E4 D4 | D3 F3       | F4 A3
E3   B3 E4 G#4   | E3 B2       | B3 E4
A2   A4 E4       | A2          | C4 -
"""),
    ("The strand", 71, .97, """
F2   A3:1 C4:1 F4:2 E4:2 | C3 A2       | - A4
G2   B3:1 D4:1 G4:2 F4:2 | B2          | G4 D4
A2   C4:1 E4:1 A4:2 G4:2 | C3 E3       | E4 C4
C3   E4 D4 C4    | G3 E3       | G3 -
D3   A3 F4 E4 D4 | F3          | A3 F4
E3   B3 G4 F4 E4 | G3 E3       | B3 G3
F2   C4 A4 G4 F4 | A2 C3       | A3 C4
G2   D4 B3       | B2          | - D4 G4
C3   G4 E4 C4    | C3 E3       | E4 G4
F2   A4 G4 F4 C4 | F3 C3       | F4 A4
D3   D4 F4 E4 D4 | D3 A2       | A4 F4
E3   E4 B3       | E3 -        | G#4 -
"""),
    ("A touch of white", 57, .83, """
A2   C4 D4       | A2 E3       | E4 A4
C3   E4 A4       | E3 C3       | C5 B4 A4
E3   G#4:3 A4:1 B4:2   | B2 E3       | B3 E4
A2   A4 E4       | C3 A2       | C4 -
C3   G4 E4 C4    | E3          | G3 C4
G2   D4 B3 G3    | D3 B2       | G4 D4
D3   A3 C4 B3    | F3 E3       | F4 E4
A2   A3 E4       | A2          | C4 -
F2   C4 F4 A4    | C3 A2       | - A3
D3   F4 E4 D4    | D3 F3       | A3 D4
E3   B3 G#3 B3   | E3 B2       | E4 B3
A2   C#4 E4 A4   | A2          | A3 -
"""),
]
