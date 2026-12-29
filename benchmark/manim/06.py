from manim import *


def bar(parts, filled, y, width=8.0, height=0.7, color=BLUE):
    group = VGroup()
    cell_w = width / parts
    for i in range(parts):
        cell = Rectangle(width=cell_w, height=height, color=WHITE, stroke_width=2)
        cell.move_to([-width / 2 + cell_w * (i + 0.5), y, 0])
        if i < filled:
            cell.set_fill(color, opacity=0.85)
        group.add(cell)
    return group


def note(text):
    return Text(text, font_size=26).move_to([0, -3.4, 0])


class Main(Scene):
    def construct(self):
        title = Text("Adding 1/2 + 1/3", font_size=40).move_to([0, 3.4, 0])
        self.play(Write(title))

        half = bar(2, 1, 2.0)
        third = bar(3, 1, 0.2)
        half_label = MathTex(r"\frac{1}{2}").next_to(half, LEFT, buff=0.4)
        third_label = MathTex(r"\frac{1}{3}").next_to(third, LEFT, buff=0.4)
        self.play(FadeIn(half), FadeIn(half_label), FadeIn(third), FadeIn(third_label))

        cap = note("Each bar is cut into equal pieces")
        self.play(Write(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("The pieces differ, so we need a common size")
        self.play(FadeIn(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Cut both into sixths: 1/2 = 3/6 and 1/3 = 2/6")
        self.play(FadeIn(cap))
        half6 = bar(6, 3, 2.0)
        third6 = bar(6, 2, 0.2)
        half6_label = MathTex(r"\frac{3}{6}").next_to(half6, LEFT, buff=0.4)
        third6_label = MathTex(r"\frac{2}{6}").next_to(third6, LEFT, buff=0.4)
        self.play(
            ReplacementTransform(half, half6),
            ReplacementTransform(third, third6),
            ReplacementTransform(half_label, half6_label),
            ReplacementTransform(third_label, third6_label),
        )
        self.wait(1.5)

        self.play(FadeOut(cap))
        total = bar(6, 5, -1.6)
        total_label = MathTex(r"\frac{5}{6}").next_to(total, LEFT, buff=0.4)
        self.play(FadeIn(total), FadeIn(total_label))
        equation = MathTex(r"\frac{3}{6}+\frac{2}{6}=\frac{5}{6}").move_to([0, -2.6, 0])
        self.play(Write(equation))

        cap = note("Now both use sixths, so we add the counts")
        self.play(FadeIn(cap))
        self.wait(2)
