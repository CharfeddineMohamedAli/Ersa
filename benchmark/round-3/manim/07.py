from manim import *


class Main(Scene):
    def construct(self):
        title = Text("What is a percent?", font_size=40).to_edge(UP, buff=0.4)
        self.play(Write(title))
        meaning = Text("percent = out of 100", font_size=30, color=YELLOW).next_to(title, DOWN, buff=0.3)
        self.play(FadeIn(meaning))
        self.wait(1)

        # Step 1: a grid of 100 small squares
        grid = VGroup(*[Square(side_length=0.4, color=GRAY, stroke_width=2) for _ in range(100)])
        grid.arrange_in_grid(rows=10, cols=10, buff=0)
        grid.move_to(LEFT * 3.5 + DOWN * 0.5)
        self.play(Create(grid, run_time=2))
        self.wait(1)

        # Step 2: shade 25 of the 100 squares
        self.play(grid[:25].animate.set_fill(BLUE, opacity=1))
        eq = Text("25 out of 100 = 25%", font_size=34, color=BLUE).move_to(RIGHT * 3.5 + UP * 1.0)
        self.play(Write(eq))
        self.wait(2)

        # Step 3: use the percent on a bar that stands for 200
        self.play(FadeOut(grid), FadeOut(eq), FadeOut(meaning))
        ask = Text("What is 25% of 200?", font_size=34).move_to(UP * 1.8)
        self.play(Write(ask))

        bar = Rectangle(width=7, height=0.9, color=WHITE).move_to(DOWN * 0.3)
        whole = Text("200 total", font_size=30).next_to(bar, UP, buff=0.3)
        self.play(Create(bar), FadeIn(whole))
        self.wait(1)

        # Step 4: shade 25% of the bar (a quarter of its width)
        part = Rectangle(width=7 * 0.25, height=0.9, fill_color=BLUE, fill_opacity=1, stroke_width=0)
        part.move_to(bar.get_left() + RIGHT * (7 * 0.25 / 2))
        part_label = Text("25% = 50", font_size=30, color=BLUE).next_to(part, DOWN, buff=0.3)
        self.play(FadeIn(part))
        self.play(FadeIn(part_label))
        self.wait(1)

        # Step 5: the answer
        self.play(FadeOut(ask), FadeOut(whole))
        answer = Text("25% of 200 = 50", font_size=36, color=YELLOW).move_to(DOWN * 2.4)
        self.play(FadeIn(answer))
        self.wait(2)
