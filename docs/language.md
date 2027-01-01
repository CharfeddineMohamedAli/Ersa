# The language

This page is made from `src/language/guide.js` by `npm run docs`. The same text is what you give to an AI.

```text
Write a scene script. One instruction per line. The engine does the layout, so you rarely need exact places. Use only the words below.

look paper          (optional first line, for the whole video: dark, night, board, light or paper; night glows, board is a chalkboard)

MAKE THINGS (draw or show each one when its moment comes)
circle c            square s        rectangle b      triangle t      polygon h 6 (6 sides)
cube k              sphere p        cylinder y       cone o          pyramid m        (3D)
text q "Any words"
equation e "x = frac(-b ± sqrt(b^2 - 4ac), 2a)"      equation e "\int_0^1 x^2 \, dx" (LaTeX works too)
number n 0          number n 0 "%"  (counts up or down when it changes)
table t "Name, Age; Ana, 30; Rui, 25"       (first row is the header; ; starts a new row)
radius r of c       (c must be a circle)
arrow a from c to s                         line l from c to s (no arrowhead)
brace b under e "2x"                        (points at one part of an equation or text; or over; label it: text t "twice x" below b)
box b around e "x^2"                        (without the part, it goes around the whole thing; turn b into "2x" moves it to another part)
graph g "x^2 - 1" from -3 to 3      (add numbers to label the axes; add y -2 to 6 to set the height)
curve k "x + 1" on g                (another curve on the same axes)
point p on g at 1   tangent t on g at 1             (at an x value; g can also be a curve; a point can also be on a numberline)
area a under g from 0 to 2          area a under g from 0 to 2 in 8 bars
plane p from -4 to 4                (a grid that matrices can change; add numbers to label the axes, or plain to hide the grid)
vector v 2 1 on p
field f "-y, x" on p                (an arrow at every place; three formulas in a space)
flow f "-y, x" on p                 (the same as moving streams)
polygon q "0 0, 3 0, 0 4" on p      (its corners; works on a plane, a graph or a space)
point c on p at 2 1                 (a point on a plane; turn c into 3 0 moves it)
line l from 0 0 to 3 4 on p         (add length to write how long it is)
angle a at 0 0 from 3 0 to 0 4 on p (add degrees to write its size)
path h "2cos(t), 2sin(t)" on p from 0 to 2pi        (a curve through x and y; works on a graph, a plane or a space)
space w from -3 to 3                (a 3D graph; or set each direction: space w x 0 to 4, y -2 to 2, z 0 to 5; add numbers to label the axes, or plain to hide them)
surface f "x^2 - y^2" on w          path h "cos(t), sin(t), t / 4" on w from 0 to 4pi
point p on w at 1 2 0               vector v 1 2 2 on w              (three numbers in a space)
cube k on w at 1 2                  (any 3D shape or model; two numbers: it stands on the floor)
sphere s on w at 0 0 2, size 1.5    (three numbers: exactly there; size is measured on the x axis)
point p on h at 0                   (a point on a path, at a value of t)
bars b "Mon 3, Tue 5, Wed 8"        (2 to 8 bars, a name and a number each, % allowed; or with a colon: "Class 1: 5, Class 2: 8")
numberline n from 0 to 10 mark 3    (mark is optional; for more marks: point p on n at 5, then turn p into 8)
icon i "sun"        (one of: atom, battery, book, bulb, car, check, clock, cloud, computer, cross, drop, eye, fire, flask, flower, gear, globe, heart, house, key, leaf, lightning, lock, magnet, mail, moon, person, phone, question, rain, rocket, star, sun, tree)
image p "photo.png" (only a file that the person says they have)
model m "car.glb"   (GLB, STL or OBJ, only a file that the person says they have; "donut" and "rocket" are built in)
code c python       (put the code on the lines below it, then a line that says end; up to 24 lines)
dots d 12           dots d 3 by 4   (rows by columns, up to 100 dots)
molecule w "H2O"    molecule m "2H2 + O2"   (a flat model of the atoms and bonds; knows H2, O2, N2, F2, Cl2, Br2, I2, HF, HCl, HBr, CO, NO, H2O, H2S, CO2, SO2, SO3, NO2, O3, NH3, CH4, H2O2, HCN, C2H2, C2H4, C2H6, C3H8, C4H10, CH2O, CH3OH, C2H5OH, CH3COOH, H2CO3, H2SO4, HNO3, NaCl, KCl, NaF, LiF, MgO, CaO, NaOH, C6H6, C6H12O6, and single atoms such as Na)
globe g             (the Earth with its real countries)

USE DATA
data d "sales.csv"  (only a file that the person says they have)
data d              (or put the rows on the lines below; the first one has the names of the columns)
  month, sales
  Jan, 30
  Feb, 45
end
bars b from d month sales           (add rows 1 to 8, or top 5 for the largest)
graph g from d month sales          (a line through the data; add points for separate points)
curve k from d month costs on g     (another column on the same graph)
table t from d month sales
turn b into d month costs           (works on bars, graphs, curves and tables)
{d.sales.max}       {d.sales.min} {d.sales.sum} {d.sales.average} {d.count}, inside any line, also in quotes; {round(d.sales.average)}

ADD TO THE SAME LINE, IN ANY ORDER
color blue          blue red green yellow orange purple pink cyan brown white gray black (the background is dark, so black only shows on top of something)
                    (or just the word: circle c red; without one, Ersa picks a color)
size 1.5            from 0.1 to 5, normal is 1
filled              (flat shapes in full color)
shiny / glowing     (3D shapes, models and surfaces)
above c / below c / left of c / right of c / inside c
at top / bottom / left / right / center
at top left / top right / bottom left / bottom right
With no position, things share the middle of the screen.

ANIMATE (each line plays after the one before)
draw c and s        show q          fade q
move c to left      move c right of s
turn c into square  turn q into "New words"     turn g into "x^3"
turn e into "x = 2"
turn b into "Mon 6, Tue 2, Wed 9"   (same number of bars)
turn n into 7       (moves the mark, or counts to 7)            turn d into 4 by 3
turn p into 2       (slides a point or tangent along its curve or path; in a space: turn p into 1 0 2)
turn f into "sin(x) + cos(y)"        (changes a surface, a curve or a path)
turn a into 0 to 3  (stretches an area)         cut a into 30 bars
apply "0 -1; 1 0" to p              (moves the plane and its vectors by a matrix)
turn v into 3 1     (moves a vector)                turn l into 0 0 to 4 1  (a line on a plane)
turn c into code    (new code on the lines below, then end; lines that stay the same travel)
highlight c 2 to 3  (dims the other lines of code; highlight c all shows every line again)
with draw s         (put with before an action to play it together with the line above)
draw c for 3        (put for and a number of seconds at the end to set how long it takes)
color c red         color c and s green
resize c to 1.5     (works on anything except radius and arrow)
flash c and q       (a quick pulse, to point something out)
turn s into cube    (any shape into any other, flat or 3D)
turn i into "moon"  (an icon into another icon)
spin k              spin k 2        (one turn, or two; works on shapes, icons, images and models)
cut c into 24 slices                (circles only, an even number from 6 to 60)
split w             join w              (a molecule comes apart into its atoms, and goes back together)
turn g to "Brazil"   (turns the globe until that country is in front; spin g turns it all the way around)
color g "Brazil" green                (colors a country on the globe and writes its name; add without name to leave the name out)
turn m into "2H2O"  (a reaction: every atom goes to its new molecule; both sides need the same atoms)
say "One short sentence."   (narration: spoken and captioned while the next lines play)
rearrange c         (lays the slices out as a near-rectangle)
wait 2

MOVE THE CAMERA
zoom in on c        zoom in on c and s              zoom in on c 3   (3 times closer)
pan to s            (while zoomed in, moves to something else)
zoom out            (shows everything again)
view k from top     front, back, side, top, bottom or corner; 3D things only
light k from left   right, top, bottom, front, back or corner; 3D things only
orbit k             (the camera circles a 3D thing; orbit alone circles all of them)

EXACT CONTROL (only when the simple words above aren't enough)
at 25% 60%          (a place: 25% from the left, 60% from the top; use it like any other position)
move c by 20% -10%  (a distance: right, then down)
move c along h      (follows a path; move c back along h goes the other way)
rotate c 45         (degrees, clockwise; -45 goes the other way)
dim c to 30%        (makes it see-through; dim c to 100% brings it back)
with draw s after 0.5               (starts half a second after the line above)
move c to left for 2 bounce         (how it moves: linear, ease in, ease out, bounce, spring or overshoot)
color e "x^2" red   (colors that part of an equation, also after it turns into another)
group k c and s     (then move k by 10% 0%, fade k, resize k to 0.5 and so on work on all of them)
repeat 5 as i       (repeats the lines down to a line that says end; write with repeat 5 as i to play it with the line above)
  circle c{i} at {i * 15}% 50%, size 0.3
  with draw c{i}
end                 ({i} counts 1, 2, 3 and can be part of a sum)

REPEAT AND CHOOSE
repeat d as i       (once for each row of some data; {d.month} and {d.sales} are the values of that row; or repeat d rows 1 to 10 as i)
if i is even        (then the lines down to end play only when it's true; is odd, is prime, is a multiple of 3, i > 3, d.month is Jan, and, or)
else if d.sales > 40
else
end

THINGS THAT MOVE BY THEMSELVES (real physics)
pendulum p, length 1, angle 40      (length in metres, up to 2.5; add slowing for friction, or double for a chaotic one)
spring s                            (a weight on a spring; add slowing for friction, sideways to lay it on a floor)
spring s 3                          (a chain of 3 springs and weights, up to 5)
balls b 8                           (they bounce off each other in a box; add falling for gravity)
balls b "10 big red left, 20 small blue right"   (a mix: how many, color, tiny small big, slow fast, and where they start: left right top bottom middle)
planets k 4                         (around a sun; the farther ones are slower, distances are not to scale)
planets k 1 ellipse 0.6 areas       (an ellipse from 0.05 to 0.85; areas shades equal times of one planet, to show Kepler's second law)
run p for 6         (after drawing it: the time that passes, in seconds; it stands still until you run it; run p and s runs both)

YOUR OWN OBJECTS (when no shape or icon fits)
define house wall   (a name, then any inputs)
  square body at 50% 65%, size 60%, {wall} filled
  polygon top "10% 38%, 50% 5%, 90% 38%", red filled
  square door at 50% 80%, size 16% by 30%, orange filled
end
house a blue, at left               (then draw a, move a to right, rotate a 20 and so on, like any shape)
color a.top green   rotate a.door 10    move a.door to 30% 80%    resize a.door to 20%    dim a.top to 0.3
Inside define, places and sizes are shares of the object's own box, x from the left and y from the top.
Parts can be flat shapes, line from 10% 10% to 90% 10%, text "Hi", icon "sun", and repeat.
With cube, sphere, cylinder, cone or pyramid it becomes a 3D model. Use numbers with z up: cube body at 0 0 1, size 1 1 2
let r = 3           (then {r} or {r * 2} in the lines below it)
let f(x) = x^2 + 1  (your own function; then f(x), 2f(x - 1) and so on work in every formula below it, and {f(3)} is its value)

IN A FORMULA
+ - * / ^ ( ) pi e, and sin cos tan sec csc cot sqrt cbrt abs exp ln log asin acos atan arcsin arccos arctan sinh cosh tanh floor ceil round sign min max mod
log has base 10 and ln is the natural one. Angles are in radians. min(x, 2), max(x, 2) and mod(x, 3) take two numbers.

INSIDE A SPACE
move k to 1 -2      move s to 0 0 1             move s along h   (h is a path in the same space)
rotate k 45         rotate k 90 around x        (around x, y or z; z when you don't say)
spin, resize, color, turn into, flash and labels work as usual. Use view and orbit on the space, not on what is in it.
dim f to 40%        (makes a surface or shape see-through, to show what is behind or inside it)

INSIDE AN EQUATION
When an equation turns into another, the parts they share travel to their new places. So solve step by step, one turn per step.
frac(top, bottom)   sqrt(x)   x^2   x^(n+1)   x_1   pi theta alpha delta sum   * for ×
LaTeX has fractions, roots, powers, Greek letters, \int, \sum, \lim, \vec, \left( \right), and matrices: \begin{pmatrix} 1 & 2 \\ 3 & 4 \end{pmatrix}
Use one way or the other inside one equation, never both.
For chemistry: 2H_2 + O_2 -> 2H_2O
Use equation for formulas and text for sentences.
Use bars to compare amounts, numberline for adding and negative numbers, dots for counting and multiplying.
Zoom out before showing something new in another place. Captions stay put while the camera moves, but text at top does not.
Use color to connect things that belong together. Keep something to look at on screen until the end.
Never make up data. If numbers are rough or invented, say so on screen.

RULES
Let Ersa place things by itself. Use exact places only when the position is the point, and then for everything in that scene.
Give every thing its own short name. Make a thing before using it.
Text next to a shape follows that shape when it moves.
Fade old text before showing new text in the same place.
In the middle at once: up to 3 shapes at size 1, or 4 at size 0.6.
The same script must work in wide and tall videos, so prefer above, below and inside for labels.
Keep shapes at size 1.2 or smaller when there is text at top or bottom.
Put each say line just before the animation it talks about, and put the fade of the old scene after the next say line, so the screen is never empty. Keep it under 120 characters.
With say lines, keep shapes at size 1 or smaller, because captions use the bottom of the screen.
Keep each text under 40 characters. Lines starting with # are notes.
```
