from manim import *
import math


class Main(Scene):
    def construct(self):
        title = Text("What happens in a solar eclipse?", font_size=40).to_edge(UP, buff=0.4)
        self.play(Write(title))
        self.wait(0.5)

        sun_x, sun_r = -5.2, 1.5
        earth_x, earth_r = 4.8, 1.3
        moon_r = 0.5

        sun = Circle(radius=sun_r, color=YELLOW, fill_color=YELLOW, fill_opacity=1).move_to([sun_x, 0, 0])
        earth = Circle(radius=earth_r, color=BLUE, fill_color=BLUE, fill_opacity=1).move_to([earth_x, 0, 0])
        sun_label = Text("Sun", font_size=28).move_to([sun_x, -2.2, 0])
        earth_label = Text("Earth", font_size=28).move_to([earth_x, -2.2, 0])
        self.play(FadeIn(sun), FadeIn(earth), FadeIn(sun_label), FadeIn(earth_label))
        self.wait(0.5)

        moon = Circle(radius=moon_r, color=GREY_B, fill_color=GREY_B, fill_opacity=1).move_to([0, 2.0, 0])
        moon.set_z_index(2)
        caption = Text("The Moon slides between the Sun and Earth.", font_size=30).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(moon), Write(caption))
        self.play(moon.animate.move_to([0, 0, 0]), run_time=2)
        moon_label = Text("Moon", font_size=28).move_to([0, -1.5, 0])
        self.play(FadeIn(moon_label))
        self.wait(1)
        self.play(FadeOut(caption))

        # Sunlight rays: those behind the Moon stop at it, the rest reach Earth
        ys = [-1.2, -0.8, -0.4, 0.4, 0.8, 1.2]
        rays = VGroup()
        for y in ys:
            x_start = sun_x + math.sqrt(sun_r ** 2 - y ** 2)
            if abs(y) < moon_r:
                x_end = -math.sqrt(moon_r ** 2 - y ** 2)
            else:
                x_end = earth_x - math.sqrt(earth_r ** 2 - y ** 2)
            rays.add(Line([x_start, y, 0], [x_end, y, 0], color=YELLOW, stroke_width=4))

        caption2 = Text("Sunlight reaches Earth, except behind the Moon.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(
            LaggedStart(*[Create(r) for r in rays], lag_ratio=0.15),
            FadeIn(caption2),
            run_time=3,
        )
        self.wait(1)

        # Shadow band behind the Moon, reaching Earth's surface
        edge = earth_x - math.sqrt(earth_r ** 2 - 0.5 ** 2)
        shadow = Polygon(
            [0, 0.5, 0], [edge, 0.5, 0], [edge, -0.5, 0], [0, -0.5, 0],
            fill_color=GREY_D, fill_opacity=0.9, stroke_width=0,
        )
        shadow.set_z_index(1)
        shadow_label = Text("Shadow", font_size=26).move_to([1.8, 0, 0])

        self.play(FadeOut(caption2))
        caption3 = Text("Its shadow falls on a small patch of Earth.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(shadow), FadeIn(shadow_label), FadeIn(caption3))
        self.wait(3)
        self.play(*[FadeOut(m) for m in self.mobjects])
        self.wait(0.5)
