from manim import *

NUMBERS = [1, 3, 5, 7, 9, 11, 13, 15, 17]
GAP = 1.1


def X(i):
    return (i - 4) * GAP


def note(text):
    return Text(text, font_size=26).move_to([0, -3.4, 0])


def pointer(i):
    x = X(i)
    return Arrow(start=[x, -1.7, 0], end=[x, -0.6, 0], buff=0, color=YELLOW)


class Main(Scene):
    def construct(self):
        title = Text("Binary search: find 11", font_size=40).move_to([0, 3.4, 0])
        self.play(Write(title))

        boxes = [Square(side_length=1.0, color=WHITE).move_to([X(i), 0, 0]) for i in range(9)]
        texts = [Text(str(n), font_size=28).move_to([X(i), 0, 0]) for i, n in enumerate(NUMBERS)]
        self.play(*[Create(b) for b in boxes], *[FadeIn(t) for t in texts])

        arrow = pointer(4)
        cap = note("Sorted list. Find 11. Start with the whole list.")
        self.play(Write(cap), GrowArrow(arrow))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Middle is 9. Since 9 < 11, look right.")
        self.play(FadeIn(cap))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Throw away 9 and everything to its left.")
        self.play(FadeIn(cap), *[boxes[i].animate.set_fill(GRAY, opacity=0.5) for i in range(5)])
        self.wait(1.5)

        self.play(FadeOut(cap))
        arrow_new = pointer(6)
        cap = note("Middle is 13. Since 13 > 11, look left.")
        self.play(ReplacementTransform(arrow, arrow_new), FadeIn(cap))
        arrow = arrow_new
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Throw away 13 and everything to its right.")
        self.play(FadeIn(cap), *[boxes[i].animate.set_fill(GRAY, opacity=0.5) for i in range(6, 9)])
        self.wait(1.5)

        self.play(FadeOut(cap))
        arrow_new = pointer(5)
        cap = note("Middle is 11. Found it after 3 checks.")
        self.play(
            ReplacementTransform(arrow, arrow_new),
            FadeIn(cap),
            boxes[5].animate.set_fill(GREEN, opacity=0.8),
        )
        self.wait(2)
