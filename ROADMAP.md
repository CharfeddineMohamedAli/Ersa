# Roadmap

Ersa aims to cover what most explainer videos need, with scripts an AI gets right. It doesn't aim to copy all of Manim.

## Works now

- LaTeX and plain equations, with parts that travel from one step to the next
- Graphs with numbered axes, extra curves, points, tangents, areas and bars
- Matrices applied to a plane with vectors, polygons, angles and measured lines
- Vector fields, as arrows or moving streams
- Braces and boxes that point at one part of an equation
- Code blocks with colors, highlighted lines and changes
- Objects that a script defines itself, flat or 3D, with inputs and parts that move on their own
- Shapes, arrows, tables, counters, bar charts, number lines, dots, icons and images
- A 3D space with numbered axes, where surfaces, paths, arrows, shapes and model files hide each other correctly
- See-through surfaces and shapes, and 3D things that follow a path or turn around any axis
- Paths that points move along, on graphs, planes and in 3D
- 3D shapes and model files, seen from any side, with light from any side and a shiny or glowing finish
- A camera that zooms, pans and orbits
- Exact places, distances, rotation and paths, with a separate clock and easing for every object
- Groups, repeated lines and coloring part of an equation
- Graphs, bars and tables from CSV files, and lines that play only when something is true
- Narration with captions, tall, wide and square video, and export with or without a browser

## Next

1. **A spoken voice in the video,** from a free local voice or a service with your own key
2. **More LaTeX:** the commands people report as missing
3. **Shadows and smoother 3D** on slower phones
4. **Ready-made simulations,** such as a pendulum, bouncing balls and orbits
5. **Sharing objects:** a page where people can publish what they made with `define`

## Left out on purpose

- Having to give positions. You can, but no script needs them.
- Running code from a script, so that scripts from other people are safe to open

## Still to be proven

Ersa was made because AI often gets Manim wrong. So far, [our test](benchmark/README.md) doesn't support that: over three rounds, a small model wrote 48 of 60 clean scripts for Ersa on the first try, and 56 of 60 for Manim. Ersa had no text that overlapped or left the picture, but more lines that weren't understood. Each round has made the language more forgiving. The next ones need new topics and more models, and people should judge which videos explain better.
