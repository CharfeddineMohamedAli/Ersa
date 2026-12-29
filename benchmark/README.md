# Does AI make fewer mistakes with Ersa than with Manim?

A small test of the claim Ersa was built on. The topics and the scoring were fixed before any script was written.

## The answer so far

**No.** Over three rounds, Claude Haiku 5.5 wrote 48 of 60 clean scripts for Ersa and 56 of 60 for Manim, with one try each.

- **Manim's scripts run more often:** 58 of 60, against 48 of 60. The model has seen countless Manim examples. It learns Ersa from one page.
- **Ersa had no text that overlapped or left the picture** in 60 scripts. Manim had two such scripts. The scoring only measures text. Ersa's own checker found one more slip, in round 3: a circle that runs into the captions (topic 20).
- **Ersa's scripts are shorter:** 491 lines against 1,148 in round 3.
- **When a line is wrong,** Ersa skips it and plays the rest, while Manim stops with an error. Both count as a failure here.

## Round 3, 29 December 2026

[20 new topics](round-3/topics.json) and Ersa 0.10.0, both fixed before any script was written. Same model, briefs and scoring as before, with two additions decided at the same time:

- Blocks of code count as text in both tools, for overlaps and for leaving the picture.
- Scripts that aren't clean get a second try. The model sees what the scoring found, once, and sends the whole script again. This is a separate score.

|                          | Ersa         | Manim        |
| ------------------------ | ------------ | ------------ |
| Runs                     | 17 of 20     | 20 of 20     |
| Text off screen          | 0            | 0            |
| Text overlaps            | 0            | 0            |
| **Clean, first try**     | **17 of 20** | **20 of 20** |
| Clean, with a second try | 20 of 20     | not needed   |

Ersa's three failures were: showing a text one line before making it, a circle in black (Ersa had no black), and a point on a plane (Ersa only allowed points on graphs, paths and spaces). With the messages from the checker, the model fixed all three in one go.

A version of Ersa after 0.10.0 accepts all of these. As before, scoring these scripts again would not be a fair result.

<details><summary>Every topic, first try</summary>

| Topic                                               | Ersa         | Manim |
| --------------------------------------------------- | ------------ | ----- |
| Why any number to the power of zero is one          | does not run | clean |
| What the slope of a line means                      | clean        | clean |
| How to find the roots of x^2 - 5x + 6               | clean        | clean |
| How the sum of the first n numbers gets its formula | clean        | clean |
| What a dot product tells you about two vectors      | clean        | clean |
| What pi is                                          | clean        | clean |
| How percentages work                                | clean        | clean |
| What a for loop does in Python                      | clean        | clean |
| How recursion works, using a factorial              | clean        | clean |
| How a hash table finds things quickly               | clean        | clean |
| Why ships float                                     | clean        | clean |
| What happens in a solar eclipse                     | does not run | clean |
| How a magnet's field looks around it                | clean        | clean |
| How a lens focuses light                            | does not run | clean |
| Why ice floats on water                             | clean        | clean |
| How DNA stores information                          | clean        | clean |
| How a neuron sends a signal                         | clean        | clean |
| How interest on a loan works                        | clean        | clean |
| What correlation does and doesn't tell you          | clean        | clean |
| How a plant grows from a seed                       | clean        | clean |

</details>

Details are in [results-ersa.json](round-3/results-ersa.json), [results-manim.json](round-3/results-manim.json) and [results-ersa-second.json](round-3/results-ersa-second.json).

## Round 2, 28 December 2026

[20 new topics](round-2/topics.json) and Ersa 0.6.1, both fixed before any script was written. Same model, briefs and scoring as round 1.

|                 | Ersa         | Manim        |
| --------------- | ------------ | ------------ |
| Runs            | 15 of 20     | 19 of 20     |
| Text off screen | 0            | 0            |
| Text overlaps   | 0            | 0            |
| **Clean**       | **15 of 20** | **19 of 20** |

Accepting bare colors after round 1 worked, as that slip no longer breaks anything. Other slips took its place: changing a thing before it was shown (two scripts), giving a position while drawing (two), and a size below the limit (one).

Ersa 0.6.2 accepts all of these. As before, scoring these scripts again would not be a fair result.

<details><summary>Every topic</summary>

| Topic                                                     | Ersa         | Manim        |
| --------------------------------------------------------- | ------------ | ------------ |
| Why the area of a circle is pi times the radius squared   | clean        | clean        |
| What a prime number is                                    | clean        | clean        |
| How to complete the square                                | clean        | clean        |
| What an integral means                                    | does not run | clean        |
| How a 2 by 2 matrix rotates a vector                      | clean        | clean        |
| Why multiplying two negative numbers gives a positive one | does not run | clean        |
| What a logarithm is                                       | clean        | clean        |
| How bubble sort works                                     | clean        | clean        |
| How a stack differs from a queue                          | clean        | clean        |
| Why the Moon has phases                                   | does not run | does not run |
| Why the sky is blue                                       | does not run | clean        |
| How the heart pumps blood                                 | clean        | clean        |
| How sound travels through air                             | clean        | clean        |
| What an atom is made of                                   | does not run | clean        |
| The difference between speed and acceleration             | clean        | clean        |
| How a lever makes lifting easier                          | clean        | clean        |
| How inflation changes what money can buy                  | clean        | clean        |
| How a password is kept safe with hashing                  | clean        | clean        |
| How a food chain works                                    | clean        | clean        |
| What standard deviation measures                          | clean        | clean        |

</details>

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
