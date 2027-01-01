/* What people can start from in the editor, by subject. The scripts are short, so that anyone can see what to change.
   A topic with "example" uses the script of that name in examples.js. Every script is tested in wide, tall and square. */
export const TOPICS = [
  {
    subject: 'Physics',
    topics: [
      {
        title: 'What is chaos?',
        script: `# Four pendulums, one degree apart. Change an angle
look night
pendulum a double, blue, angle 120, size 1.5 at 50% 50%
pendulum b double, pink, angle 121, size 1.5 at 50% 50%
pendulum c double, yellow, angle 122, size 1.5 at 50% 50%
pendulum d double, green, angle 123, size 1.5 at 50% 50%
draw a and b and c and d
run a and b and c and d for 14`,
      },
      {
        title: 'Long and short pendulums',
        script: `# Change the lengths. They can go from 0.2 to 2.5 metres
look night
title "Which one swings faster?"
pendulum a, length 0.5, angle 30, blue, left
pendulum b, length 1.5, angle 30, orange, right
show the title
draw a and b

say "The short one swings faster."
run a and b for 8`,
      },
      { title: 'Why do things fall?', example: 'Gravity' },
      { title: 'What is a gas?', example: 'Bouncing balls' },
      { title: 'Two gases mix', example: 'Two gases mix' },
      { title: 'Planets around a sun', example: 'Planets' },
      { title: 'Why is a planet faster near the sun?', example: 'Equal areas' },
      {
        title: 'A weight on a spring',
        script: `# Take "slowing" away, and it never stops
look night
title "Why does it stop?"
spring s, slowing
show the title
draw s

say "Friction takes a little energy from every swing."
run s for 8`,
      },
    ],
  },
  {
    subject: 'Maths',
    topics: [
      {
        title: 'How steep is a curve?',
        script: `# Try "sin(x)" instead of "x^2"
look night
title "How steep is the curve?"
graph g "x^2" from -3 to 3, numbers
tangent t on g at -2
show the title
draw g

say "On the left, the curve goes down."
draw t
say "At the bottom, it is flat."
move t to 0 for 2
say "On the right, it goes up."
move t to 2 for 2`,
      },
      {
        title: 'Solve an equation',
        script: `# Change the numbers and solve your own
look night
title "What is x?"
equation e "2x + 3 = 11"
show the title
draw e

say "Take 3 away from both sides."
turn e into "2x = 11 - 3"
turn e into "2x = 8"
say "Then share both sides by 2."
turn e into "x = 8 / 2"
turn e into "x = 4"
flash e`,
      },
      {
        title: 'What is a fraction?',
        script: `# Color more parts, then change the numbers
look night
title "Three quarters"
square a at 23% 45%, size 0.38, gray
square b at 41% 45%, size 0.38, gray
square c at 59% 45%, size 0.38, gray
square d at 77% 45%, size 0.38, gray
equation e "frac(3, 4)" at 50% 64%
show the title

say "Four equal parts make a whole."
draw a and b and c and d
say "Three of the four are blue."
color a and b and c blue
say "So three quarters are blue."
show e`,
      },
      {
        title: 'Sine and cosine',
        script: `# Try "2sin(x)" or "sin(2x)"
look night
title "Sine and cosine"
graph g "sin(x)" from -pi to pi
show the title

say "This is the sine."
draw g
say "Slide it to the left, and it becomes the cosine."
turn g into "sin(x + pi/4)"
turn g into "cos(x)"`,
      },
      { title: 'Area of a circle', example: 'Circle area' },
      { title: 'Pythagoras', example: 'Right triangle' },
      {
        title: 'Square of a + b + c',
        script: `# A square with sides a + b + c, cut into nine pieces
title "What is (a + b + c)^2 ?"
plane p from -4 to 4, gray, size 0.95 at 50% 44%

polygon aa "-3 3, 0 3, 0 0, -3 0" on p, blue
polygon bb "0 0, 2 0, 2 -2, 0 -2" on p, green
polygon cc "2 -2, 3 -2, 3 -3, 2 -3" on p, orange
polygon ba "0 3, 2 3, 2 0, 0 0" on p, purple
polygon ab "-3 0, 0 0, 0 -2, -3 -2" on p, purple
polygon ca "2 3, 3 3, 3 0, 2 0" on p, pink
polygon ac "-3 -2, 0 -2, 0 -3, -3 -3" on p, pink
polygon cb "2 0, 3 0, 3 -2, 2 -2" on p, yellow
polygon bc "0 -2, 2 -2, 2 -3, 0 -3" on p, yellow

# what is written on them
equation taa "a^2" inside aa, size 0.9
equation tbb "b^2" inside bb, size 0.9
equation tcc "c^2" inside cc, size 0.55
equation tba "ab" inside ba, size 0.9
equation tab "ab" inside ab, size 0.9
equation tca "ac" inside ca, size 0.55
equation tac "ac" inside ac, size 0.55
equation tcb "bc" inside cb, size 0.55
equation tbc "bc" inside bc, size 0.55

# the sides
equation xa "a" above aa, size 0.6
equation xb "b" above ba, size 0.6
equation xc "c" above ca, size 0.6
equation ya "a" left of aa, size 0.6
equation yb "b" left of ab, size 0.6
equation yc "c" left of ac, size 0.6
equation f "a^2+b^2+c^2" at 50% 72%, size 0.8

show the title
show p for 0.1
with dim p to 1% for 0.1
say "Each side is a + b + c."
draw aa and bb and cc and ab and ba and ac and ca and bc and cb
show xa and xb and xc and ya and yb and yc
say "Three pieces are squares."
show taa and tbb and tcc
flash aa and bb and cc
show f
color f "a^2" blue
with color f "b^2" green
with color f "c^2" orange
say "The others come in pairs."
show tba and tab
flash ba and ab
turn f into "a^2+b^2+c^2+2ab"
with color f "2ab" purple
show tca and tac
flash ca and ac
turn f into "a^2+b^2+c^2+2ab+2ac"
with color f "2ac" pink
show tcb and tbc
flash cb and bc
turn f into "a^2+b^2+c^2+2ab+2ac+2bc"
with color f "2bc" yellow
say "Nine pieces, one square."
fade xa and xb and xc and ya and yb and yc
turn aa into "-3.3 3.3, -0.3 3.3, -0.3 0.3, -3.3 0.3"
with turn cc into "2.3 -2.3, 3.3 -2.3, 3.3 -3.3, 2.3 -3.3"
with turn ba into "0 3.3, 2 3.3, 2 0.3, 0 0.3"
with turn ab into "-3.3 0, -0.3 0, -0.3 -2, -3.3 -2"
with turn ca into "2.3 3.3, 3.3 3.3, 3.3 0.3, 2.3 0.3"
with turn ac into "-3.3 -2.3, -0.3 -2.3, -0.3 -3.3, -3.3 -3.3"
with turn cb into "2.3 0, 3.3 0, 3.3 -2, 2.3 -2"
with turn bc into "0 -2.3, 2 -2.3, 2 -3.3, 0 -3.3"
turn aa into "-3 3, 0 3, 0 0, -3 0"
with turn cc into "2 -2, 3 -2, 3 -3, 2 -3"
with turn ba into "0 3, 2 3, 2 0, 0 0"
with turn ab into "-3 0, 0 0, 0 -2, -3 -2"
with turn ca into "2 3, 3 3, 3 0, 2 0"
with turn ac into "-3 -2, 0 -2, 0 -3, -3 -3"
with turn cb into "2 0, 3 0, 3 -2, 2 -2"
with turn bc into "0 -2, 2 -2, 2 -3, 0 -3"
flash f
wait 2`,
      },
      { title: 'Times tables', example: 'Dots' },
      { title: 'Double a cube', example: '3D cube' },
    ],
  },
  {
    subject: 'Chemistry',
    topics: [
      {
        title: 'How water is made',
        script: `# Take a 2 away and see what Ersa says
look night
title "How water is made"
molecule m "2H2 + O2"
equation e "2H_2 + O_2 -> 2H_2O" at bottom
show the title
draw m

say "Two hydrogen molecules and one oxygen molecule."
show e
say "The bonds break, and the atoms find new partners."
turn m into "2H2O"
say "Now there are two water molecules, with the same atoms."
wait 1`,
      },
      {
        title: 'Take a molecule apart',
        script: `# Try "ammonia", "ethanol" or "benzene"
look night
title "Methane"
molecule m "CH4"
show the title
draw m

say "One carbon atom holds four hydrogen atoms."
wait 1
split m
say "Every line between them was a bond."
wait 1
join m`,
      },
      {
        title: 'What happens when gas burns?',
        script: `# Count the atoms before and after
look night
title "Methane burns"
molecule m "CH4 + 2O2"
equation e "CH_4 + 2O_2 -> CO_2 + 2H_2O" at bottom
show the title
draw m
show e

say "The gas needs oxygen from the air."
wait 1
say "It becomes carbon dioxide and water, and gives off heat."
turn m into "CO2 + 2H2O"
wait 1`,
      },
      {
        title: 'What a leaf does with light',
        script: `# Count the atoms. In a real leaf, they take a longer way
look night
title "Photosynthesis"
molecule m "6CO2 + 6H2O"
equation e "6CO_2 + 6H_2O -> C_6H_12O_6 + 6O_2" at bottom
show the title
draw m
show e

say "A leaf takes in carbon dioxide and water."
wait 1
say "With energy from light, they become sugar and oxygen."
turn m into "C6H12O6 + 6O2" for 5
wait 1`,
      },
      {
        title: 'How table salt forms',
        script: `# Now try "2K + Cl2" and "2KCl"
look night
title "How table salt forms"
molecule m "2Na + Cl2"
show the title
draw m

say "Sodium is a soft metal, and chlorine is a poisonous gas."
wait 1
turn m into "2NaCl"
say "Together they make the salt on your table."
wait 1`,
      },
    ],
  },
  {
    subject: 'Nature',
    topics: [
      {
        title: 'What does a plant need?',
        script: `# Add an arrow for the air
look night
title "What a plant needs"
icon plant "leaf"
icon light "sun" at top left, size 0.7
icon water "drop" at bottom left, size 0.7
arrow a from light to plant
arrow b from water to plant
show the title
draw plant

say "Light from the sun."
draw light
draw a
say "Water from the ground."
draw water
draw b
say "With these and air, it makes its own food."
make plant bigger`,
      },
      { title: 'The water cycle', example: 'Water cycle' },
      { title: 'Light from the sun', example: 'Icons' },
    ],
  },
  {
    subject: 'Computers',
    topics: [
      {
        title: 'Sort some numbers',
        script: `# Compare two neighbors, and swap them if they are the wrong way around
look night
title "Sorting 5, 2, 3"
text a "5" at 30% 50%, size 2, blue
text b "2" at 50% 50%, size 2, orange
text c "3" at 70% 50%, size 2, green
show the title
show a and b and c

say "5 is more than 2, so they swap."
move a to 50% 50%
with move b to 30% 50%
say "5 is more than 3, so they swap too."
move a to 70% 50%
with move c to 50% 50%
say "Now they are in order."
flash a and b and c`,
      },
      { title: 'How a loop works', example: 'Code' },
      { title: 'Prime numbers', example: 'Prime numbers' },
    ],
  },
  {
    subject: 'Charts',
    topics: [
      {
        title: 'My own bar chart',
        script: `# Put your own names and numbers here
look night
title "Favorite fruit in our class"
bars b "Apple 7, Banana 5, Mango 9"
show the title
draw b
wait 1
say "We asked again a month later."
turn b into "Apple 8, Banana 9, Mango 4"`,
      },
      { title: 'A line through data', example: 'Data' },
      { title: 'A week of tea', example: 'Bar chart' },
    ],
  },
];
