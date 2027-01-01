# Ersa

**A small language (a DSL) for animated explainers. Write a few readable lines in your browser, and they become a video.**

### [▶ Try it now](https://drosofray.github.io/Ersa/) · [Learn it step by step](https://drosofray.github.io/Ersa/learn/) · [Documentation](https://drosofray.github.io/Ersa/reference/)

![A short animation: twelve pendulums that start together and end in chaos, a rocket flying over a 3D surface, an equation being solved, and three robots turning](docs/demo.gif)

Every picture here was made with Ersa. The [scripts are short](docs/examples/video).

**If you like it, a ⭐ helps other people find it.** If something doesn't work, [tell us](https://github.com/drosofray/Ersa/issues), because that helps even more.

- **For teachers, students and creators.** Pick a topic, change a word, then save a video or a web page, or share a link that anyone can open and change. It works on a phone too.
- **You write what happens, not where things go.** Layout, spacing and timing are automatic.
- **One script fits every screen:** wide, tall or square.
- **Mistakes don't stop you.** A line it can't read is skipped, with a note that says how to fix it.
- **Safe to share.** A script can't run code, so you can open one from a stranger.
- **Free and open source,** under the MIT license.

This is a whole script:

```text
text q "What is a square number?" at top
dots d 3 by 3, color blue
equation e "3^2 = 9" below d

show q
say "Three rows of three make a square."
draw d
show e
flash d
```

You don't have to know the exact words. This works too:

```text
draw a red circle on the left
move it to the top
turn it into a blue square
wait 2 seconds
hide it
```

Don't want to write it yourself? The guide to the language fits on [one page](docs/language.md). Paste it into any AI chat with your topic, then paste the answer into the editor.

## Explain math

```text
graph g "x^2 / 2" from -3 to 3, numbers
tangent t on g at -2
draw g and t
turn t into 2 for 3

equation e "\int_0^3 \frac{x^2}{2} \, dx = 4.5" below g
show e
```

- **Equations** in LaTeX or a simpler way of writing. When one turns into another, the parts they share travel to their new places.
- **Braces and boxes** that point at one part of an equation, and follow it when the equation changes.
- **Graphs** with numbered axes, several curves, moving points, tangents, and areas made of bars.
- **Planes** that a matrix can stretch, turn and shear, with vectors, polygons, angles and measured lines that follow, and vector fields.
- **A 3D space** for surfaces, springs, arrows, shapes and model files, solid, shiny or see-through, with light from any side. The camera can circle them, and near things hide far ones.
- **Timing:** start a line with `with` to play it together with the one before, and end it with `for 3` to make it last 3 seconds.

## Choose a look

Write one line at the top, and the whole video changes: `look dark`, `look night`, `look board`, `look light` or `look paper`. The colors change too, so that everything stays easy to read. The editor has a menu for it.

## Explain code

```text
code c python
  for price in prices:
      total = total + price
end
draw c
highlight c 2
```

`turn c into code` changes it, and the lines that stay the same travel to their new places.

## Use your own data

```text
data d "sales.csv"
graph g from d month sales
draw g
turn g into d month costs
```

It makes graphs, bars and tables from a CSV file. `repeat d` goes through the rows, and `if d.sales > 40` chooses what happens. The file stays on your computer. If an AI writes the script, it gets the names of the columns, not the rows.

## Take molecules apart

```text
molecule m "2H2 + O2"
draw m
turn m into "2H2O"
```

The bonds break, and every atom travels to its new molecule. If the two sides don't have the same atoms, Ersa says which ones are missing. `split m` takes molecules apart into atoms, and `join m` puts them back together. It knows about 40 common molecules, by formula or by name.

## Show the world

```text
globe g
draw g
turn g to "Brazil"
color g "Brazil" green
```

