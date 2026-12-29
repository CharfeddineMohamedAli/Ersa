export const EXAMPLES = {
  Gravity: `# Why do things fall?
text q "Why do things fall?" at top
circle earth, color blue, size 1
circle apple, color red, size 0.3
text e "Earth" inside earth
text a "apple" above apple, size 0.6
arrow pull from apple to earth, color yellow
text p "gravity" above pull, size 0.6

show q
say "Let go of an apple and it falls. But why?"
draw earth and e
draw apple and a
say "Earth pulls on the apple. That pull is called gravity."
draw pull and p
wait 1
fade pull and p
move apple right of earth
say "The apple pulls on Earth too, but Earth is so heavy it barely moves."
wait 2

# How the pull changes with distance
graph g "1/x^2" from 0.5 to 4, color yellow, size 0.8
text d "distance" below g, size 0.6
text s "pull" left of g, size 0.6
say "Move farther away, and the pull quickly gets weaker."
fade earth and e and apple and a
draw g and d and s
turn q into "Farther away, the pull gets weaker"
say "At twice the distance, only a quarter of the pull is left."
turn q into "Twice as far = a quarter of the pull"
wait 1
equation f "F = G frac(m_1 m_2, r^2)", size 1.3
say "Newton wrote it all in one short equation."
fade g and d and s
show f
wait 2`,
  'Circle area': `# Why is the area of a circle πr²?
text q "What is the area of a circle?" at top
circle c, color blue
radius r of c, color yellow
text rl "r" above r, color yellow

show q
draw c
draw r and rl
wait 1
fade r and rl

# Cut it up and lay it flat
cut c into 24 slices
rearrange c

text h "r" left of c, color yellow
text w "half the edge = πr" below c
show h and w
wait 1

text f "area ≈ πr × r" at bottom
show f
turn c into rectangle
turn f into "area = πr²"
wait 2`,
  Equation: `# Solve a quadratic by completing the square
text q "Solve for x" at top
equation e "x^2 + 6x + 5 = 0", size 1.3

show q
show e
wait 1
turn q into "Complete the square"
turn e into "(x + 3)^2 = 4"
wait 1
turn q into "Take the square root of both sides"
turn e into "x + 3 = ±sqrt(4) = ±2"
wait 1
turn q into "Two answers"
turn e into "x = -1 or x = -5"
wait 1
turn q into "The same steps work every time"
turn e into "x = frac(-b ± sqrt(b^2 - 4ac), 2a)"
wait 3`,
  Dots: `# Why 3 × 4 is the same as 4 × 3
text q "Is 3 × 4 the same as 4 × 3?" at top
dots d 3 by 4, color blue, size 1.5
equation e "3 * 4 = 12" at bottom

show q
say "Here are three rows of four dots."
draw d
show e
say "Turn them on their side, and you get four rows of three."
turn d into 4 by 3
turn e into "4 * 3 = 12"
say "No dots were added or taken away, so the answer is the same."
flash d and e
color d green
wait 1

say "On a number line, that is three jumps of four."
fade d
numberline n from 0 to 12 mark 0, color yellow
show n
turn n into 4
turn n into 8
turn n into 12
turn q into "Both ways make 12"
wait 2`,
  '3D cube': `# Double the side of a cube, and it holds 8 times as much
text q "Double the side of a cube" at top
square s, color blue, size 0.4

show q
say "Start with a square, and give it depth."
draw s
turn s into cube
spin s
say "Now make a second cube, with sides twice as long."
cube big, color orange, size 0.8
draw big
text a "1" below s, size 0.8
text b "?" below big, size 0.8
show a and b
say "How many small cubes fit inside the big one?"
spin big
equation e "2 * 2 * 2 = 8" at bottom
say "Two across, two up and two deep. That makes eight."
show e
turn b into "8"
flash b and e
wait 1`,
  Camera: `# Look at a cylinder from three sides
text q "One shape, three answers" at top
cylinder c, color green
model r "rocket"

show q
say "What shape is this? It depends on where you stand."
draw c
view c from top
say "From above, it's a circle."
wait 1
view c from side
say "From the side, it's a rectangle."
wait 1
view c from corner
say "The camera can move around anything 3D."
draw r
orbit
say "And it can go in close to see the details."
zoom in on r
pan to c
zoom out
wait 1`,
  Icons: `# How a solar panel lights your evening
text q "Sunshine after dark" at top
icon s "sun", color yellow
icon p "battery", color green
icon l "bulb", color orange
arrow x from s to p
arrow y from p to l
text a "day" below s, size 0.7
text b "stored" below p, size 0.7
text c "night" below l, size 0.7

show q
say "By day, a solar panel turns sunlight into electricity."
draw s and a
spin s
say "A battery stores what you don't use."
draw p and x and b
say "After sunset, the battery lights your home."
turn s into "moon"
turn a into "sunset"
draw l and y and c
flash l
wait 1`,
  'Bar chart': `# These numbers are made up, to show how bars work
text q "Cups of tea sold (made-up numbers)" at top
bars b "Mon 12, Tue 18, Wed 9, Thu 21, Fri 30", color orange, size 1.2

show q
draw b
wait 1
turn b into "Mon 15, Tue 18, Wed 24, Thu 26, Fri 41"
turn q into "A week later (made-up numbers)"
flash b
wait 2`,
  Graphs: `# What does squaring do to a line?
text q "Start with y = x" at top
graph g "x" from -3 to 3, color blue, size 1.3

show q
draw g
wait 1
turn q into "Square it: y = x²"
turn g into "x^2"
wait 1
turn q into "Cube it: y = x³"
turn g into "x^3"
wait 2`,
  'Water cycle': `# A simple process
text q "How rain is made" at top
circle sea, color blue
circle sky, color gray
circle land, color green
text a "sea" inside sea
text b "cloud" inside sky
text d "land" inside land
arrow up from sea to sky
arrow down from sky to land
text e "warms" above up, size 0.6
text f "rains" above down, size 0.6

show q
draw sea and a
draw sky and b
draw up and e
draw land and d
draw down and f
wait 2`,
  'With mistakes': `# The checker should catch every mistake here
circle c, color blue
text q "Hello" at center
text big "too large" at left, size 3

drew c
draw c
show q
show big
show label
wait 1`,
};
