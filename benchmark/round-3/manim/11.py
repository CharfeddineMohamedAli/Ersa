from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Why do ships float?", font_size=44).to_edge(UP, buff=0.4)
        self.play(Write(title))
        self.wait(0.5)

        # Water surface at y = -1.0, water extends down to y = -3.0
        water = Rectangle(width=9.0, height=2.0, fill_color=BLUE, fill_opacity=0.55, stroke_width=0)
        water.move_to([0, -2.0, 0])

        # Hull: 1.0 tall, floats with 0.4 of its height under the surface
        hull = Rectangle(width=2.6, height=1.0, fill_color=GREY_B, fill_opacity=1, stroke_color=WHITE, stroke_width=3)
        hull.move_to([0, 1.6, 0])

        self.play(FadeIn(water), FadeIn(hull))
        self.wait(0.5)
        self.play(hull.animate.move_to([0, -0.9, 0]), run_time=2)
        self.wait(1)

        weight_arrow = Arrow(start=[1.8, -0.2, 0], end=[1.8, -1.4, 0], buff=0, color=RED, stroke_width=6)
        push_arrow = Arrow(start=[-1.8, -2.4, 0], end=[-1.8, -1.2, 0], buff=0, color=GREEN, stroke_width=6)
        weight_label = Text("Weight", font_size=28).move_to([3.3, -0.8, 0])
        push_label = Text("Push up", font_size=28).move_to([-3.3, -1.8, 0])
        self.play(GrowArrow(weight_arrow), GrowArrow(push_arrow), FadeIn(weight_label), FadeIn(push_label))
        self.wait(1)

        caption = Text("Push up equals weight, so the ship floats.", font_size=30).to_edge(DOWN, buff=0.3)
        self.play(Write(caption))
        self.wait(2.5)
        self.play(FadeOut(caption))

        cargo_caption = Text("More cargo: the ship sinks until the push matches.", font_size=30).to_edge(DOWN, buff=0.3)
        # Lengths double with the load: the displaced water doubles too
        weight_new = Arrow(start=[1.8, -0.2, 0], end=[1.8, -2.6, 0], buff=0, color=RED, stroke_width=6)
        push_new = Arrow(start=[-1.8, -3.0, 0], end=[-1.8, -0.6, 0], buff=0, color=GREEN, stroke_width=6)
        self.play(
            Transform(weight_arrow, weight_new),
            Transform(push_arrow, push_new),
            hull.animate.shift(DOWN * 0.4),
            FadeIn(cargo_caption),
            run_time=2.5,
        )
        self.wait(3)
        self.play(*[FadeOut(m) for m in self.mobjects])
        self.wait(0.5)