The globe has the real countries. It turns to the one you name, and a country with a color shows its name too. The map is from [Natural Earth](https://www.naturalearthdata.com), which is free for everyone. The borders are simplified, and some of them are disputed.

## Let physics do the moving

```text
pendulum p, length 1, angle 40
balls b 12 falling
draw p and b
run p and b for 6
```

Pendulums, chains of springs, balls of any mix of sizes and colors, and planets on ellipses follow the laws of physics. A video looks the same every time you make it.

## Make your own objects

```text
define house wall
  square body at 50% 65%, size 60%, {wall} filled
  polygon top "10% 38%, 50% 5%, 90% 38%", red filled
end

house a blue
draw a
color a.top green
```

An object works like any other shape, and you can change its parts one by one. With cubes, spheres and other solids, it becomes a 3D model.

## Take exact control, if you want it

Ersa places and times everything by itself. When that isn't enough, you can say exactly what should happen:

```text
repeat 5 as i
  circle c{i} at {i * 15}% 50%, size 0.3
  with draw c{i} after {i * 0.1}
end

move c1 by 0% -20% for 3 linear
with move c2 by 0% 20% for 1 bounce after 0.5
with dim c3 to 30%
```

- **Exact places and distances,** as percentages of the picture, so they still work in every format
- **A clock for every object:** when it starts, how long it takes, and how it moves
- **Paths, rotation, groups, repeats** and coloring one part of an equation

Ersa still warns when something with an exact place leaves the picture. It doesn't warn when it covers something else, because that is often the point.

## Move the camera

```text
model r "rocket"
draw r
zoom in on r
orbit r
view r from top
zoom out
```

`zoom in on` works on anything: a label, a corner of a graph or a 3D model. The camera follows what it looks at, and captions stay in place.

## Run it on your computer

You only need this if you want the command line, or an AI that writes straight into the editor. It needs [Node.js](https://nodejs.org) 20.12 or later:

```sh
npm install -g ersa-motion
ersa editor        # runs the editor at http://localhost:5173
```

The package is called `ersa-motion`, and the command is `ersa`.

In the editor you can write a script, watch it, add images and an audio file, and save a video. Recording depends on the browser, and takes as long as the animation.

## Make videos without a browser

Pictures work right away. Videos also need [FFmpeg](https://ffmpeg.org).

```sh
ersa video my-video.scene -o my-video.mp4 --format tall --quality high
ersa frame my-video.scene -o look.png --at 4.5
```

Add `--audio voice.mp3` for sound. Images, 3D models and data files are read from the script's own folder, and files outside it are refused. Run it with `--help` to see every option.

## Put an animation in your slides

**Save as web page** in the editor gives you one HTML file with the animation, its pictures and a player inside. It plays in any browser without the internet, so you can send it to a class or keep it on a USB stick. The command line makes the same file:

```sh
ersa page my-video.scene -o my-video.html
```

HTML slides, such as reveal.js, can show it with `<iframe src="my-video.html" allowfullscreen></iframe>`. PowerPoint and Google Slides can't play web pages, so use a video there. Some phones, such as iPhones, only preview HTML files without playing them. Share a link with those.

The page can't load anything from outside or send anything out.

## Use it from Node

The same functions work from code:

```js
import { renderPage, renderVideo } from 'ersa-motion/node';

await renderVideo({ script, out: 'video.mp4', format: 'square', folder: './pictures' });
const html = await renderPage({ script, folder: './pictures' });
```

## Use it in a page

Install it in your project with `npm install ersa-motion`.

```js
import { createPlayer } from 'ersa-motion';

const player = createPlayer(document.querySelector('canvas'), {
  script: 'circle c\ndraw c\nturn c into square',
  format: 'wide', // or 'tall' or 'square'
  autoplay: true,
});

player.problems; // [{ line, message }]
```

For files, pass `images: { 'photo.png': '/photos/photo.png' }` `models: { 'car.glb': '/models/car.glb' }` or `data: { 'sales.csv': '/data/sales.csv' }`, using the names in the script. 3D models can be GLB, STL or OBJ files.

The player has `play()`, `pause()`, `seek(seconds)`, `load(script)` and `setFormat(name)`. See [examples/player.html](examples/player.html).

The text is drawn in Archivo and STIX Two Text if the page loads them, and in Arial and Times New Roman otherwise. For videos made without a browser, install those fonts or point `--fonts` at a folder that has them.

## Let an AI write the script

You choose how, and none of it is required:

1. **Free, on your own computer.** Install [Ollama](https://ollama.com) and download a model. The editor finds it by itself. There is no key and no account with an AI service, and with a local model nothing leaves your computer. Small models make more mistakes than large ones.
2. **With your own key.** Make a file called `.env` in the folder where you run Ersa, copy [.env.example](.env.example) into it, and add a key for Claude, OpenAI or Gemini, or the address of any server that works like the OpenAI API. The service bills you for what you use. The key stays in the local server: the page can't read it, and git ignores the file.
3. **With any AI chat.** Copy the guide from the editor, paste it into the chat with your topic, and paste the answer back.

The first two also work from the command line:

```sh
ersa ai                                          # what you can use now
ersa write "why the sky is blue" -o sky.scene    # uses Ollama
ersa write "why the sky is blue" -o sky.scene --ai anthropic --model <name>
```

Each script is checked, and the AI gets one chance to fix what the checker finds. For your own agent, there are two more commands:

```sh
ersa guide                  # the text to give the AI
ersa check my-video.scene   # problems in all three formats
ersa storyboard my-video.scene -o board.png   # the whole video as one picture
```

`check` exits with 1 if it finds a problem, so an AI agent can write, check and fix in a loop. It can also look at its work: `storyboard` shows every step in one picture, and `frame` shows one moment. Outside a browser it estimates text widths, so a very tight fit may be judged differently in the editor.

The checker finds script and layout mistakes. It can't tell whether an explanation is true, so check the facts yourself.

## What it is for

Ersa is for explainers that a person or an AI can write in a minute, in a browser, with a small language made only for animations and without having to place anything by hand. It can't make a kind of animation that nobody has built into it yet. If your video needs its own calculations, a program can [write an Ersa script](docs/programs.md) for you. [ROADMAP.md](ROADMAP.md) lists what is still missing.

How well does AI write it? On the first try, a small model that had only read the guide got [48 of 60 scripts](test/scripts/README.md) clean. The usual problem was a line that Ersa didn't understand, not the layout.

## How the code is arranged

To work on Ersa itself, [CONTRIBUTING.md](CONTRIBUTING.md) says how to start.

| File                      | What it does                                                                                                         |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| `src/engine.js`           | Puts the parts below together                                                                                        |
| `src/language/`           | Reads a script                                                                                                       |
| `src/language/read.js`    | Builds the film, step by step                                                                                        |
| `src/language/line.js`    | Reads one line: names, places, sizes                                                                                 |
| `src/language/make.js`    | Makes things, such as `circle c`                                                                                     |
| `src/language/act.js`     | Does the actions, such as `move` and `turn`                                                                          |
| `src/language/natural.js` | Turns everyday wording into the words of the language                                                                |
| `src/language/repeat.js`  | Repeated lines, and lines that depend on `if`                                                                        |
| `src/language/guide.js`   | The language on one page                                                                                             |
| `src/language/write.js`   | Asks an AI for a script, checks it and has it fixed                                                                  |
| `src/things/`             | What a script can make. Each thing has its own file, such as `globe.js`, that says how it is read, changed and drawn |
| `src/things/index.js`     | The list of all things, and what their files can say                                                                 |
| `src/engine/`             | Places and draws everything                                                                                          |
| `src/engine/layout.js`    | Decides where everything goes, and finds overlaps                                                                    |
| `src/engine/moment.js`    | Works out where everything is at one moment                                                                          |
| `src/engine/render.js`    | Draws that moment                                                                                                    |
| `src/engine/pens.js`      | What several things draw with: icons, pictures, models                                                               |
| `src/engine/equation.js`  | Sets equations and moves their parts                                                                                 |
| `src/engine/player.js`    | Plays a script on a canvas                                                                                           |
| `src/engine/check.js`     | Checks a script without a canvas                                                                                     |
| `src/page/`               | The web page that carries an animation: how it is made, and the player inside it                                     |
| `src/data/`               | Colors, icons, countries, examples and topics                                                                        |
| `node/ai.js`              | Talks to Ollama and the AI services                                                                                  |
| `node/server.js`          | The editor's local server                                                                                            |
| `node/render.js`          | Makes videos and pictures without a browser                                                                          |
| `bin/ersa.js`             | The command line                                                                                                     |
| `index.html`              | The editor's page                                                                                                    |
| `editor/`                 | Its styles and code. `editor.js` starts it, and each part has its own file                                           |
| `theme.css`               | The look that all pages share                                                                                        |
| `pages/`                  | What the lessons and the commands page share                                                                         |
| `learn/`                  | The lessons on the "Learn Ersa" page                                                                                 |
| `reference/`              | The "Every command" page, with an example for each                                                                   |

The editor's AI box needs `ersa editor`, because the local server is what keeps keys private. On an ordinary website, or as a single file, the editor works without it and people copy the guide instead.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). The project is at an early stage, and the language may change before version 1.

## License

[MIT](LICENSE)

The name comes from the Greek spirit of dew, which shows up overnight as if from nothing.
