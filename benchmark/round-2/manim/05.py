from manim import *
import numpy as np


class Main(Scene):
    def construct(self):
        title = Text("How a 2 × 2 matrix rotates a vector", font_size=38).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Step 1: a grid of points
        plane = NumberPlane(
            x_range=[-2.5, 2.5, 1],
            y_range=[-2.5, 2.5, 1],
            x_length=5.6,
            y_length=5.6,
        )
        cap1 = Text("A grid of points in the plane", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(Create(plane), FadeIn(cap1))
        self.wait(1)

        # Step 2: a vector v = (2, 1)
        v = Arrow(plane.c2p(0, 0), plane.c2p(2, 1), buff=0, color=YELLOW, stroke_width=6)
        lbl_v = Text("v = (2, 1)", font_size=30, color=YELLOW).next_to(v.get_end(), UP, buff=0.15)
        self.play(FadeOut(cap1))
        cap2 = Text("Start with the vector v", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeIn(v), FadeIn(lbl_v), FadeIn(cap2))
        self.wait(1)

        # Step 3: the matrix turns the grid and the vector by 60 degrees
        c = 0.5
        s = np.sqrt(3) / 2
        M = np.array([
            [c, -s, 0.0],
            [s, c, 0.0],
            [0.0, 0.0, 1.0],
        ])
        mat_lines = VGroup(
            Text("M = [ 0.5  -0.87 ]", font_size=28),
            Text("    [ 0.87   0.5 ]", font_size=28),
        ).arrange(DOWN, aligned_edge=LEFT).move_to(RIGHT * 4.8 + UP * 0.5)
        ghost = v.copy().set_opacity(0.35)
        cap3 = Text("Apply M: the grid and v turn by 60°", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap2), FadeOut(lbl_v))
        self.play(FadeIn(mat_lines), FadeIn(ghost))
        self.play(FadeIn(cap3))
        self.play(ApplyMatrix(M, plane), ApplyMatrix(M, v), run_time=3)
        self.wait(1)

        # Step 4: the new vector Mv
        lbl_mv = Text("Mv = (0.13, 2.23)", font_size=30, color=YELLOW).next_to(v.get_end(), LEFT, buff=0.2)
        cap4 = Text("Lengths stay the same; only the direction turns", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap3))
        self.play(FadeIn(lbl_mv), FadeIn(cap4))
        self.wait(2)

        self.play(
            FadeOut(plane), FadeOut(v), FadeOut(ghost), FadeOut(mat_lines),
            FadeOut(lbl_mv), FadeOut(cap4), FadeOut(title),
        )
        self.wait(0.5)
