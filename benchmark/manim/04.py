from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Slope of a curve", font_size=32).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Step 1: the graph of y = x squared
        axes = Axes(
            x_range=[-0.5, 3.5, 1],
            y_range=[-1, 10, 2],
            x_length=7,
            y_length=5,
            axis_config={"include_tip": False},
        ).shift(LEFT * 2.5 + DOWN * 0.3)
        graph = axes.plot(lambda x: x ** 2, x_range=[-0.5, 3.0], color=BLUE)
        self.play(Create(axes), Create(graph))

        # Step 2: a secant line through the point at x = 1 and a second point
        x0 = 1.0
        h = ValueTracker(2.0)
        dot_p = Dot(axes.c2p(x0, x0 ** 2), color=WHITE)
        secant = always_redraw(
            lambda: Line(
                axes.c2p(x0, x0 ** 2),
                axes.c2p(x0 + h.get_value(), (x0 + h.get_value()) ** 2),
                color=YELLOW,
            )
        )
        dot_q = always_redraw(
            lambda: Dot(
                axes.c2p(x0 + h.get_value(), (x0 + h.get_value()) ** 2),
                color=YELLOW,
            )
        )
        lbl1 = Text("Secant line", font_size=28, color=YELLOW).move_to([4.5, 2.0, 0])
        self.play(FadeIn(dot_p), FadeIn(secant), FadeIn(dot_q), Write(lbl1))
        self.wait(1)

        # Step 3: slide the second point toward the first one
        self.play(h.animate.set_value(0.01), run_time=4)
        self.wait(0.5)

        # Step 4: the tangent line touches the curve at x = 1, with slope 2
        self.play(FadeOut(secant), FadeOut(dot_q), FadeOut(lbl1))
        tangent = Line(axes.c2p(0.4, 0.2), axes.c2p(1.6, 1.8), color=YELLOW)
        lbl2 = Text("Tangent: slope at x = 1 is 2", font_size=24, color=YELLOW).move_to([4.5, 2.0, 0])
        self.play(Create(tangent), Write(lbl2))
        self.wait(1)

        # Step 5: the general rule
        self.play(FadeOut(lbl2))
        rule = MathTex(r"\frac{d}{dx}\, x^2 = 2x", font_size=44).move_to([4.5, 0.0, 0])
        self.play(Write(rule))
        self.wait(2)
