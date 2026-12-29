from math import cos, sin

from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How a rainbow forms", font_size=34).to_edge(UP)
        self.play(FadeIn(title))

        # Step 1: sunlight enters a raindrop
        drop_center = LEFT * 3.0 + DOWN * 0.3
        drop = Circle(radius=1.4, color=BLUE_D, fill_opacity=0.3).move_to(drop_center)
        self.play(Create(drop))

        sun_ray = Line(LEFT * 6.2 + UP * 0.9, LEFT * 4.3 + UP * 0.3, color=WHITE, stroke_width=6)
        sun_text = Text("Sunlight", font_size=24).next_to(sun_ray.get_start(), UP, buff=0.2)
        self.play(Create(sun_ray), FadeIn(sun_text))
        self.wait(0.5)

        # Step 2: the light splits into colors inside the drop
        colors = [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE]
        entry = sun_ray.get_end()
        inner = VGroup()
        for i, col in enumerate(colors):
            a = -0.5 + 0.2 * i
            exit_point = drop_center + 1.4 * (cos(a) * RIGHT + sin(a) * UP)
            inner.add(Line(entry, exit_point, color=col, stroke_width=4))

        cap1 = Text("Light splits into colors inside the drop", font_size=24).to_edge(DOWN)
        self.play(FadeIn(cap1))
        self.play(Create(inner, lag_ratio=0.2))
        self.wait(0.5)

        # Step 3: the colors leave at different angles and form an arc
        self.play(FadeOut(cap1), FadeOut(sun_text), FadeOut(sun_ray), FadeOut(inner), FadeOut(drop))

        center = RIGHT * 3.5 + DOWN * 1.8
        arcs = VGroup(
            *[
                Arc(
                    radius=2.6 - 0.12 * i,
                    start_angle=0,
                    angle=PI,
                    arc_center=center,
                    color=c,
                    stroke_width=10,
                )
                for i, c in enumerate(colors)
            ]
        )
        cap2 = Text("Each color leaves at a different angle", font_size=24).to_edge(DOWN)
        self.play(FadeIn(cap2))
        self.play(Create(arcs, lag_ratio=0.1), run_time=2)

        # Step 4: the full rainbow stays on screen
        self.wait(1)
        self.play(FadeOut(cap2))
        cap3 = Text("Red is on the outside, violet on the inside", font_size=24).to_edge(DOWN)
        self.play(FadeIn(cap3))
        self.wait(2)
