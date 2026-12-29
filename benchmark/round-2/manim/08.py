from manim import *

BASE = -2.8
X0 = -4.5
GAP = 1.8


def slot(i, v):
    return RIGHT * (X0 + GAP * i) + UP * (BASE + 0.25 * v)


def make_bar(v):
    rect = Rectangle(width=1.1, height=0.5 * v, fill_color=BLUE, fill_opacity=1, stroke_width=0)
    label = Text(str(v), font_size=30).move_to(rect)
    return VGroup(rect, label)


class Main(Scene):
    def construct(self):
        title = Text("Bubble sort: swap neighbours that are out of order", font_size=30).to_edge(UP, buff=0.3)
        caption = Text("Compare neighbours, swap if the left one is bigger", font_size=26).to_edge(DOWN, buff=0.4)

        vals = [5, 3, 8, 4, 2]
        bars = [make_bar(v) for v in vals]
        for i, bar in enumerate(bars):
            bar.move_to(slot(i, vals[i]))

        self.play(Write(title), FadeIn(caption))
        self.play(LaggedStart(*[FadeIn(b, shift=UP * 0.3) for b in bars], lag_ratio=0.2))

        n = len(vals)
        for p in range(n - 1):
            for j in range(n - 1 - p):
                self.play(
                    bars[j][0].animate.set_fill(YELLOW),
                    bars[j + 1][0].animate.set_fill(YELLOW),
                    run_time=0.4,
                )
                if vals[j] > vals[j + 1]:
                    vals[j], vals[j + 1] = vals[j + 1], vals[j]
                    bars[j], bars[j + 1] = bars[j + 1], bars[j]
                    self.play(
                        bars[j].animate.move_to(slot(j, vals[j])),
                        bars[j + 1].animate.move_to(slot(j + 1, vals[j + 1])),
                        run_time=0.6,
                    )
                self.play(
                    bars[j][0].animate.set_fill(BLUE),
                    bars[j + 1][0].animate.set_fill(BLUE),
                    run_time=0.3,
                )
            self.play(bars[n - 1 - p][0].animate.set_fill(GREEN), run_time=0.3)
        self.play(bars[0][0].animate.set_fill(GREEN), run_time=0.3)

        done = Text("Sorted: 2, 3, 4, 5, 8", font_size=30).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(caption), FadeIn(done))
        self.wait(2)
