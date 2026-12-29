from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Inflation", font_size=40).move_to(UP * 3.4)
        self.play(Write(title))

        money = Text("You have $100", font_size=32, color=YELLOW).move_to(UP * 2.3)
        self.play(FadeIn(money))

        goods = VGroup(*[
            Square(side_length=0.7, fill_color=BLUE, fill_opacity=0.9, stroke_width=0)
            for _ in range(10)
        ]).arrange(RIGHT, buff=0.3).move_to(UP * 0.4)
        self.play(LaggedStart(*[FadeIn(g) for g in goods], lag_ratio=0.1))

        caption = Text("Each item costs $10, so $100 buys 10", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("Prices rise 25%: each item now costs $12.50", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption), *[g.animate.scale(1.25) for g in goods], run_time=2)
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("$100 now buys only 8 items", font_size=28).move_to(DOWN * 3)
        self.play(FadeOut(goods[8], goods[9]), FadeIn(caption))
        self.wait(2)
