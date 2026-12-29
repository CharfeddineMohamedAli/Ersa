from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Standard deviation", font_size=40).move_to(UP * 3.4)
        self.play(Write(title))

        axis = NumberLine(x_range=[0, 10, 1], length=11, include_numbers=False, include_tip=False)
        axis.move_to(DOWN * 1.0)
        labels = VGroup(*[
            Text(str(v), font_size=22).next_to(axis.n2p(v), DOWN, buff=0.15)
            for v in range(11)
        ])

        caption = Text("Eight values with a mean of 5", font_size=28).move_to(DOWN * 3)
        self.play(Create(axis), FadeIn(labels), FadeIn(caption))
        self.wait(1)

        data = [2, 4, 4, 4, 5, 5, 7, 9]
        dots = VGroup()
        for i, v in enumerate(data):
            k = data[:i].count(v)
            dots.add(Dot(axis.n2p(v) + UP * (0.35 + 0.4 * k), radius=0.12, color=BLUE))
        self.play(LaggedStart(*[FadeIn(d) for d in dots], lag_ratio=0.1))

        mean_line = DashedLine(axis.n2p(5), axis.n2p(5) + UP * 2.6, color=YELLOW)
        mean_label = Text("Mean = 5", font_size=28, color=YELLOW).move_to(axis.n2p(5) + UP * 2.9)
        self.play(Create(mean_line), FadeIn(mean_label))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Values spread out from the mean", font_size=28).move_to(DOWN * 3)
        spread = DoubleArrow(axis.n2p(3) + DOWN * 1.2, axis.n2p(7) + DOWN * 1.2, buff=0, color=GREEN)
        self.play(GrowFromCenter(spread), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("SD = 2: a typical distance from the mean", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))
        self.wait(2)
