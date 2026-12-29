from manim import *


def note(text):
    return Text(text, font_size=26).move_to([0, -3.4, 0])


def set_bit(bits, i, digit):
    new = Text(digit, font_size=44).move_to(bits[i].get_center())
    anim = ReplacementTransform(bits[i], new)
    bits[i] = new
    return anim


class Main(Scene):
    def construct(self):
        title = Text("Binary: writing 13 with 1s and 0s", font_size=36).move_to([0, 3.4, 0])
        self.play(Write(title))

        xs = [-3, -1, 1, 3]
        values = [8, 4, 2, 1]
        boxes = VGroup(*[Square(side_length=1.4, color=WHITE).move_to([x, 0, 0]) for x in xs])
        labels = VGroup(
            *[Text(str(v), font_size=30, color=YELLOW).move_to([x, 1.3, 0]) for x, v in zip(xs, values)]
        )
        bits = [Text("0", font_size=44).move_to([x, 0, 0]) for x in xs]
        self.play(Create(boxes), FadeIn(labels), *[FadeIn(b) for b in bits])

        cap = note("Start with 13. Place values are 8, 4, 2, 1.")
        self.play(Write(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("8 fits into 13: set 1, and 5 is left.")
        self.play(FadeIn(cap), set_bit(bits, 0, "1"))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("4 fits into 5: set 1, and 1 is left.")
        self.play(FadeIn(cap), set_bit(bits, 1, "1"))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("2 does not fit into 1: set 0.")
        self.play(FadeIn(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("1 fits into 1: set 1, and 0 is left.")
        self.play(FadeIn(cap), set_bit(bits, 3, "1"))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("1101 is 8 + 4 + 1 = 13")
        self.play(FadeIn(cap))
        self.wait(2)
