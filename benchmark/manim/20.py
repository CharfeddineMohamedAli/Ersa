from manim import *
import math


class Main(Scene):
    def construct(self):
        title = Text("Sine is the height on a circle", font_size=32).to_edge(UP, buff=0.4)
        self.play(Write(title))

        center = LEFT * 3.5 + DOWN * 0.3
        circle = Circle(radius=1, color=WHITE).move_to(center)
        axis = DashedLine(center + LEFT * 1.3, center + RIGHT * 1.3, color=GRAY)
        axes = Axes(
            x_range=[0, 6.5, 1], y_range=[-1.5, 1.5, 1],
            x_length=6.5, y_length=3, axis_config={"include_tip": False},
        ).shift(RIGHT * 2.2 + DOWN * 0.3)
        x_label = Text("angle", font_size=22).next_to(axes.x_axis, DOWN, buff=0.2)
        y_label = Text("height", font_size=22).next_to(axes.y_axis, UP, buff=0.2)
        self.play(Create(circle), Create(axis), Create(axes), FadeIn(x_label), FadeIn(y_label))

        tracker = ValueTracker(0)

        def point_at(t):
            return center + math.cos(t) * RIGHT + math.sin(t) * UP

        dot = always_redraw(lambda: Dot(point_at(tracker.get_value()), color=YELLOW))
        spoke = always_redraw(lambda: Line(center, point_at(tracker.get_value()), color=YELLOW))
        drop = always_redraw(
            lambda: Line(point_at(tracker.get_value()), center + math.cos(tracker.get_value()) * RIGHT, color=GREEN)
        )
        wave_dot = always_redraw(
            lambda: Dot(axes.c2p(tracker.get_value(), math.sin(tracker.get_value())), color=YELLOW)
        )

        def wave():
            t_end = max(tracker.get_value(), 0.01)
            xs = [t_end * i / 80 for i in range(81)]
            return VMobject(color=YELLOW).set_points_as_corners([axes.c2p(x, math.sin(x)) for x in xs])

        curve = always_redraw(wave)
        self.add(spoke, drop, dot, wave_dot, curve)

        # Step 1: the point moves around the circle
        caption = Text("1. A point moves around a unit circle", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption))
        self.play(tracker.animate.set_value(PI), run_time=4, rate_func=linear)

        # Step 2: its height traces a sine wave
        caption2 = Text("2. Its height traces a sine wave", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(
            FadeOut(caption), FadeIn(caption2),
            tracker.animate.set_value(2 * PI), run_time=4, rate_func=linear,
        )

        # Step 3: the sine is the height of the point
        caption3 = Text("3. Sine equals the height of the point", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(caption2), FadeIn(caption3))
        self.wait(2)
