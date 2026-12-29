# Let a program write the script

An Ersa script is only text, so any program can write one. The program does the calculations, and Ersa makes the animation. Use this when a video needs something that the language doesn't have, such as a simulation of your own. (Pendulums, springs, balls and planets are already [built in](language.md).)

## With Python

[balls.py](examples/balls.py) works out how a ball bounces and prints a script. You need Python, and Ersa on your computer (`npm install -g ersa-motion`).

```sh
python balls.py > balls.scene
ersa check balls.scene
ersa video balls.scene -o balls.mp4
```

The important part is that the numbers go into a `data` block:

```python
print("data d")
print("  time, height")
for t, h in rows:
    print(f"  {t}, {h}")
print("end")
print("graph g from d time height")
print("draw g")
```

You don't have to install anything else to look at the result. Paste the script into the [online editor](https://charfeddinemohamedali.github.io/Ersa/).

## With JavaScript

[primes.mjs](examples/primes.mjs) does the same with JavaScript. In a web page you can skip the file and play the script right away:

```js
import { check, createPlayer } from './src/index.js';

const rows = [0, 1, 2, 3, 4].map(x => `  ${x}, ${x * x}`);
const script = `data d\n  x, y\n${rows.join('\n')}\nend\ngraph g from d x y\ndraw g`;

console.log(check(script).problems); // [] when everything is fine
createPlayer(document.querySelector('canvas'), { script }).play();
```

## Good to know

- A data block can have up to 20,000 rows. A `repeat` can go up to 200 times.
- `check()` and `ersa check` say what is wrong and on which line, so a program can fix its own script.
- Scripts never run code. Only your own program does, on your own computer.
