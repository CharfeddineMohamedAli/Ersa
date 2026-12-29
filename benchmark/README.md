# Does AI make fewer mistakes with Ersa than with Manim?

A small test of the claim Ersa was built on. The topics and the scoring were fixed before any script was written.

## Round 2

Planned before any script was written: [20 new topics](round-2/topics.json), Ersa 0.6.1, and the same model, briefs and scoring. The tool stays frozen until the result is in.

## Round 1, 28 December 2026

**No, not in this test.** Claude Haiku 5.5, one try per script, Ersa 0.6 and Manim Community 0.22.1:

|                 | Ersa         | Manim        |
| --------------- | ------------ | ------------ |
| Runs            | 16 of 20     | 19 of 20     |
| Text off screen | 0            | 1            |
| Text overlaps   | 0            | 1            |
| **Clean**       | **16 of 20** | **17 of 20** |

The difference is one script, which is too small to say that either is better. Two things do stand out:

- **Ersa had no layout problems.** Manim had two.
- **Ersa's scripts broke more often.** Three of the four failures were the same slip: writing `square r red` instead of `square r, color red`. A line that isn't understood is skipped and the rest still plays, but that counts as a failure here.

Several of the Ersa videos were also plain, with everything in white. The score doesn't show that.

Ersa has since been changed to accept a color on its own and to color things by default. **Scoring these same scripts again would not be a fair result,** because the changes were made after seeing them. The next round needs new topics.

<details><summary>Every topic</summary>

| Topic                                                     | Ersa         | Manim          |
| --------------------------------------------------------- | ------------ | -------------- |
| The Pythagorean theorem                                   | clean        | clean          |
| Why the angles of a triangle add up to 180 degrees        | clean        | does not run   |
| Solving 3x - 5 = 10 step by step                          | clean        | clean          |
| What the derivative of x squared means                    | clean        | clean          |
| How compound interest grows money over time               | clean        | clean          |
| Adding the fractions 1/2 and 1/3                          | clean        | clean          |
| How binary numbers work, using the number 13              | clean        | clean          |
| How binary search finds a number in a sorted list         | clean        | clean          |
| How photosynthesis works                                  | clean        | clean          |
| Why we have seasons on Earth                              | clean        | clean          |
| How a rainbow forms                                       | does not run | clean          |
| Newton's second law, force equals mass times acceleration | does not run | clean          |
| How a battery powers a light bulb                         | does not run | clean          |
| The difference between the mean and the median            | clean        | layout problem |
| The chance of rolling a total of 7 with two dice          | clean        | clean          |
| How vaccines train the immune system                      | clean        | clean          |
| How a web page reaches your browser                       | clean        | clean          |
| Supply and demand                                         | does not run | layout problem |
| The water cycle                                           | clean        | clean          |
| What a sine wave has to do with a circle                  | clean        | clean          |

</details>

Details are in [results-ersa.json](results-ersa.json) and [results-manim.json](results-manim.json). Five topics were written in each conversation, so scripts from the same conversation can share a mistake.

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
