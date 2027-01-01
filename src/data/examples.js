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
  Calculus: `# What a derivative and an integral look like
text q "How steep is a curve?" at top
graph g "x^2 / 2" from -3 to 3, numbers, color blue, size 0.95
tangent t on g at -2
point p on g at -2

show q
say "Pick a point on a curve. The line that just touches it shows how steep it is."
draw g
draw t
with draw p
say "Slide along, and the steepness changes. At the bottom, it is flat."
turn p into 0 for 3
with turn t into 0
turn p into 2 for 3
with turn t into 2
wait 1

say "Now for the area under the curve. Start with a few bars."
fade p and t
turn q into "How much area is under it?"
area a under g from 0 to 3 in 6 bars
draw a
say "Thinner bars fit better. With endless bars, you get the exact area."
cut a into 12 bars
cut a into 40 bars
turn q into "The exact area is 4.5"
equation e "\\int_0^3 \\frac{x^2}{2} \\, dx = 4.5" at bottom, size 0.7
show e
wait 2`,
  Matrix: `# A matrix moves the whole plane
text q "What does a matrix do?" at top
plane p from -4 to 4
vector i 1 0 on p, color green
vector j 0 1 on p, color red

show q
say "Here is a grid with two arrows, each one step long."
draw p
draw i and j
say "A matrix says where those two arrows go. The whole grid follows."
equation m "\\begin{pmatrix} 1 & 1 \\\\ 0 & 1 \\end{pmatrix}" right of p
show m
apply "1 1; 0 1" to p
wait 1
say "Now put it back, and try another matrix."
apply "1 -1; 0 1" to p
say "This one turns everything by a quarter turn."
turn m into "\\begin{pmatrix} 0 & -1 \\\\ 1 & 0 \\end{pmatrix}"
apply "0 -1; 1 0" to p
wait 2`,
  '3D graph': `# A saddle: up one way, down the other
text q "What is a saddle point?" at top
space w from -2 to 2, z -4 to 4
surface f "x^2 - y^2" on w, color blue

show q
say "This surface goes up along one direction, and down along the other."
draw w
draw f
orbit w
path a "t, 0, t^2" on w from -2 to 2, color red
path b "0, t, -t^2" on w from -2 to 2, color green
say "Walk along the red line, and the middle is the lowest point."
draw a
say "Walk along the green line, and the same middle is the highest point."
draw b
point m on w at 0 0 0
draw m
turn q into "The middle is a saddle point"
orbit w
say "Change the formula, and the surface changes with it."
fade a and b and m
turn f into "3cos(x) * cos(y)" for 3
wait 1`,
  'Parts of an equation': `# Braces and boxes that point at one part
equation e "(a + b)^2 = a^2 + 2ab + b^2" size 1.2
show e
brace b under e "2ab"
text t "the part people forget" below b, size 0.7
draw b
show t
wait 1
fade b and t
box x around e "a^2"
draw x
turn x into "b^2"
turn x into "2ab"
wait 1`,
  'Vector field': `# Which way does it push?
text q "The wind at every place" at top
plane p from -4 to 4, size 1.2
field f "-y, x" on p
show q
draw p
draw f
turn f into "x, -y"
turn f into "-y, x"
fade f
turn q into "Where would a leaf drift?"
flow w "-y, x" on p, yellow
draw w
wait 3`,
  'Right triangle': `text q "Pythagoras, with numbers" at top
plane p from -5 to 5, size 1.2
polygon t "-2 -1, 1 -1, 1 3" on p, blue
angle a at 1 -1 from -2 -1 to 1 3 on p
line x from -2 -1 to 1 -1 on p, length
line y from 1 -1 to 1 3 on p, length
line z from -2 -1 to 1 3 on p, length, yellow
show q
draw p
draw t
draw a
draw x and y
draw z
equation e "3^2 + 4^2 = 5^2"
fade p
show e
wait 1`,
  Code: `code c python
  def total(prices):
      result = 0
      for price in prices:
          result = result + price
      return result
end
draw c
say "This function adds up a list of prices."
highlight c 3 to 4
say "Python already has a word for that."
turn c into code
  def total(prices):
      return sum(prices)
end
highlight c all
wait 1`,
  Data: `# Invented numbers. Put your own here, or add a CSV file
data d
  month, visitors, sales
  Jan, 120, 30
  Feb, 180, 45
  Mar, 150, 40
  Apr, 240, 72
  May, 310, 96
  Jun, 280, 88
end
text q "A small shop (example data)" at top
graph g from d month visitors, size 1.2
show q
draw g
wait 1
turn q into "Best month: {d.visitors.max} visitors"
wait 1
fade g

turn q into "The three best months for sales"
bars b from d month sales top 3
draw b
wait 1`,
  'Prime numbers': `# "if" chooses what happens to each number
text q "Which numbers are prime?" at top
show q
repeat 30 as i
  let c = i - 10 * floor((i - 1) / 10)
  let r = floor((i - 1) / 10)
  text n{i} "{i}" at {5 + c * 8}% {35 + r * 18}%, size 0.7
  with show n{i} after {i * 0.04}
end
wait 1
repeat 30 as i
  if i is prime
    with color n{i} yellow after {i * 0.06}
  else
    with dim n{i} to 25% after {i * 0.06}
  end
end
turn q into "The yellow ones are prime"
wait 2`,
  'My own objects': `# Make an object once, then use it as often as you like
define house wall roof
  square body at 50% 65%, size 60%, {wall} filled
  polygon top "10% 38%, 50% 5%, 90% 38%", {roof} filled
  square door at 50% 80%, size 16% by 30%, orange filled
end
define flower petals
  repeat {petals} as i
    circle at {50 + 25 * cos(i * 2 * pi / petals)}% {50 + 25 * sin(i * 2 * pi / petals)}%, size 30%, pink filled
  end
  circle middle at 50% 50%, size 25%, yellow filled
end
house a blue red
house b green purple, size 0.7
flower f 7, size 0.6
draw a and b
draw f
color a.top yellow
with rotate f 180 for 2
turn a into house pink blue
fade a and b and f

define robot tone
  cube body at 0 0 0, size 1 0.7 1.2, {tone}
  sphere head at 0 0 1, size 0.8, gray
  cylinder left at -0.7 0 0, size 0.25 0.25 1, orange
  cylinder right at 0.7 0 0, size 0.25 0.25 1, orange
end
robot r blue shiny
draw r
light r from left
light r from right
spin r`,
  'Night look': `look night
text q "Why the Moon doesn't fall" at top
circle e at 45% 48%, color blue, size 0.7, filled
circle m at 70% 48%, color white, size 0.25, filled
line r from e to m
show q
draw e
draw m
draw r
say "Gravity pulls the Moon towards the Earth."
flash r
say "But the Moon also moves sideways, so it keeps missing."
fade r
move m to above e
move m to left of e
wait 1`,
  'Paper look': `look paper
text q "What is half of a half?" at top
plane p from -2 to 2, size 1.1
polygon w "-2 -2, 2 -2, 2 2, -2 2" on p, blue
polygon h "0 -2, 2 -2, 2 2, 0 2" on p, orange, filled
show q
draw p
draw w
draw h
turn q into "This is one half"
turn q into "Half of that is one quarter"
turn h into "0 0, 2 0, 2 2, 0 2"
wait 1
fade p and q
equation e "frac(1,2) * frac(1,2) = frac(1,4)" size 1.4
show e
box b around e "frac(1,4)"
draw b
wait 1`,
  Pendulums: `look paper
text q "Does a longer pendulum swing slower?" at top
pendulum a, length 0.4, angle 30, red
pendulum b, length 1.6, angle 30, blue
show q
draw a and b
run a and b for 7
turn q into "Yes. 4 times longer takes 2 times as long"
run a and b for 6`,
  'Bouncing balls': `text q "A gas is a crowd of tiny balls" at top
balls b 14, size 1.2
show q
draw b
run b for 6
fade b
turn q into "With gravity, and a little lost at each bounce"
balls f 14 falling, orange, size 1.2
draw f
run f for 6`,
  Planets: `look night
text q "Far planets take longer" at top
planets k 5, size 1.3
show q
draw k
run k for 12`,
  'Equal areas': `# Kepler's second law. Change 0.6 to make the path rounder or longer
look night
text q "A planet moves on an ellipse" at top
planets k 1 ellipse 0.6 areas, size 1.3
show q
draw k

say "Near the sun, the planet is fast. Far away, it is slow."
run k for 8
turn q into "Equal areas in equal times"
say "Each shade took the same time, and has the same area."
run k for 8`,
  'Two gases mix': `# Change the numbers, colors, sizes and sides
look night
text q "Red on the left, blue on the right" at top
balls b "15 red left, 30 small blue right", size 1.3
show q
draw b

say "Nobody tells the balls where to go."
run b for 10
turn q into "They mix all by themselves"
run b for 8`,
  'Chain of springs': `look night
text q "Three weights on three springs" at top
spring s 3 sideways, size 1.3
show q
draw s
run s for 10`,
  Chaos: `look night
text q "Almost the same start" at top
pendulum a double, angle 120, blue
pendulum b double, angle 121, pink
show q
draw a and b
run a and b for 10
turn q into "Soon they do completely different things"
run a and b for 6`,
  'Solids in 3D': `# Shapes and models that share one 3D space
text q "How high does it go?" at top
space w from -3 to 3, z 0 to 6, size 1.2, numbers
cube k on w at -2 -2, size 1, orange
model r "rocket" on w at 0 0, size 1.4
path h "2.4 * t, 1.8 * t, 5 - 5 * (t - 1)^2" on w from 0 to 1, yellow

show q
draw w
draw k and r
draw h
move r along h for 3
with rotate r 40 around y for 3
flash r
orbit w

fade h and r and k
turn q into "What is inside?"
sphere s on w at 0 0 3, size 4, blue
cube c on w at 0 0 3, size 1.6, red
draw c
draw s
dim s to 30%
rotate c 180 for 3
wait 1`,
  'Exact control': `# Every movement, exactly as you want it
text q "The same trip, six ways" at top
show q
repeat 6 as i
  circle c{i} at 14% {14 + i * 11}%, size 0.18
  with draw c{i} after {i * 0.12}
end
move c1 by 65% 0% for 2 linear
with move c2 by 65% 0% for 2
with move c3 by 65% 0% for 2 ease in
with move c4 by 65% 0% for 2 ease out
with move c5 by 65% 0% for 2 bounce
with move c6 by 65% 0% for 2 spring
wait 1
repeat 6 as i
  with fade c{i} after {i * 0.1}
end

turn q into "Along a path, and turning"
plane p from -4 to 4
path h "3sin(t), 1.5sin(2t)" on p
icon r "star" at center, size 0.4
draw p
draw h
move r along h for 5 linear
with rotate r 720 for 5 linear
fade p and h and r

turn q into "One part of an equation"
equation e "(a + b)^2 = a^2 + 2ab + b^2" size 1.3
show e
color e "2ab" yellow
flash e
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
