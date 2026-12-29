from manim import *


class Main(Scene):
    def construct(self):
        title = Text("What does slope mean?", font_size=40).to_edge(UP)
        self.play(Write(title))

        axes = Axes(x_range=[-1, 5, 1], y_range=[-1, 10, 1], x_length=8, y_length=5.5)
        self.play(Create(axes))

        line = axes.plot(lambda x: 2 * x + 1, x_range=[-0.5, 4.2], color=BLUE)
        line_name = Text("y = 2x + 1", font_size=28, color=BLUE).move_to([-4.0, 2.3, 0])
        self.play(Create(line), FadeIn(line_name))
        self.wait(0.5)

        t = ValueTracker(0)

        def point_at(x):
            return axes.c2p(x, 2 * x + 1)

        dot = always_redraw(lambda: Dot(point_at(t.get_value()), color=YELLOW))
        run = always_redraw(
            lambda: Line(point_at(t.get_value()), axes.c2p(t.get_value() + 1, 2 * t.get_value() + 1), color=GREEN)
        )
        rise = always_redraw(
            lambda: Line(axes.c2p(t.get_value() + 1, 2 * t.get_value() + 1), point_at(t.get_value() + 1), color=ORANGE)
        )
        run_label = always_redraw(lambda: Text("run = 1", font_size=26, color=GREEN).next_to(run, DOWN, buff=0.1))
        rise_label = always_redraw(lambda: Text("rise = 2", font_size=26, color=ORANGE).next_to(rise, RIGHT, buff=0.1))
        self.add(dot, run, rise, run_label, rise_label)

        self.play(t.animate.set_value(3), run_time=6, rate_func=linear)

        formula = Text("slope = rise / run = 2 / 1 = 2", font_size=30).move_to([0, -3.5, 0])
        self.play(Write(formula))
        self.wait(2)
        self.play(FadeOut(formula))

        note = Text("Bigger slope means a steeper line", font_size=30, color=YELLOW).move_to([0, -3.5, 0])
        self.play(FadeIn(note))
        self.wait(2)
