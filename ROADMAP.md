# Roadmap

Ersa aims to cover what most explainer videos need, with scripts an AI gets right. It doesn't aim to copy all of Manim.

## Works now

- LaTeX and plain equations, with parts that travel from one step to the next
- Graphs with numbered axes, extra curves, points, tangents, areas and bars
- Matrices applied to a plane with vectors
- Shapes, arrows, tables, counters, bar charts, number lines, dots, icons and images
- A 3D space with surfaces, paths, points and arrows that hide each other correctly
- Paths that points move along, on graphs, planes and in 3D
- 3D shapes and model files, seen from any side
- A camera that zooms, pans and orbits
- Exact places, distances, rotation and paths, with a separate clock and easing for every object
- Groups, repeated lines and coloring part of an equation
- Narration with captions, tall, wide and square video, and export with or without a browser

## Next

1. **Solids and models inside a 3D space,** see-through surfaces and numbers on 3D axes
2. **Vector fields**
3. **Pointing at parts of an equation** with arrows and braces
4. **Code blocks** with highlighted lines
5. **Geometry:** angles, line segments with lengths, polygons with any number of sides
6. **A spoken voice in the video,** from a free local voice or a service with your own key
7. **More LaTeX:** the commands people report as missing

## Left out on purpose

- Having to give positions. You can, but no script needs them.
- Running code from a script, so that scripts from other people are safe to open

## Still to be proven

Ersa was made because AI often gets Manim wrong. So far, [our test](benchmark/README.md) doesn't support that: a small model wrote 31 of 40 clean scripts for Ersa, and 36 of 40 for Manim. Ersa had no layout problems, but more lines that weren't understood. Each round has made the language more forgiving. The next ones need new topics, more models, and a second try for both tools after they see their errors.
