from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How vaccines train the immune system", font_size=32).to_edge(UP, buff=0.4)
        self.play(Write(title))

        germ = Circle(radius=0.6, color=GREEN, fill_opacity=0.7).shift(LEFT * 4.5 + UP * 0.5)
        immune = Circle(radius=0.9, color=BLUE, fill_opacity=0.5).shift(RIGHT * 3.0 + UP * 0.5)
        immune_label = Text("Immune cell", font_size=22).next_to(immune, DOWN, buff=0.3)
        self.play(FadeIn(germ), FadeIn(immune), FadeIn(immune_label))

        caption = Text("1. A harmless piece of a germ", font_size=26).to_edge(DOWN, buff=0.5)
        piece = Circle(radius=0.2, color=GREEN, fill_opacity=1).move_to(germ.get_center())
        self.play(Write(caption), FadeIn(piece))
        self.play(piece.animate.move_to(immune.get_center()), run_time=1.5)
        self.play(FadeOut(piece))

        caption2 = Text("2. The immune cell learns its shape", font_size=26).to_edge(DOWN, buff=0.5)
        arrow = Arrow(germ.get_right(), immune.get_left(), buff=0.1, color=YELLOW)
        self.play(FadeOut(caption), FadeIn(caption2), GrowArrow(arrow))
        self.play(Indicate(immune, color=BLUE))

        caption3 = Text("3. Memory cells keep the lesson", font_size=26).to_edge(DOWN, buff=0.5)
        memory = VGroup(*[
            Square(side_length=0.35, color=ORANGE, fill_opacity=1).move_to(RIGHT * 5.2 + UP * y)
            for y in (1.8, 0.5, -0.8)
        ])
        memory_label = Text("Memory cells", font_size=22).next_to(memory, UP, buff=0.3)
        self.play(FadeOut(caption2), FadeIn(caption3), FadeOut(arrow), FadeOut(germ))
        self.play(
            LaggedStart(*[FadeIn(sq, shift=LEFT * 0.3) for sq in memory], lag_ratio=0.3),
            FadeIn(memory_label),
        )

        caption4 = Text("4. Real germs meet a fast response", font_size=26).to_edge(DOWN, buff=0.5)
        germ2 = Circle(radius=0.6, color=GREEN, fill_opacity=0.7).shift(LEFT * 4.5 + UP * 0.5)
        self.play(FadeOut(caption3), FadeIn(caption4), FadeIn(germ2))
        self.play(germ2.animate.move_to(immune.get_center()), run_time=1.5)
        self.play(FadeOut(germ2), Flash(immune, color=BLUE), Indicate(memory))
        self.wait(1)
