from manim import *
import numpy as np


class Main(Scene):
    def construct(self):
        title = Text("How to complete the square", font_size=40).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Picture scale: x = 4, so the x side is 2.4 on screen and the 3 side is 1.8 on screen.
        O = np.array([-5.0, 0.0, 0.0])
        X = 2.4
        T = 1.8

        # Step 1: the square x^2
        sq_x = Square(side_length=X, color=BLUE, fill_opacity=0.6).move_to(O + np.array([X / 2, X / 2, 0.0]))
        lbl_x2 = Text("x²", font_size=32).move_to(sq_x.get_center())
        cap1 = Text("Start with x² + 6x", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(sq_x), FadeIn(lbl_x2))
        self.play(FadeIn(cap1))
        self.wait(1)

        # Step 2: two strips of 3x each make 6x
        strip_a = Rectangle(width=T, height=X, color=TEAL, fill_opacity=0.6).move_to(
            O + np.array([X + T / 2, X / 2, 0.0]))
        strip_b = Rectangle(width=X, height=T, color=TEAL, fill_opacity=0.6).move_to(
            O + np.array([X / 2, -T / 2, 0.0]))
        lbl_a = Text("3x", font_size=28).move_to(strip_a.get_center())
        lbl_b = Text("3x", font_size=28).move_to(strip_b.get_center())
        cap2 = Text("Two strips of 3x make the 6x", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap1))
        self.play(FadeIn(strip_a), FadeIn(strip_b), FadeIn(lbl_a), FadeIn(lbl_b))
        self.play(FadeIn(cap2))
        self.wait(1)

        # Step 3: the corner is missing a 3 x 3 square
        corner_outline = Square(side_length=T, color=YELLOW, stroke_width=3).move_to(
            O + np.array([X + T / 2, -T / 2, 0.0]))
        corner_q = Text("?", font_size=32, color=YELLOW).move_to(corner_outline.get_center())
        cap3 = Text("The corner is missing: a 3 × 3 square", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap2))
        self.play(FadeIn(corner_outline), FadeIn(corner_q))
        self.play(FadeIn(cap3))
        self.wait(1)

        # Step 4: adding 9 completes the square of side x + 3
        corner_fill = Square(side_length=T, color=YELLOW, fill_opacity=0.8).move_to(corner_outline.get_center())
        lbl_9 = Text("9", font_size=32).move_to(corner_outline.get_center())
        big = Square(side_length=X + T, color=WHITE).move_to(
            O + np.array([(X + T) / 2, (X - T) / 2, 0.0]))
        cap4 = Text("Adding 9 completes a square of side x + 3", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap3))
        self.play(FadeOut(corner_q), FadeIn(corner_fill), FadeIn(lbl_9), FadeIn(big))
        self.play(FadeIn(cap4))
        self.wait(1)

        eq1 = Text("x² + 6x + 9", font_size=36).move_to(RIGHT * 3.5 + UP * 1.0)
        eq2 = Text("= (x + 3)²", font_size=36).next_to(eq1, DOWN, buff=0.5)
        self.play(FadeIn(eq1), FadeIn(eq2))
        self.wait(1)

        eq3 = Text("So x² + 6x = (x + 3)² - 9", font_size=30).next_to(eq2, DOWN, buff=0.8)
        self.play(FadeOut(cap4))
        self.play(FadeIn(eq3))
        self.wait(2)

        self.play(
            FadeOut(sq_x), FadeOut(lbl_x2), FadeOut(strip_a), FadeOut(strip_b),
            FadeOut(lbl_a), FadeOut(lbl_b), FadeOut(corner_outline), FadeOut(corner_fill),
            FadeOut(lbl_9), FadeOut(big), FadeOut(eq1), FadeOut(eq2), FadeOut(eq3),
            FadeOut(title),
        )
        self.wait(0.5)
