import math

from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Why the sky is blue", font_size=36).to_edge(UP, buff=0.4)
        self.play(Write(title))

        sun = Circle(radius=0.45, color=YELLOW, fill_opacity=1).move_to([-5.5, 2.0, 0])
        sun_label = Text("Sunlight", font_size=24, color=YELLOW).next_to(sun, DOWN, buff=0.15)
        self.play(FadeIn(sun), FadeIn(sun_label))

        caption = Text("Sunlight is a mix of all colors", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))

        points = [(-2.5, 0.2), (-1.2, -0.9), (-0.2, 0.9), (1.0, -0.2),
                  (2.2, 1.1), (3.0, -1.6), (-2.2, -2.2), (0.6, -2.3)]
        molecules = VGroup(*[Dot([x, y, 0], radius=0.12, color=GREY_B) for x, y in points])
        self.play(FadeIn(molecules))

        hit = molecules[2].get_center()
        ray = Arrow(sun.get_center(), hit, buff=0.15, color=WHITE, stroke_width=4)
        self.play(GrowArrow(ray))

        self.play(FadeOut(caption))
        caption = Text("Air scatters short blue waves the most", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))

        blue_rays = VGroup(*[
            Arrow(hit, hit + [1.5 * math.cos(a), 1.5 * math.sin(a), 0],
                  buff=0.1, color=BLUE, stroke_width=4)
            for a in [0.5, 0.9, 1.3, 1.7, 2.1]
        ])
        self.play(*[GrowArrow(arrow) for arrow in blue_rays])

        eye = Dot([5.0, 0.0, 0], radius=0.15, color=WHITE)
        eye_label = Text("You", font_size=24).next_to(eye, DOWN, buff=0.15)
        to_eye = Arrow(hit, eye.get_center(), buff=0.1, color=BLUE, stroke_width=4)
        self.play(FadeIn(eye), FadeIn(eye_label), GrowArrow(to_eye))

        self.play(FadeOut(caption))
        caption = Text("Blue light reaches you from all over the sky", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.wait(2)
