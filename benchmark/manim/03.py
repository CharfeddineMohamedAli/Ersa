from manim import *


def pt(x, y):
    return ORIGIN + RIGHT * x + UP * y


class Main(Scene):
    def construct(self):
        title = Text("Solve 3x - 5 = 10", font_size=32).to_edge(UP, buff=0.3)
        self.play(Write(title))

        eq_pos = pt(0, 1.2)
        note_pos = pt(0, -0.8)

        # Step 1: start with the equation
        eq = MathTex("3x - 5 = 10", font_size=52).move_to(eq_pos)
        self.play(Write(eq))
        self.wait(0.5)

        # Step 2: add 5 to both sides
        note = Text("Add 5 to both sides", font_size=26, color=YELLOW).move_to(note_pos)
        self.play(FadeIn(note))
        self.wait(1)
        self.play(FadeOut(eq), FadeOut(note))
        eq = MathTex("3x = 15", font_size=52).move_to(eq_pos)
        self.play(FadeIn(eq))

        # Step 3: divide both sides by 3
        note = Text("Divide both sides by 3", font_size=26, color=YELLOW).move_to(note_pos)
        self.play(FadeIn(note))
        self.wait(1)
        self.play(FadeOut(eq), FadeOut(note))
        eq = MathTex("x = 5", font_size=52).move_to(eq_pos)
        self.play(FadeIn(eq))
        self.wait(0.5)

        # Step 4: the answer is a point on the number line
        nl = NumberLine(x_range=[0, 10, 1], length=9, include_numbers=True).shift(DOWN * 2.2)
        dot = Dot(nl.n2p(0), color=YELLOW, radius=0.12)
        self.play(Create(nl), FadeIn(dot))
        self.play(dot.animate.move_to(nl.n2p(5)), run_time=2)

        pointer = Arrow(nl.n2p(5) + UP * 1.0, nl.n2p(5) + UP * 0.2, buff=0.05, color=YELLOW)
        pointer_lbl = MathTex("x = 5", font_size=32).next_to(pointer, UP)
        self.play(GrowArrow(pointer), Write(pointer_lbl))
        self.wait(1)

        # Step 5: check the answer in the original equation
        self.play(FadeOut(eq), FadeOut(pointer), FadeOut(pointer_lbl))
        check = Text("Check: 3 * 5 - 5 = 10", font_size=28, color=GREEN).move_to(eq_pos)
        self.play(FadeIn(check))
        self.wait(2)
