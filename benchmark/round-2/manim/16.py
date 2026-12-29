from manim import *


class Main(Scene):
    def construct(self):
        fp = DOWN * 0.8  # pivot point, the top of the triangle

        title = Text("A lever", font_size=40).move_to(UP * 3.4)
        self.play(Write(title))

        caption = Text("A heavy load sits near the pivot", font_size=28).move_to(DOWN * 3)

        pivot = Triangle(fill_color=GREY_C, fill_opacity=1, stroke_width=0)
        pivot.set_height(1.0).move_to(fp + DOWN * 0.5)
        ground = Line(LEFT * 4 + DOWN * 1.8, RIGHT * 4 + DOWN * 1.8, color=GREY)
        bar = Rectangle(width=7, height=0.15, fill_color=WHITE, fill_opacity=1, stroke_width=0).move_to(fp)
        load = Square(side_length=1.0, fill_color=RED, fill_opacity=1, stroke_width=0)
        load.next_to(bar, UP, buff=0).shift(LEFT * 1.5)
        effort = Arrow(RIGHT * 3.5 + UP * 0.5, RIGHT * 3.5 + DOWN * 0.7, color=BLUE, buff=0)
        lever = VGroup(bar, load, effort)

        self.play(FadeIn(pivot), FadeIn(ground), FadeIn(bar), FadeIn(load), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Push down on the long arm", font_size=28).move_to(DOWN * 3)
        self.play(GrowArrow(effort), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("The long arm moves far, the load rises a little", font_size=26).move_to(DOWN * 3)
        self.play(Rotate(lever, angle=-0.2, about_point=fp), FadeIn(caption), run_time=2)
        self.wait(1)

        self.play(FadeOut(caption))
        final = Text("Effort × long arm = load × short arm", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(final))
        self.wait(2)
