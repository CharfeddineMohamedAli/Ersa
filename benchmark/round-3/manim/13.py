from manim import *
import math


def field_point(t, k):
    # Dipole field line of strength k; magnet axis along x, N pole on the right
    return [k * math.sin(t) ** 2 * math.cos(t), k * math.sin(t) ** 3, 0]


def arrow_at(t, k):
    # Short arrow on the upper loop, pointing along the field (direction of increasing t)
    p0 = field_point(t - 0.01, k)
    p1 = field_point(t + 0.01, k)
    dx, dy = p1[0] - p0[0], p1[1] - p0[1]
    n = math.hypot(dx, dy)
    dx, dy = dx / n, dy / n
    px, py, _ = field_point(t, k)
    start = [px - 0.25 * dx, py - 0.25 * dy, 0]
    end = [px + 0.25 * dx, py + 0.25 * dy, 0]
    return Arrow(start, end, buff=0, color=YELLOW, stroke_width=5)


class Main(Scene):
    def construct(self):
        title = Text("A bar magnet's field", font_size=40).to_edge(UP, buff=0.4)
        self.play(Write(title))
        self.wait(0.5)

        strengths = [0.7, 1.2, 1.8, 2.5]
        lines = VGroup(*[
            ParametricFunction(
                lambda t, k=k: np.array(field_point(t, k)),
                t_range=[0, TAU],
                color=TEAL,
                stroke_width=3,
            )
            for k in strengths
        ])

        south = Rectangle(width=0.8, height=0.7, fill_color=BLUE, fill_opacity=1, stroke_width=0)
        south.move_to([-0.4, 0, 0])
        south.set_z_index(2)
        north = Rectangle(width=0.8, height=0.7, fill_color=RED, fill_opacity=1, stroke_width=0)
        north.move_to([0.4, 0, 0])
        north.set_z_index(2)
        s_label = Text("S", font_size=30)
        s_label.move_to([-0.4, 0, 0])
        s_label.set_z_index(3)
        n_label = Text("N", font_size=30)
        n_label.move_to([0.4, 0, 0])
        n_label.set_z_index(3)

        self.play(FadeIn(south), FadeIn(north), FadeIn(s_label), FadeIn(n_label))
        self.play(LaggedStart(*[Create(l) for l in lines], lag_ratio=0.3), run_time=4)

        caption = Text("Lines leave N, curve around, and enter S.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(caption))
        self.wait(2)
        self.play(FadeOut(caption))

        arrows = VGroup(arrow_at(0.7, 2.5), arrow_at(2.4, 2.5), arrow_at(1.0, 1.8))
        caption2 = Text("Arrows show the way a compass needle points.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(arrows), FadeIn(caption2))
        self.wait(2.5)
        self.play(FadeOut(arrows), FadeOut(caption2))

        caption3 = Text("Lines bunch up near the poles, where the field is strongest.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(caption3))
        self.wait(2.5)
        self.play(*[FadeOut(m) for m in self.mobjects])
        self.wait(0.5)
