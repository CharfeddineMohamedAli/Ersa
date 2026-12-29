from manim import *
import math


class Main(Scene):
    def construct(self):
        title = Text("What a dot product tells you", font_size=36).to_edge(UP)
        self.play(Write(title))

        origin = [-4.0, -1.0, 0]
        th = ValueTracker(0)

        a_vec = Arrow(origin, [origin[0] + 3.0, origin[1], 0], buff=0, color=BLUE)

        def b_end():
            angle = th.get_value()
            return [origin[0] + 2.5 * math.cos(angle), origin[1] + 2.5 * math.sin(angle), 0]

        b_vec = always_redraw(lambda: Arrow(origin, b_end(), buff=0, color=ORANGE))
        arc = always_redraw(
            lambda: Arc(radius=0.7, start_angle=0, angle=max(th.get_value(), 0.01),
                        arc_center=origin, color=YELLOW)
        )

        def readout_text():
            value = 7.5 * math.cos(th.get_value())
            if abs(value) < 0.05:
                value = 0.0
            return Text("a dot b = " + f"{value:.1f}", font_size=34, color=YELLOW).move_to([3.5, 0.3, 0])

        readout = always_redraw(readout_text)
        legend = Text("Blue = a (length 3)\nOrange = b (length 2.5)", font_size=26).move_to([3.5, 2.0, 0])

        self.play(Create(a_vec), FadeIn(legend))
        self.add(b_vec, arc, readout)

        formula = Text("a dot b = |a| |b| cos(angle)", font_size=30).move_to([0, -3.5, 0])
        self.play(Write(formula))
        self.wait(1.5)
        self.play(FadeOut(formula))

        stage = Text("Same direction: positive", font_size=30, color=GREEN).move_to([0, -3.5, 0])
        self.play(FadeIn(stage))
        self.wait(1.5)
        self.play(FadeOut(stage))

        self.play(th.animate.set_value(math.pi / 2), run_time=2, rate_func=linear)
        stage = Text("Right angle: zero", font_size=30).move_to([0, -3.5, 0])
        self.play(FadeIn(stage))
        self.wait(1.5)
        self.play(FadeOut(stage))

        self.play(th.animate.set_value(math.pi), run_time=2, rate_func=linear)
        stage = Text("Opposite: negative", font_size=30, color=RED).move_to([0, -3.5, 0])
        self.play(FadeIn(stage))
        self.wait(1.5)
        self.play(FadeOut(stage))

        final = Text("Sign: do they point together?", font_size=30).move_to([0, -3.5, 0])
        self.play(FadeIn(final))
        self.wait(2)
