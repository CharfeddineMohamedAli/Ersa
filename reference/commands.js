/* The commands on the "Every command" page. Every script is tested in wide, tall and square.
   "add" holds what else can go on the line, "also" the other words people search for, and "for" the words of the language that the entry explains. */
export const COMMANDS = [
  {
    part: 'Start here',
    id: 'own-words',
    word: 'In your own words',
    text: 'Write it the way you would say it. "Hide the circle" and "fade c" both work. "It" is the last thing you used.',
    also: 'natural simple english easy beginner start the it make hide',
    script: `draw a red circle on the left
draw a blue square on the right
move the circle to the top
make it bigger
turn the square into a triangle
hide the circle`,
  },
  {
    id: 'names',
    word: 'Names',
    text: 'A name helps when a script has many things. Write it after the kind of thing: here, a and b are names.',
    also: 'name call letter variable a b c',
    script: `circle a at left, size 0.6
circle b at right, size 0.6
draw a and b
move a to top
with move b to bottom`,
  },
  {
    part: 'Shapes and words',
    id: 'circle',
    word: 'circle, square, rectangle, triangle',
    text: 'Makes a flat shape. The word after it is the name you use for it later.',
    add: [
      ['filled', 'in full color'],
      ['a color, size 0.1 to 5, a place', 'these work on everything'],
    ],
    also: 'shape round box ellipse make create',
    script: `circle c left, size 0.7
triangle t, size 0.7
square s right, size 0.7
draw c and t and s`,
    for: ['circle', 'square', 'rectangle', 'triangle'],
  },
  {
    id: 'polygon',
    word: 'polygon',
    text: 'Makes a shape with as many equal sides as you say.',
    add: [
      ['"0 0, 3 0, 0 4" on p', 'its corners, on a plane, a graph or a space'],
      ['filled', 'in full color'],
    ],
    also: 'pentagon hexagon octagon sides',
    script: `polygon h 6
draw h
rotate h 30`,
    for: ['polygon'],
  },
  {
    id: 'text',
    word: 'text',
    text: 'Puts words on the screen. Next to a thing, it becomes a label.',
    also: 'title label words write caption',
    script: `text q "Our planet" at top
circle e blue, size 0.8
text a "Earth" below e
show q
draw e
show a`,
    for: ['text'],
  },
  {
    id: 'number',
    word: 'number',
    text: 'Shows a number that counts up or down when you change it.',
    add: [
      ['"%"', 'a unit, in quotes'],
      ['turn n into 75', 'counts to a new number'],
    ],
    also: 'counter count percent',
    script: `number n 0 "%", size 2
show n
turn n into 75`,
    for: ['number'],
  },
  {
    id: 'icon',
    word: 'icon',
    text: 'Shows a small picture, like a sun, a heart or a rocket. One icon can turn into another.',
    also: 'picture symbol emoji sun moon heart rocket',
    script: `icon i "sun"
draw i
turn i into "moon"`,
    for: ['icon'],
  },
  {
    id: 'image',
    word: 'image',
    text: 'Shows your own picture. In the editor, add the picture first, then use its file name, as in: image p "photo.png"',
    also: 'photo picture png jpg upload file',
    for: ['image'],
  },
  {
    id: 'arrow',
    word: 'arrow, line',
    text: 'Joins two things. An arrow has a point at the end and a line does not. Both follow the things they join.',
    add: [
      ['from 0 0 to 3 4 on p', 'a line between two places on a plane'],
      ['length', 'writes how long that line is'],
    ],
    also: 'connect join link pointer',
    script: `circle a left, size 0.5
square b right, size 0.5
arrow r from a to b
draw a and b
draw r`,
    for: ['arrow', 'line'],
  },
  {
    id: 'radius',
    word: 'radius',
    text: 'Draws the line from the middle of a circle to its edge.',
    also: 'circle middle center geometry',
    script: `circle c
radius r of c
text t "r" above r
draw c
draw r
show t`,
    for: ['radius'],
  },
  {
    id: 'table',
    word: 'table',
    text: 'Makes a table. A comma starts a new cell and a semicolon starts a new row.',
    add: [
      ['from d', 'takes the rows of some data'],
      ['top 5, rows 1 to 8', 'only some of the rows'],
    ],
    also: 'rows columns grid cells',
    script: `table t "Planet, Moons; Earth, 1; Mars, 2", size 1.5
draw t`,
    for: ['table'],
  },
  {
    id: 'code',
    word: 'code, highlight',
    text: 'Shows program code and points at the lines you talk about. Write the code below it, then a line that says end.',
    also: 'programming python javascript lines',
    script: `code c python, size 1.5
  total = 0
  for n in [1, 2, 3]:
      total += n
  print(total)
end
draw c
highlight c 2 to 3
highlight c all`,
    for: ['code', 'highlight'],
  },
  {
    part: 'Color, size and place',
    id: 'color',
    word: 'color',
    text: 'Gives a thing a color. Write it when you make the thing, or change it later.',
    also: 'colour blue red green yellow orange purple pink white gray paint filled',
    script: `circle c blue
draw c
color c red`,
    for: ['color'],
  },
  {
    id: 'size',
    word: 'size, resize',
    text: 'Normal size is 1. Use size when you make a thing, and resize to change it later.',
    also: 'bigger smaller scale grow shrink',
    script: `icon s "star", size 0.6
draw s
resize s to 1.5`,
    for: ['resize'],
  },
  {
    id: 'place',
    word: 'above, below, left of, right of, inside',
    text: 'Puts a thing next to another one. At top, at bottom, at left and at right use the edges of the screen.',
    also: 'position where next to top bottom center corner at',
    script: `text q "Places" at top
circle c, size 0.7
square a left of c, size 0.4
square b right of c, size 0.4
show q
draw c
draw a and b`,
  },
  {
    id: 'exact',
    word: 'at 25% 60%',
    text: 'An exact place: how far from the left, then how far from the top. You rarely need it.',
    also: 'position coordinates exact place percent',
    script: `circle a at 25% 30%, size 0.4
circle b at 75% 70%, size 0.4
draw a
draw b`,
  },
  {
    id: 'look',
    word: 'look',
    text: 'Changes the style of the whole video. Write it on the first line: dark, night, board, light or paper.',
    also: 'theme style background white chalkboard dark light',
    script: `look board
text q "Today: graphs" at top
graph g "x^2" from -2 to 2
show q
draw g`,
    for: ['look'],
  },
  {
    part: 'Make things happen',
    id: 'draw',
    word: 'draw, show, fade',
    text: 'Draw makes a thing appear stroke by stroke, show makes it appear at once, and fade takes it away.',
    also: 'appear disappear hide remove enter exit',
    script: `circle c
text t "Hello" below c
draw c
show t
fade t`,
    for: ['draw', 'show', 'fade'],
  },
  {
    id: 'move',
    word: 'move',
    text: 'Moves a thing to a place, or next to another thing.',
    also: 'slide travel go position',
    script: `circle c left, size 0.6
draw c
move c to right
move c to left`,
    for: ['move'],
  },
  {
    id: 'turn',
    word: 'turn into',
    text: 'Changes one thing into another. It works on shapes, words, numbers, equations, graphs, charts and icons.',
    also: 'transform morph change become replace',
    script: `circle c
text q "A circle" at top
draw c
show q
turn c into square
with turn q into "A square"`,
    for: ['turn'],
  },
  {
    id: 'rotate',
    word: 'rotate, spin',
    text: 'Rotate turns a thing by some degrees and leaves it there. Spin turns it all the way around.',
    also: 'angle degrees turn around',
    script: `square s
draw s
rotate s 45
spin s`,
    for: ['rotate', 'spin'],
  },
  {
    id: 'flash',
    word: 'flash',
    text: 'A quick pulse, to say "look here".',
    also: 'pulse point out attention blink',
    script: `icon a "sun" left
icon b "drop" right
draw a and b
flash b`,
    for: ['flash'],
  },
  {
    id: 'dim',
    word: 'dim',
    text: 'Makes a thing see-through, so the rest stands out. Dim it to 100% to bring it back.',
    also: 'transparent opacity see-through fade',
    script: `circle a left
circle b right
draw a and b
dim a to 25%
dim a to 100%`,
    for: ['dim'],
  },
  {
    id: 'with',
    word: 'with',
    text: 'Lines play one after another. Put with in front of a line to play it together with the line above.',
    also: 'together same time simultaneous parallel',
    script: `circle a left
square b right
draw a
with draw b
move a to top
with move b to bottom`,
  },
  {
    id: 'time',
    word: 'for, wait',
    text: 'For sets how many seconds an action takes. Wait holds the picture still.',
    also: 'duration seconds speed slow fast pause timing',
    script: `circle c left, size 0.6
draw c for 0.5
wait 1
move c to right for 3`,
    for: ['wait'],
  },
  {
    id: 'ease',
    word: 'bounce, spring, linear',
    text: 'Changes how a movement feels. You can also use ease in, ease out and overshoot.',
    also: 'easing smooth elastic motion',
    script: `circle c at top, size 0.5
draw c
move c to bottom for 2 bounce`,
  },
  {
    id: 'say',
    word: 'say',
    text: 'Adds a sentence as a caption. Put it just before the action it talks about.',
    also: 'narration caption subtitle voice speak audio',
    script: `circle c blue
say "This is a circle."
draw c
say "Now it has four corners."
turn c into square`,
    for: ['say'],
  },
  {
    part: 'Equations',
    id: 'equation',
    word: 'equation',
    text: 'Writes a formula. When it turns into the next step, the parts they share travel to their new places.',
    also: 'formula algebra solve latex fraction root power',
    script: `equation e "2x + 3 = 11"
draw e
turn e into "2x = 8"
turn e into "x = 4"`,
    for: ['equation'],
  },
  {
    id: 'fraction',
    word: 'frac, sqrt, ^',
    text: 'Write fractions, roots and powers inside an equation. LaTeX works too.',
    also: 'fraction root square power exponent latex pi theta',
    script: `equation e "x = frac(-b ± sqrt(b^2 - 4ac), 2a)"
draw e for 3`,
  },
  {
    id: 'brace',
    word: 'brace, box',
    text: 'Points at one part of an equation, so you can explain it.',
    also: 'bracket highlight part explain annotate',
    script: `equation e "E = mc^2", size 1.3
brace b under e "m"
text t "mass" below b
draw e
draw b
show t`,
    for: ['brace', 'box'],
  },
  {
    part: 'Graphs',
    id: 'graph',
    word: 'graph',
    text: 'Draws a function. Add numbers to label the axes.',
    add: [
      ['from -3 to 3', 'where x starts and ends'],
      ['y -2 to 6', 'the lowest and highest y'],
      ['numbers', 'labels the axes'],
      ['from d month sales', 'a line through your data. Add points for separate points'],
    ],
    also: 'function plot axis axes parabola sine sin cos line',
    script: `graph g "x^2" from -3 to 3, numbers
draw g
turn g into "x^2 - 4"`,
    for: ['graph'],
  },
  {
    id: 'curve',
    word: 'curve',
    text: 'Adds another function to a graph you already have.',
    add: [['from d month costs', 'another column of your data']],
    also: 'second function compare plot intersection',
    script: `graph g "x^2" from -3 to 3, numbers
curve k "x + 2" on g
draw g
draw k`,
    for: ['curve'],
  },
  {
    id: 'point',
    word: 'point',
    text: 'Puts a dot on a graph. Turn it into another x value and it slides along the curve.',
    add: [
      ['on g, k, h, n, p or w', 'a graph, a curve, a path, a number line, a plane or a space'],
      ['at 2', 'one number on a graph, curve, path or number line'],
      ['at 2 1', 'two numbers on a plane'],
      ['at 1 2 0', 'three numbers in a space'],
    ],
    also: 'dot slide along value',
    script: `graph g "sin(x)" from 0 to 6, numbers
point p on g at 0
draw g
draw p
turn p into 6 for 3`,
    for: ['point'],
  },
  {
    id: 'tangent',
    word: 'tangent',
    text: 'Draws the line that touches a curve at one place. It shows the slope, and it can slide.',
    add: [['on g at 1', 'on a graph or a curve, at an x value']],
    also: 'slope derivative steep gradient calculus',
    script: `graph g "x^2" from -3 to 3, numbers
tangent t on g at -2
draw g
draw t
turn t into 2 for 3`,
    for: ['tangent'],
  },
  {
    id: 'area',
    word: 'area, cut',
    text: 'Fills the space under a curve. In bars, it shows how an integral adds up.',
    add: [
      ['from 0 to 2', 'where it starts and ends'],
      ['in 8 bars', 'as 1 to 200 bars'],
    ],
    also: 'integral calculus under riemann sum',
    script: `graph g "x^2" from 0 to 3, numbers
area a under g from 0 to 3 in 6 bars
draw g
draw a
cut a into 30 bars`,
    for: ['area'],
  },
  {
    part: 'Counting and charts',
    id: 'bars',
    word: 'bars',
    text: 'A bar chart. Give each bar a name and a number, then turn it into new numbers. Names can have numbers in them too.',
    add: [
      ['"Mon 3, Tue 5"', '2 to 8 bars. A colon works too'],
      ['"Ana 40%"', 'percentages'],
      ['from d month sales', 'takes two columns of your data'],
    ],
    also: 'bar chart compare statistics data percent',
    script: `bars b "Class 1: 3, Class 2: 5, Class 3: 8"
draw b
turn b into "Class 1: 6, Class 2: 2, Class 3: 9"`,
    for: ['bars'],
  },
  {
    id: 'numberline',
    word: 'numberline',
    text: 'A line with numbers. Put points on it, as many as you like, and turn a point into another number to move it.',
    add: [
      ['from -5 to 5', 'where it starts and ends'],
      ['mark 3', 'a single mark. Turn the number line itself to move it'],
    ],
    also: 'number line add subtract negative',
    script: `numberline n from -5 to 5
point p on n at -2
draw n
draw p
turn p into 3`,
    for: ['numberline'],
  },
  {
    id: 'dots',
    word: 'dots',
    text: 'Dots in rows. Good for counting and multiplying.',
    add: [
      ['12', 'that many dots'],
      ['3 by 4', 'rows by columns, up to 100 dots'],
    ],
    also: 'multiply times count array rows',
    script: `dots d 3 by 4
draw d
turn d into 4 by 3`,
    for: ['dots'],
  },
  {
    id: 'cut',
    word: 'cut, rearrange',
    text: 'Cuts a circle into slices and lays them out almost as a rectangle. This is why its area is π times r squared.',
    also: 'area of a circle pi slices pizza',
    script: `circle c filled
draw c
cut c into 24 slices
rearrange c`,
    for: ['cut', 'rearrange'],
  },
  {
    id: 'data',
    word: 'data',
    text: 'Uses your own rows of numbers. The first row has the names. In the editor you can also add a CSV file.',
    also: 'csv spreadsheet excel file statistics chart',
    script: `data d
  month, sales
  Jan, 30
  Feb, 45
  Mar, 25
end
bars b from d month sales
draw b`,
    for: ['data'],
  },
  {
    part: 'Geometry and vectors',
    id: 'plane',
    word: 'plane, vector, apply',
    text: 'A grid with arrows on it. Apply uses a matrix to turn or stretch everything on the grid.',
    add: [
      ['from -4 to 4', 'how far it goes'],
      ['numbers', 'labels the axes'],
      ['plain', 'hides the grid'],
    ],
    also: 'matrix linear algebra grid transformation coordinates',
    script: `plane p from -4 to 4
vector v 2 1 on p
draw p
draw v
apply "0 -1; 1 0" to p`,
    for: ['plane', 'vector', 'apply'],
  },
  {
    id: 'corners',
    word: 'polygon on a plane',
    text: 'Draws a shape from its corners. Add numbers to label the grid, plain to hide it, and length to a line to write how long it is.',
    also: 'triangle pythagoras corners coordinates length side',
    script: `plane p from -4 to 4, numbers
polygon t "-2 -1, 2 -1, -2 2" on p
line l from 2 -1 to -2 2 on p length
draw p
draw t
draw l`,
  },
  {
    id: 'angle',
    word: 'angle',
    text: 'Marks an angle. The first place is its corner, and degrees writes its size.',
    also: 'degrees corner right angle triangle',
    script: `plane p from -4 to 4
polygon t "-2 -1, 2 -1, 2 2" on p
angle a at -2 -1 from 2 -1 to 2 2 on p degrees
draw p
draw t
draw a`,
    for: ['angle'],
  },
  {
    id: 'path',
    word: 'path',
    text: 'Draws a curve from two formulas, one for x and one for y.',
    also: 'parametric curve heart spiral circle',
    script: `plane p from -4 to 4
path h "3cos(t), 2sin(2t)" on p from 0 to 2pi
draw p
draw h for 3`,
    for: ['path'],
  },
  {
    id: 'field',
    word: 'field, flow',
    text: 'Shows a direction at every place: as arrows with field, or as moving streams with flow.',
    also: 'vector field wind water magnetic streams',
    script: `plane p from -4 to 4
flow f "-y, x" on p
draw p
draw f
wait 3`,
    for: ['field', 'flow'],
  },
  {
    part: 'Chemistry',
    id: 'molecule',
    word: 'molecule',
    text: 'Shows a molecule from its formula or its name. It is a flat model, so the angles are not exact.',
    also: 'chemistry atom bond formula water methane carbon dioxide glucose salt',
    script: `molecule w "H2O" left
molecule c "carbon dioxide" right
draw w and c`,
    for: ['molecule'],
  },
  {
    id: 'split',
    word: 'split, join',
    text: 'Split takes a molecule apart into its atoms. Join puts it back together.',
    also: 'break apart take apart assemble disassemble together bonds atoms chemistry',
    script: `molecule m "methane"
draw m
split m
join m`,
    for: ['split', 'join'],
  },
  {
    id: 'reaction',
    word: 'reaction',
    text: 'Turn one side of a reaction into the other, and every atom travels to its new molecule. Both sides need the same atoms, so Ersa tells you when it is not balanced. It counts the atoms, but it does not show the real steps of the reaction.',
    also: 'chemistry balance equation burn combustion atoms products',
    script: `molecule m "2H2 + O2"
draw m
turn m into "2H2O"`,
  },
  {
    part: 'The world',
    id: 'globe',
    word: 'globe',
    text: 'Shows the Earth with its real countries. Turn it to a country to bring that country to the front, and color a country to point it out with its name. Add "without name" to leave the name out. The borders come from Natural Earth, a free map. They are simplified, and some borders in the world are disputed.',
    add: [['without names', 'leaves out every name']],
    also: 'earth world map country countries geography planet continent',
    script: `globe g
draw g
turn g to "Brazil"
color g "Brazil" green
wait 1
turn g to "Japan"
color g "Japan" red without name`,
    for: ['globe'],
  },
  {
    part: '3D',
    id: 'solids',
    word: 'cube, sphere, cylinder, cone, pyramid',
    text: 'Makes a 3D shape. Spin it, or add shiny or glowing to the line.',
    add: [
      ['shiny, glowing', 'how it takes the light'],
      ['on w at 1 2', 'stands in a space'],
    ],
    also: 'solid three dimensions ball box donut',
    script: `cube k left, size 0.8
sphere s right, size 0.8, shiny
draw k and s
spin k
with spin s`,
    for: ['cube', 'sphere', 'cylinder', 'cone', 'pyramid'],
  },
  {
    id: 'space',
    word: 'space, surface',
    text: 'A graph with three directions. A surface gives a height to every x and y. "from -3 to 3" is for all three directions, and you can also set each one.',
    add: [
      ['from -3 to 3', 'the same for every direction'],
      ['x 0 to 6, y -2 to 2, z 0 to 5', 'each direction on its own'],
      ['numbers', 'labels the axes'],
      ['plain', 'hides them'],
    ],
    also: '3d graph function hill mountain saddle',
    script: `space w x 0 to 6, y -2 to 2, z -1 to 3, numbers
surface f "sin(x) + y^2 / 2" on w
draw w
draw f
orbit w`,
    for: ['space', 'surface'],
  },
  {
    id: 'model',
    word: 'model',
    text: 'Shows a 3D model. Donut and rocket are built in, and you can add your own GLB, STL or OBJ file in the editor.',
    also: 'glb stl obj file import rocket donut',
    script: `model m "rocket"
draw m
spin m`,
    for: ['model'],
  },
  {
    id: 'view',
    word: 'view, light, orbit',
    text: 'View looks from another side, light moves the lamp, and orbit goes all the way around. For 3D things.',
    also: 'camera side top front lamp shadow',
    script: `pyramid p
draw p
light p from left
view p from top
view p from corner
orbit p`,
    for: ['view', 'light', 'orbit'],
  },
  {
    part: 'Camera',
    id: 'zoom',
    word: 'zoom, pan',
    text: 'Zoom in on a thing, pan to another one, then zoom out to see everything again.',
    also: 'camera closer focus magnify',
    script: `icon a "leaf" left, size 0.6
icon b "flower" right, size 0.6
draw a and b
zoom in on a
pan to b
zoom out`,
    for: ['zoom', 'pan'],
  },
  {
    part: 'Physics that moves by itself',
    id: 'pendulum',
    word: 'pendulum, run',
    text: 'A real pendulum. Draw it, then run it for as many seconds as you like. Add double for a chaotic one.',
    also: 'swing gravity chaos physics simulation',
    script: `pendulum p, length 1, angle 40
draw p
run p for 6`,
    for: ['pendulum', 'run'],
  },
  {
    id: 'spring',
    word: 'spring',
    text: 'A weight on a spring, or a chain of them.',
    also: 'oscillation bounce physics friction chain coupled horizontal',
    script: `spring s 3 sideways
draw s
run s for 6`,
    add: [
      ['3', 'a chain of 3 springs and weights, up to 5'],
      ['double', 'the same as 2'],
      ['sideways', 'on a floor instead of hanging, and horizontal means the same'],
      ['slowing', 'friction, so it comes to rest'],
    ],
    for: ['spring'],
  },
  {
    id: 'balls',
    word: 'balls',
    text: 'Balls that bounce off each other in a box, like a gas. For a mix, write each group in quotes: how many, and then its color, size, speed and side.',
    also: 'gas particles atoms collision bounce physics diffusion mix',
    script: `balls b "8 big red left, 20 small blue right"
draw b
run b for 8`,
    add: [
      ['8', 'how many, when they are all the same, up to 60'],
      ['falling', 'gravity'],
      ['"10 red, 10 blue"', 'a mix of groups, with a comma between them'],
      ['tiny, small, big', 'the size of a group. A big ball is also heavier'],
      ['slow, fast', 'the speed of a group'],
      ['left, right, top, bottom, middle', 'where a group starts'],
    ],
    for: ['balls'],
  },
  {
    id: 'planets',
    word: 'planets',
    text: 'Planets around a sun. The ones farther away are slower. Distances are not to scale.',
    also: 'solar system orbit sun gravity astronomy kepler ellipse law areas',
    script: `planets k 1 ellipse 0.6 areas
draw k
run k for 8`,
    add: [
      ['4', 'how many, up to 8'],
      ['ellipse 0.6', 'the shape of the path, from 0.05 (almost a circle) to 0.85 (very long)'],
      ['areas', 'for one planet: a new shade after each equal time, and all of them have the same area'],
    ],
    for: ['planets'],
  },
  {
    part: 'For bigger scripts',
    id: 'group',
    word: 'group',
    text: 'Puts things together under one name, so you can move or fade them all at once.',
    also: 'together combine several',
    script: `circle a left, size 0.4
square b, size 0.4
group k a and b
draw a and b
move k by 20% 0%
resize k to 0.6`,
    for: ['group'],
  },
  {
    id: 'repeat',
    word: 'repeat',
    text: 'Plays the same lines many times. {i} counts 1, 2, 3, and you can use it in a sum.',
    also: 'loop many again for each count',
    script: `repeat 5 as i
  circle c{i} at {i * 16}% 50%, size 0.3
  draw c{i} for 0.4
end`,
    for: ['repeat'],
  },
  {
    id: 'if',
    word: 'if, else',
    text: 'Plays lines only when something is true, such as: i is even, i is prime or i > 3.',
    also: 'condition choose when even odd prime',
    script: `repeat 6 as i
  if i is even
    circle c{i} at {i * 14}% 50%, blue, size 0.3
  else
    square c{i} at {i * 14}% 50%, red, size 0.3
  end
  draw c{i} for 0.4
end`,
    for: ['if', 'else'],
  },
  {
    id: 'let',
    word: 'let',
    text: 'Gives a number a name. Change it in one place, and every line that uses it changes.',
    also: 'variable value parameter constant',
    script: `let a = 2
graph g "{a} * sin(x)" from 0 to 6, numbers
text q "Height: {a}" at top
show q
draw g`,
    for: ['let'],
  },
  {
    id: 'functions',
    word: 'let f(x) = ..., and every math function',
    text: 'Makes your own function. Use it in any formula below it. In {curly braces}, its value goes into words, places and sizes.',
    add: [
      ['f(x, y)', 'a function can take more than one number'],
      [
        'sin cos tan sec csc cot',
        'angles are in radians. asin, acos and atan go back, and sinh, cosh and tanh work too. arcsin, arccos and arctan are the same as asin, acos and atan',
      ],
      ['sqrt cbrt abs exp ln log', 'ln is the natural logarithm, and log has base 10'],
      ['floor ceil round sign', 'for whole numbers and signs'],
      ['min(x, 2) max(x, 2) mod(x, 3)', 'the smaller one, the larger one, and what is left after dividing'],
      ['pi e', 'the two famous numbers'],
    ],
    also: 'function formula define secant cosecant cotangent sine cosine tangent logarithm root maths math trigonometry',
    script: `let f(x) = x^2 / 2 - 1
graph g "f(x)" from -3 to 3, numbers
curve k "f(x - 1) + 1" on g
draw g
draw k`,
  },
  {
    id: 'define',
    word: 'define',
    text: 'Makes your own thing out of simple shapes. Then use it like any other. Places are shares of its own box.',
    also: 'custom object own shape house reuse',
    script: `define house wall
  square body at 50% 65%, size 60%, {wall} filled
  polygon top "10% 38%, 50% 5%, 90% 38%", red filled
end
house a blue, at left
house b green, at right
draw a and b`,
    for: ['define'],
  },
];
