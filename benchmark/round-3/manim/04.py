from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Sum of the first 5 numbers", font_size=36).to_edge(UP)
        self.play(Write(title))

        question = Text("1 + 2 + 3 + 4 + 5 = ?", font_size=32).move_to([0, -3.5, 0])
        self.play(Write(question))

        def cell(r, c, color):
            return Square(side_length=0.6, color=color, fill_opacity=0.8).move_to(
                [(c - 2.5) * 0.6, (2 - r) * 0.6, 0]
            )

        # Row r (counting from the top) gets r + 1 squares, starting at the left.
        triangle = VGroup(*[cell(r, c, BLUE) for r in range(5) for c in range(r + 1)])
        self.play(LaggedStart(*[FadeIn(s) for s in triangle], lag_ratio=0.15))
        self.wait(0.5)

        box = Rectangle(width=3.6, height=3.0, color=WHITE)
        self.play(Create(box))

        # A half-turn of the copy fills the rest of the 5 by 6 box.
        twin = triangle.copy().set_color(GREEN)
        self.play(Rotate(twin, angle=PI, about_point=ORIGIN), run_time=2)
        self.wait(0.5)

        self.play(FadeOut(question))
        counts = Text("5 rows x 6 columns = 30 squares", font_size=30).move_to([0, -3.5, 0])
        self.play(FadeIn(counts))
        self.wait(1.5)
        self.play(FadeOut(counts))

        half = Text("Two triangles = 30, so one = 15", font_size=30).move_to([0, -3.5, 0])
        self.play(FadeIn(half))
        self.wait(1.5)
        self.play(FadeOut(half))

        general = Text("Sum of first n: n(n+1)/2", font_size=30, color=YELLOW).move_to([0, -3.5, 0])
        self.play(FadeIn(general))
        self.wait(2)
