from manim import *


class Main(Scene):
    def construct(self):
        title = Text("factorial(n) = n × factorial(n-1)", font_size=36).to_edge(UP, buff=0.4)
        self.play(Write(title))

        # Step 1: three nested calls, drawn as boxes in a row
        names = ["factorial(3)", "factorial(2)", "factorial(1)"]
        cells = []
        for name in names:
            rect = Rectangle(width=3.6, height=1.3, color=BLUE)
            label = Text(name, font_size=28)
            label.move_to(rect.get_center())
            cells.append(VGroup(rect, label))
        row = VGroup(*cells).arrange(RIGHT, buff=0.9)
        row.move_to(UP * 0.6)
        self.play(LaggedStart(*[FadeIn(c) for c in cells], lag_ratio=0.5))
        caption = Text("Each call asks a smaller call for help", font_size=28).move_to(DOWN * 2.4)
        self.play(FadeIn(caption))
        self.wait(1)

        # Step 2: the calls go from left to right
        calls = VGroup(
            *[Arrow(cells[i].get_right(), cells[i + 1].get_left(), buff=0.05, color=WHITE) for i in range(2)]
        )
        self.play(Create(calls))
        self.wait(1)

        # Step 3: the base case stops the calls
        self.play(FadeOut(caption))
        cap2 = Text("Base case: factorial(1) = 1, so no more calls", font_size=28, color=GREEN).move_to(DOWN * 2.4)
        base_label = Text("returns 1", font_size=28, color=GREEN).move_to(cells[2][0].get_center())
        self.play(
            cells[2][0].animate.set_color(GREEN),
            FadeOut(cells[2][1]),
            FadeIn(base_label),
            FadeIn(cap2),
        )
        self.wait(1)

        # Step 4: the value returns to factorial(2), which multiplies by 2
        back1 = Arrow(cells[2].get_bottom() + DOWN * 0.3, cells[1].get_bottom() + DOWN * 0.3, buff=0, color=GREEN)
        self.play(FadeOut(cap2))
        self.play(Create(back1))
        mid_label = Text("2 × 1 = 2", font_size=28, color=GREEN).move_to(cells[1][0].get_center())
        self.play(FadeOut(cells[1][1]), FadeIn(mid_label))
        self.wait(1)

        # Step 5: the value returns to factorial(3), which multiplies by 3
        back2 = Arrow(cells[1].get_bottom() + DOWN * 0.3, cells[0].get_bottom() + DOWN * 0.3, buff=0, color=GREEN)
        self.play(Create(back2))
        final_label = Text("3 × 2 = 6", font_size=28, color=GREEN).move_to(cells[0][0].get_center())
        self.play(FadeOut(cells[0][1]), FadeIn(final_label))
        result = Text("factorial(3) = 3 × 2 × 1 = 6", font_size=32, color=YELLOW).move_to(DOWN * 2.4)
        self.play(FadeIn(result))
        self.wait(2)
