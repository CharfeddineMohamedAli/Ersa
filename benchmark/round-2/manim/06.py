from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Why negative times negative is positive", font_size=32).to_edge(UP, buff=0.4)
        self.play(Write(title))

        rows = VGroup(
            Text("3 x (-2) = -6", font_size=32),
            Text("2 x (-2) = -4", font_size=32),
            Text("1 x (-2) = -2", font_size=32),
            Text("0 x (-2) = 0", font_size=32),
            Text("(-1) x (-2) = 2", font_size=32),
        ).arrange(DOWN, aligned_edge=LEFT, buff=0.35).move_to(LEFT * 3 + DOWN * 0.2)
        self.play(LaggedStart(*[FadeIn(r, shift=RIGHT * 0.3) for r in rows], lag_ratio=0.3))

        top = rows[0].get_y()
        bottom = rows[4].get_y()
        arrow = Arrow(RIGHT * 0.4 + UP * top, RIGHT * 0.4 + UP * bottom, buff=0, color=BLUE)
        label = Text("Each row down: +2", font_size=26).move_to(RIGHT * 2.5 + UP * ((top + bottom) / 2))
        self.play(GrowArrow(arrow), FadeIn(label))
        self.play(rows[4].animate.set_color(YELLOW))
        self.wait(1)

        self.play(FadeOut(rows), FadeOut(arrow), FadeOut(label))
        result = Text("Negative x negative = positive", font_size=40, color=YELLOW)
        self.play(FadeIn(result))
        self.wait(2)
