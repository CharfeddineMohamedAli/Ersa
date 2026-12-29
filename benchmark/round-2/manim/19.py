from manim import *


class Main(Scene):
    def construct(self):
        title = Text("A food chain", font_size=40).move_to(UP * 3.4)
        self.play(Write(title))

        names = ["Sun", "Grass", "Rabbit", "Fox"]
        colors = [YELLOW, GREEN, GREY_B, ORANGE]
        xs = [-5, -1.7, 1.7, 5]

        circles = []
        labels = []
        for name, color, x in zip(names, colors, xs):
            circle = Circle(radius=0.9, fill_color=color, fill_opacity=1, stroke_width=0)
            circle.move_to(RIGHT * x + UP * 0.3)
            circles.append(circle)
            labels.append(Text(name, font_size=26, color=BLACK).move_to(circle))

        self.play(LaggedStart(*[FadeIn(c) for c in circles], lag_ratio=0.2))
        self.play(FadeIn(VGroup(*labels)))

        caption = Text("Arrows show where energy moves", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))

        arrows = [
            Arrow(circles[i].get_right(), circles[i + 1].get_left(), buff=0.1, color=WHITE)
            for i in range(3)
        ]
        self.play(*[Create(a) for a in arrows])
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Energy moves from sun to grass to fox", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))

        energy = Dot(arrows[0].get_start(), radius=0.18, color=YELLOW)
        self.play(FadeIn(energy))
        for a in arrows:
            self.play(energy.animate.move_to(a.get_center()).scale(0.8), run_time=1)
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Each step passes on only about 10% of energy", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))
        self.wait(2)
