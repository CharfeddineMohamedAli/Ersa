/* The lessons on the "Learn Ersa" page. Every script is tested in wide, tall and square. */
export const LESSONS = [
  {
    part: 'The basics',
    id: 'first',
    title: 'Your first animation',
    text: [
      'The first line makes a circle and names it c. The second line draws it.',
      'Draw decides when it appears. You can also say it all in your own words: draw a red circle.',
    ],
    script: `circle c
draw c`,
    next: 'Change circle to square, triangle or cube.',
  },
  {
    id: 'color',
    title: 'Color, size and place',
    text: [
      'Add a color, a size and a place to the same line, in any order. Normal size is 1.',
      'You rarely need more than a word for the place. Ersa does the spacing.',
    ],
    script: `circle c, color blue, size 0.8
square s right of c, color red, size 0.5
triangle t left of c, color yellow, size 0.5

draw c
draw s and t`,
    next: 'Put the square above c, or make the circle green.',
  },
  {
    id: 'words',
    title: 'Words and labels',
    text: [
      'Put the words of a text in quotes. Place it at the top for a title, or next to a thing for a label.',
      'A label follows its thing when it moves.',
    ],
    script: `text q "The Moon goes around us" at top
circle e, color blue, size 0.8
text a "Earth" inside e
circle m right of e, color gray, size 0.3
text b "Moon" below m

show q
draw e
show a
draw m
show b`,
    next: 'Change the title, or put the label above m.',
  },
  {
    id: 'change',
    title: 'Move and change things',
    text: [
      'Each line plays after the one before it.',
      'Turn is the most useful word in Ersa. It turns a shape into another shape, words into other words, and a number into a new number.',
    ],
    script: `circle c, color blue
text q "I am a circle" at top

draw c
show q
move c to left
resize c to 0.6
turn c into square
turn q into "Now I am a square"
color c yellow
flash c
fade c and q`,
    next: 'Turn c into cube. It goes from flat to 3D.',
  },
  {
    id: 'time',
    title: 'Set the timing',
    text: [
      'Start a line with "with" to play it together with the line above it.',
      'End a line with "for" and a number of seconds to set how long it takes. Use "wait" to stop for a moment.',
    ],
    script: `circle a at left, color blue, size 0.6
square b at right, color orange, size 0.6

draw a
with draw b
wait 1
move a above b for 3
with turn b into triangle for 3`,
    next: 'Take away one "with" and see what changes.',
  },
  {
    id: 'mistakes',
    title: 'Fix a mistake',
    text: [
      'One word in this script is wrong. Ersa skips that line, plays the rest and tells you what to fix.',
      'It also tells you when things overlap or leave the picture.',
    ],
    script: `circle c, color green
square s right of c
draw c
drow s`,
    next: 'Read the message under the script and fix the line.',
    broken: true,
  },
  {
    part: 'Explain an idea',
    id: 'arrows',
    title: 'Connect things with arrows',
    text: [
      'An arrow goes from one thing to another, and stays attached when they move.',
      'There are small pictures too, called icons.',
    ],
    script: `icon s "sun" at left, size 0.8
icon f "leaf" at right, color green, size 0.8
arrow a from s to f
text q "Plants run on sunlight" at top

draw s and f
draw a
show q
flash f`,
    next: 'Swap an icon: try "drop", "bulb", "book" or "rocket".',
  },
  {
    id: 'count',
    title: 'Count and compare',
    text: [
      'Use dots for counting and multiplying, and bars for comparing amounts.',
      'These bars are invented numbers, so the title says so.',
    ],
    script: `text q "3 rows of 4 make 12" at top
dots d 3 by 4, color blue
show q
draw d
turn d into 4 by 3
wait 1
fade d

turn q into "Hours of sleep (example)"
bars b "Ana 8, Rui 6, Wei 7"
draw b
turn b into "Ana 7, Rui 9, Wei 8"`,
    next: 'Put your own names and numbers in the bars.',
  },
  {
    id: 'equations',
    title: 'Solve an equation step by step',
    text: [
      'Write one turn for each step. The parts that two steps share travel to their new places.',
      'Color a part to point it out. If you know LaTeX, you can use that too.',
    ],
    script: `equation e "2x + 6 = 10" size 1.4
show e
turn e into "2x = 10 - 6"
turn e into "2x = 4"
turn e into "x = frac(4, 2)"
turn e into "x = 2"
color e "2" yellow
flash e`,
    next: 'Start from "3x + 6 = 12" and write its steps.',
  },
  {
    id: 'graphs',
    title: 'Draw a graph',
    text: [
      'Give a graph its formula and where x starts and ends. Add "numbers" to label the axes.',
      'A tangent, a point or an area belongs to its graph. Turn a tangent into a new x, and it slides along the curve.',
    ],
    script: `graph g "x^2 / 2" from -3 to 3, numbers
tangent t on g at -2, color yellow
area a under g from 0 to 2

draw g
draw t
turn t into 2 for 3
fade t
draw a
turn a into 0 to 3`,
    next: 'Change the formula to "sin(x)".',
  },
  {
    id: 'parts',
    title: 'Point at one part of an equation',
    text: [
      'A brace goes under or over a part, and a box goes around it. Write the part in quotes, the way it is in the equation.',
      'Turn a box into another part, and it moves there.',
    ],
    script: `equation e "E = m c^2" size 1.5
show e
brace b under e "m"
text t "mass" below b, size 0.8
draw b
show t
fade b and t
box x around e "c^2"
draw x
turn x into "E"`,
    next: 'Put the brace over "E" and write "energy" above it.',
  },
  {
    id: 'plane',
    title: 'Measure lines and angles',
    text: [
      'On a plane you give corners as numbers. Add "length" to a line or "degrees" to an angle, and Ersa writes the measure.',
      'A field shows an arrow at every place.',
    ],
    script: `plane p from -4 to 4, size 1.2
polygon t "-2 -1, 2 -1, 2 2" on p, blue
line z from -2 -1 to 2 2 on p, length, yellow
angle a at -2 -1 from 2 -1 to 2 2 on p, degrees
draw p
draw t
draw z
draw a
fade t and z and a
field f "-y, x" on p
draw f`,
    next: 'Turn f into "x, y" on a new last line.',
  },
  {
    id: 'code',
    title: 'Explain code',
    text: [
      'Put the code under the first line, and finish with "end". Highlight dims the lines you are not talking about.',
      'When code turns into new code, the lines that stay the same travel to their new place.',
    ],
    script: `code c python
  for i in range(3):
      print("Hello")
end
draw c
highlight c 2
turn c into code
  name = "Ana"
  for i in range(3):
      print("Hello", name)
end`,
    next: 'Highlight line 1 at the end.',
  },
  {
    id: 'molecule',
    title: 'Build and split molecules',
    text: [
      'Write the formula in quotes. Split takes the molecule apart, and join puts it back together.',
      'Turn one side of a reaction into the other, and the atoms find their new molecules. No atom can vanish, so both sides need the same ones.',
    ],
    script: `molecule m "2H2 + O2"
draw m
split m
join m
turn m into "2H2O"`,
    next: 'Change O2 to 2O2 and read the message.',
  },
  {
    part: 'Make a video',
    id: 'say',
    title: 'Tell the story',
    text: [
      'A say line is spoken in the editor and shown as a caption, while the lines after it play. Put it just before the animation it talks about.',
      'This page shows the captions but has no sound.',
    ],
    script: `dots d 3 by 3, color blue, size 0.9
equation e "3^2 = 9" at top

say "Three rows of three make a square."
draw d
say "That is why we call nine a square number."
show e
flash d`,
    next: 'Write your own first sentence.',
  },
  {
    id: 'look',
    title: 'Give it a look',
    text: [
      'Write "look" and a style on the first line. There are five: dark, night, board, light and paper.',
      'The colors change with it, so everything stays easy to read.',
    ],
    script: `look board
text q "Today: triangles" at top
triangle t, color yellow
text a "3 sides" below t

show q
draw t
show a
flash t`,
    next: 'Change board to paper, then to night.',
  },
  {
    id: 'camera',
    title: 'Move the camera',
    text: ['Zoom in to show a detail, pan to go to another thing, and zoom out to see everything again.'],
    script: `circle a at left, color blue, size 0.7
text x "Start" inside a
square b at right, color orange, size 0.7
text y "End" inside b
arrow w from a to b

draw a and b
show x and y
draw w
zoom in on a
pan to b
zoom out`,
    next: 'Zoom in on x 4, to go 4 times closer.',
  },
  {
    id: 'run',
    title: 'Let it move by itself',
    text: [
      'A pendulum, a spring, balls and planets know the laws of physics. You draw one, and then "run" lets time pass for as many seconds as you say.',
      'Add "slowing" for friction, or "falling" to give balls some gravity.',
      'Write "planets k 1 ellipse 0.6 areas" to see that a planet passes over equal areas in equal times.',
    ],
    script: `pendulum p, length 1, angle 50, blue
spring s, orange, slowing
draw p and s
run p and s for 8`,
    next: 'Change the pendulum to "balls p 10 falling".',
  },
  {
    id: 'solid',
    title: 'Go 3D',
    text: [
      'A cube, a sphere, a cylinder, a cone and a pyramid work like flat shapes. You can also spin them, or circle them with the camera.',
      'A space holds 3D graphs.',
    ],
    script: `cube k, color blue
draw k
spin k
turn k into sphere
fade k

space w from -3 to 3, size 1.2
surface f "sin(x) * cos(y)" on w
draw w
draw f
orbit w`,
    next: 'Turn f into "(x^2 - y^2) / 6" on a new last line.',
  },
  {
    id: 'world',
    title: 'Put things in a 3D space',
    text: [
      'Say "on w at" to put a shape or a model in a space. With two numbers it stands on the floor. With three, the last one is the height.',
      'Dim a thing to see through it.',
    ],
    script: `space w from -3 to 3, z 0 to 6, size 1.2
cube k on w at -1 -1, size 1.5, orange
model r "rocket" on w at 1 1, size 2
sphere s on w at -1 -1 1, size 3, blue

draw w
draw k and r
draw s
dim s to 30%
spin k
move r to 1 1 4
orbit w`,
    next: 'Move the rocket to 2 -2, and it lands on the floor.',
  },
  {
    part: 'Take full control',
    id: 'exact',
    title: 'Say exactly where, when and how',
    text: [
      'You can skip this lesson: Ersa places and times everything by itself. When you want to decide, use percentages of the picture. "at 25% 60%" is 25% from the left and 60% from the top.',
      'Add "after" to start later, and a word like bounce, spring or linear to set how it moves.',
    ],
    script: `circle a at 20% 30%, size 0.4
circle b at 20% 60%, size 0.4
draw a and b

move a by 60% 0% for 2 bounce
with move b by 60% 0% for 2 spring after 0.5
dim a to 30%`,
    next: 'Change bounce to linear, or 60% to 40%.',
  },
  {
    id: 'repeat',
    title: 'Repeat lines',
    text: [
      'The lines between "repeat" and "end" run once for each number. {i} is 1, then 2, then 3, and it can be part of a sum.',
      'The second repeat waits until the first one is done. To play both at once, write "with repeat".',
    ],
    script: `repeat 6 as i
  circle c{i} at {i * 14}% 50%, size {0.1 + i * 0.05}
  with draw c{i} after {i * 0.15}
end

repeat 6 as i
  with move c{i} by 0% -20% for 1 spring after {i * 0.1}
end`,
    next: 'Change 14 to 10, or -20% to 20%.',
  },
  {
    id: 'data',
    title: 'Use data, and let it decide',
    text: [
      'Data is a small table. The first row has the names of the columns. In the editor you can also add a CSV file and write: data d "name.csv".',
      'Repeat runs once for each row, and the lines after "if" play only when it is true.',
    ],
    script: `data d
  city, warmth
  Oslo, 6
  Rome, 16
  Cairo, 22
  Lima, 19
end

repeat d as i
  text t{i} "{d.city}" at {i * 20}% 35%, size 0.7
  circle c{i} at {i * 20}% 60%, size {d.warmth / 30}
  with show t{i}
  with draw c{i}
  if d.warmth > 18
    with color c{i} red
  else
    with color c{i} blue
  end
end`,
    next: 'Add a city of your own, or change 18 to 10.',
  },
  {
    id: 'own',
    title: 'Make your own object',
    text: [
      'Between "define" and "end" you say what an object is made of. Places and sizes are percentages of the object itself. The word after its name is an input that you fill in later.',
      'After that it works like any shape, and you can change one part with a dot.',
    ],
    script: `define fish tone
  circle body at 45% 50%, size 60% by 40%, {tone} filled
  polygon tail "70% 50%, 95% 30%, 95% 70%", {tone} filled
  circle eye at 28% 45%, size 6%, white filled
end

fish a orange
fish b blue, size 0.6
draw a and b
color a.tail red
move a by 0% -15% for 1 spring
rotate b 360`,
    next: 'Make a third fish, or change where the eye is.',
  },
];
