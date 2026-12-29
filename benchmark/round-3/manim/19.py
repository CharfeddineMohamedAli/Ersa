from manim import *


def caption(msg):
    return Text(msg, font_size=26).to_edge(DOWN, buff=0.4)


class Main(Scene):
    def construct(self):
        title = Text("What correlation tells you", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title), run_time=1.5)

        axes = Axes(
            x_range=[0, 10, 2],
            y_range=[0, 10, 2],
            x_length=6,
            y_length=4.5,
            axis_config={"include_tip": False},
        ).move_to(LEFT * 2.5 + DOWN * 0.3)
        xlab = Text("Variable X", font_size=24).next_to(axes, DOWN, buff=0.35)
        ylab = Text("Variable Y", font_size=24).next_to(axes, LEFT, buff=0.3).rotate(PI / 2)

        pts = [(1, 1.5), (2, 2.5), (2, 1.8), (3, 3.2), (4, 3.6), (4, 4.6),
               (5, 4.2), (6, 5.6), (6, 6.3), (7, 6.6), (8, 7.4), (9, 8.2)]
        dots = VGroup(*[Dot(axes.c2p(x, y), radius=0.08, color=BLUE) for x, y in pts])
        trend = DashedLine(axes.c2p(0.5, 1.5), axes.c2p(9.5, 9.0), color=YELLOW)
        strength = Text("Correlation: strong positive", font_size=28).move_to(RIGHT * 3.6 + UP * 1.0)
        note = Text("Correlation is not causation.", font_size=30, color=YELLOW).move_to(RIGHT * 3.6 + DOWN * 0.5)

        # Step 1: each dot is one pair of measurements
        cap = caption("Each dot is one pair of measurements.")
        self.play(Create(axes), FadeIn(xlab), FadeIn(ylab), FadeIn(cap), run_time=1.5)
        self.play(LaggedStart(*[FadeIn(d) for d in dots], lag_ratio=0.15), run_time=3)
        self.wait(1)

        # Step 2: the trend
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("The dots rise together: higher X, higher Y.")
        self.play(Create(trend), FadeIn(cap), run_time=2)
        self.wait(1)

        # Step 3: what r measures
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("Correlation measures only a straight-line pattern.")
        self.play(FadeIn(strength), FadeIn(cap), run_time=2)
        self.wait(2)

        # Step 4: what it does not show
        self.play(FadeOut(cap), FadeOut(strength), run_time=0.5)
        cap = caption("Hidden causes, like heat, can drive both.")
        self.play(FadeIn(note), FadeIn(cap), run_time=2)
        self.wait(2)

        self.play(
            FadeOut(cap), FadeOut(note), FadeOut(trend), FadeOut(dots),
            FadeOut(axes), FadeOut(xlab), FadeOut(ylab), FadeOut(title),
            run_time=1,
        )
