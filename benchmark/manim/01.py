from manim import *


def pt(x, y):
    return ORIGIN + RIGHT * x + UP * y


class Main(Scene):
    def construct(self):
        title = Text("The Pythagorean theorem", font_size=32).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Step 1: a right triangle with legs 3 and 4, hypotenuse 5 (drawn at scale 0.6)
        A = pt(-2.0, -1.5)
        B = pt(-0.2, -1.5)
        C = pt(-2.0, 0.9)
        tri = Polygon(A, B, C, color=WHITE)
        right = RightAngle(Line(A, B), Line(A, C), length=0.25)
        caption = Text("Legs 3 and 4, hypotenuse 5", font_size=26).to_edge(DOWN, buff=0.3)
        self.play(Create(tri), Create(right))
        self.play(FadeIn(caption))
        self.wait(1)

        # Step 2: a square on each side
        sq_a = Polygon(B, B + DOWN * 1.8, A + DOWN * 1.8, A,
                       color=BLUE, fill_color=BLUE, fill_opacity=0.5)
        sq_b = Polygon(A, A + LEFT * 2.4, C + LEFT * 2.4, C,
                       color=ORANGE, fill_color=ORANGE, fill_opacity=0.5)
        OFF = RIGHT * 2.4 + UP * 1.8
        sq_c = Polygon(B, C, C + OFF, B + OFF,
                       color=GREEN, fill_color=GREEN, fill_opacity=0.5)
        self.play(FadeIn(sq_a), FadeIn(sq_b), FadeIn(sq_c))
        lab_a = MathTex("3^2 = 9", font_size=30).move_to(pt(-1.1, -2.4))
        lab_b = MathTex("4^2 = 16", font_size=30).move_to(pt(-3.2, -0.3))
        lab_c = MathTex("5^2 = 25", font_size=30).move_to(pt(0.1, 0.6))
        self.play(Write(lab_a), Write(lab_b), Write(lab_c))
        self.wait(1)

        # Step 3: the general statement
        eq1 = MathTex("a^2 + b^2 = c^2", font_size=44).move_to(pt(4.6, 1.0))
        self.play(Write(eq1))
        self.wait(1)

        # Step 4: check with the numbers
        eq2 = MathTex("9 + 16 = 25", font_size=44).move_to(pt(4.6, -0.5))
        self.play(FadeIn(eq2))
        self.wait(2)

        self.play(FadeOut(VGroup(tri, right, caption, sq_a, sq_b, sq_c,
                                 lab_a, lab_b, lab_c, eq1, eq2)))
        self.wait(1)
