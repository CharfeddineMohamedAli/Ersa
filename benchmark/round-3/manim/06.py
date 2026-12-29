from manim import *


class Main(Scene):
    def construct(self):
        title = Text("What is pi?", font_size=40).to_edge(UP, buff=0.4)
        self.play(Write(title))

        # Step 1: a circle with its diameter across the middle
        circle = Circle(radius=1.5, color=BLUE).move_to(LEFT * 4 + DOWN * 0.5)
        diameter = Line(circle.get_left(), circle.get_right(), color=YELLOW)
        d_label = Text("diameter", font_size=26, color=YELLOW).next_to(circle, UP, buff=0.2)
        self.play(Create(circle), Create(diameter), FadeIn(d_label))
        self.wait(1)

        # Step 2: walk once around the edge (the circumference)
        dot = Dot(circle.get_right(), color=RED)
        c_label = Text("circumference", font_size=26, color=RED).next_to(circle, DOWN, buff=0.2)
        self.play(FadeIn(dot), FadeIn(c_label))
        self.play(MoveAlongPath(dot, circle), run_time=4, rate_func=linear)
        self.wait(1)

        # Step 3: straighten the edge and compare it with the diameter
        self.play(
            FadeOut(circle),
            FadeOut(diameter),
            FadeOut(d_label),
            FadeOut(c_label),
            FadeOut(dot),
        )
        start = LEFT * 6 + DOWN * 0.5
        straight = Line(start, start + RIGHT * 3 * PI, color=RED)

        bars = VGroup()
        for i in range(3):
            left = start + UP * 0.8 + RIGHT * 3 * i
            bars.add(Line(left, left + RIGHT * 3, color=YELLOW, stroke_width=8))
        leftover = Line(
            start + UP * 0.8 + RIGHT * 9,
            start + UP * 0.8 + RIGHT * 3 * PI,
            color=GREEN,
            stroke_width=8,
        )
        note = Text("3 diameters fit, plus a little more", font_size=30).move_to(UP * 1.8)

        self.play(Create(straight))
        self.play(LaggedStart(*[Create(b) for b in bars], lag_ratio=0.5))
        self.play(Create(leftover))
        self.play(Write(note))
        self.wait(2)

        # Step 4: the formula and its value
        self.play(
            FadeOut(straight),
            FadeOut(bars),
            FadeOut(leftover),
            FadeOut(note),
        )
        formula = Text("pi = circumference / diameter", font_size=36).move_to(UP * 1.0)
        value = Text("pi = 3.14159...", font_size=40, color=YELLOW).move_to(DOWN * 0.8)
        self.play(Write(formula))
        self.play(FadeIn(value))
        self.wait(3)
