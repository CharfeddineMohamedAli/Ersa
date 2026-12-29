from manim import *


class Main(Scene):
    def construct(self):
        title = Text("What is a prime number?", font_size=40).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Step 1: the definition
        definition = Text(
            "A whole number above 1 that only divides\nby 1 and by itself",
            font_size=28,
        ).next_to(title, DOWN, buff=0.6)
        self.play(FadeIn(definition))
        self.wait(2)
        self.play(FadeOut(definition))

        # Step 2: 7 dots fit only one rectangle (1 x 7), so 7 is prime
        row7 = VGroup(*[Dot(radius=0.15, color=YELLOW) for _ in range(7)])
        row7.arrange(RIGHT, buff=0.35).move_to(LEFT * 3.5 + UP * 0.4)
        cap1 = Text("7 dots fit only one rectangle, 1 × 7, so 7 is prime", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeIn(row7), FadeIn(cap1))
        self.wait(1.5)

        # Step 3: 6 dots also fit a 2 x 3 rectangle, so 6 is not prime
        row6 = VGroup(*[Dot(radius=0.15, color=TEAL) for _ in range(6)])
        row6.arrange(RIGHT, buff=0.35).move_to(LEFT * 3.5 + UP * 0.4)
        grid6 = row6.copy().arrange_in_grid(rows=2, cols=3, buff=0.35).move_to(LEFT * 3.5 + UP * 0.4)
        cap2 = Text("6 dots also fit a 2 × 3 rectangle, so 6 is not prime", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(row7), FadeOut(cap1))
        self.play(FadeIn(row6), FadeIn(cap2))
        self.wait(1)
        self.play(Transform(row6, grid6), run_time=2)
        self.wait(2)

        # Step 4: the list of primes
        self.play(FadeOut(row6), FadeOut(cap2))
        primes = Text("2, 3, 5, 7, 11, 13, 17, 19, ...", font_size=36, color=YELLOW).move_to(UP * 0.4)
        note = Text("1 is not prime. 2 is the only even prime.", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeIn(primes))
        self.play(FadeIn(note))
        self.wait(2)

        self.play(FadeOut(primes), FadeOut(note), FadeOut(title))
        self.wait(0.5)
