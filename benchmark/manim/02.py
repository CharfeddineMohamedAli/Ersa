from manim import *


def pt(x, y):
    return ORIGIN + RIGHT * x + UP * y


class Main(Scene):
    def construct(self):
        title = Text("Angles in a triangle", font_size=32).to_edge(UP, buff=0.3)
        self.play(Write(title))

        P = pt(-3.0, -1.5)
        Q = pt(3.0, -1.5)
        R = pt(-0.5, 2.0)
        tri = Polygon(P, Q, R, color=WHITE)
        alpha_lbl = MathTex(r"\alpha", font_size=36).move_to(pt(-2.0, -1.2))
        beta_lbl = MathTex(r"\beta", font_size=36).move_to(pt(2.1, -1.2))
        gamma_lbl = MathTex(r"\gamma", font_size=36).move_to(pt(-0.5, 1.4))

        # Step 1: the three corners of the triangle, as coloured wedges
        sA = Sector(outer_radius=0.7, start_angle=0, angle=54.46 * DEGREES, arc_center=P,
                    fill_color=YELLOW, fill_opacity=0.6, stroke_width=0)
        sB = Sector(outer_radius=0.7, start_angle=135 * DEGREES, angle=45 * DEGREES, arc_center=Q,
                    fill_color=RED, fill_opacity=0.6, stroke_width=0)
        sC = Sector(outer_radius=0.7, start_angle=234.46 * DEGREES, angle=80.54 * DEGREES, arc_center=R,
                    fill_color=GREEN, fill_opacity=0.6, stroke_width=0)

        self.play(Create(tri), Write(alpha_lbl), Write(beta_lbl), Write(gamma_lbl))
        self.play(FadeIn(sA), FadeIn(sB), FadeIn(sC))
        self.wait(1)

        # Step 2: slide the three wedges together at one point
        O = pt(0, 1.0)
        tA = Sector(outer_radius=1.0, start_angle=180 * DEGREES, angle=54.46 * DEGREES, arc_center=O,
                    fill_color=YELLOW, fill_opacity=0.6, stroke_width=0)
        tB = Sector(outer_radius=1.0, start_angle=234.46 * DEGREES, angle=45 * DEGREES, arc_center=O,
                    fill_color=RED, fill_opacity=0.6, stroke_width=0)
        tC = Sector(outer_radius=1.0, start_angle=279.46 * DEGREES, angle=80.54 * DEGREES, arc_center=O,
                    fill_color=GREEN, fill_opacity=0.6, stroke_width=0)
        a2 = MathTex(r"\alpha", font_size=36).move_to(pt(-1.20, 0.39))
        b2 = MathTex(r"\beta", font_size=36).move_to(pt(-0.31, -0.32))
        g2 = MathTex(r"\gamma", font_size=36).move_to(pt(1.03, 0.13))

        caption = Text("Slide the three corners together", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(caption))
        self.play(
            Transform(sA, tA), Transform(sB, tB), Transform(sC, tC),
            Transform(alpha_lbl, a2), Transform(beta_lbl, b2), Transform(gamma_lbl, g2),
            FadeOut(tri),
            run_time=2,
        )
        self.play(FadeOut(caption))

        # Step 3: they fill a straight line, which is 180 degrees
        line = Line(pt(-3.0, 1.0), pt(3.0, 1.0), color=WHITE)
        self.play(Create(line))

        eq = MathTex(r"\alpha + \beta + \gamma = 180^\circ", font_size=40).move_to(pt(0, -1.8))
        self.play(Write(eq))
        self.wait(2)
