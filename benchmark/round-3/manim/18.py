from manim import *


def caption(msg):
    return Text(msg, font_size=26).to_edge(DOWN, buff=0.4)


def seg(bottom_y, height, color):
    r = Rectangle(
        width=1.6,
        height=height,
        stroke_width=1,
        color=color,
        fill_color=color,
        fill_opacity=0.7,
    )
    r.move_to(LEFT * 3.0 + UP * (bottom_y + height / 2))
    return r


class Main(Scene):
    def construct(self):
        title = Text("How interest on a loan works", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title), run_time=1.5)

        base = -2.5
        principal = seg(base, 2.0, BLUE)        # $1,000 borrowed
        interest1 = seg(base + 2.0, 0.1, ORANGE)   # $50 added in year 1
        interest2 = seg(base + 2.1, 0.105, ORANGE)  # $52.50 added in year 2

        # Step 1: the loan
        cap = caption("You borrow $1,000 at 5% a year.")
        label = Text("Balance: $1,000", font_size=28).next_to(principal, RIGHT, buff=0.3)
        self.play(GrowFromEdge(principal, DOWN), FadeIn(cap), run_time=2)
        self.play(FadeIn(label), run_time=0.8)
        self.wait(2)

        # Step 2: year one interest
        self.play(FadeOut(cap), FadeOut(label), run_time=0.5)
        cap = caption("Year 1: 5% of $1,000 is $50 added.")
        label = Text("Balance: $1,050", font_size=28).next_to(interest1, RIGHT, buff=0.3)
        self.play(GrowFromEdge(interest1, DOWN), FadeIn(cap), run_time=1.5)
        self.play(FadeIn(label), run_time=0.8)
        self.wait(2)

        # Step 3: year two interest is charged on the larger balance
        self.play(FadeOut(cap), FadeOut(label), run_time=0.5)
        cap = caption("Year 2: 5% of $1,050 is $52.50 added.")
        label = Text("Balance: $1,102.50", font_size=28).next_to(interest2, RIGHT, buff=0.3)
        self.play(GrowFromEdge(interest2, DOWN), FadeIn(cap), run_time=1.5)
        self.play(FadeIn(label), run_time=0.8)
        self.wait(2)

        # Step 4: the added interest grows too
        self.play(FadeOut(cap), FadeOut(label), run_time=0.5)
        cap = caption("Unpaid interest is added, so it grows too.")
        self.play(FadeIn(cap), Indicate(interest1), Indicate(interest2), run_time=2)
        self.wait(2)

        self.play(
            FadeOut(cap), FadeOut(principal), FadeOut(interest1),
            FadeOut(interest2), FadeOut(title), run_time=1,
        )
