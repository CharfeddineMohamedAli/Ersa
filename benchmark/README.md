# Does AI make fewer mistakes with Ersa than with Manim?

A small test of the claim Ersa was built on. The topics and the scoring were fixed before any script was written.

## How it works

- 20 topics, in [topics.json](topics.json). The same model writes each one once for Ersa and once for Manim.
- One try each. The model can't run its code, see the result or fix anything.
- Each side gets a short brief: [brief-ersa.md](brief-ersa.md) (with the Ersa guide, which no model has seen before) and [brief-manim.md](brief-manim.md) (models already know Manim from its many public examples).
- Every script is kept as it was written, including the bad ones.

## What is counted

1. **Runs:** the script plays to the end. For Ersa, that means no line was rejected or ignored.
2. **Off screen:** after any step, a piece of text or an equation is partly outside the picture.
3. **Overlap:** after any step, two pieces of text or equations cover each other by more than 2% of the smaller one.
4. **Clean:** it runs, with nothing off screen and no overlap.

The boxes around text are measured the same way for both. Ersa's own checker is not used for 2 and 3.

## What it doesn't tell you

- Whether the explanation is true, clear or beautiful. Manim videos can look far richer.
- How other models do. Run it with yours, and share the results.
- Anything precise. 20 topics is a small number.
- It was designed by Ersa's makers. Check the scripts and the scoring yourself.

## Run it

```sh
node benchmark/score-ersa.js
pip install manim && python benchmark/score_manim.py
```
