from manim import *
import numpy as np


def slice_points(center, radius, start, angle, n=8):
    pts = [center]
    for t in np.linspace(start, start + angle, n):
        pts.append(center + radius * np.array([np.cos(t), np.sin(t), 0.0]))
    return pts


def triangle_points(apex, base_y, x0, x1, n=8):
    pts = [apex]
    for t in np.linspace(0.0, 1.0, n):
        pts.append(np.array([x0 + (x1 - x0) * t, base_y, 0.0]))
    return pts


class Main(Scene):
    def construct(self):
        R = 1.8
        N = 16
        C = np.array([-3.5, 0.0, 0.0])
        Rc = np.array([3.2, 0.0, 0.0])
        colors = [BLUE, TEAL, GREEN, YELLOW]

        title = Text("Area = π × r²", font_size=40).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Step 1: a circle with radius r
        circle = Circle(radius=R, color=WHITE).move_to(C)
        radius_line = Line(C, C + RIGHT * R, color=YELLOW)
        r_label = Text("r", font_size=30, color=YELLOW).next_to(radius_line, UP, buff=0.1)
        cap1 = Text("Start with a circle of radius r", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(Create(circle), Create(radius_line), FadeIn(r_label), FadeIn(cap1))
        self.wait(1)

        # Step 2: cut the circle into equal slices
        ang = TAU / N
        wedges = VGroup(*[
            Polygon(*slice_points(C, R, i * ang, ang), color=colors[i % 4],
                    fill_opacity=0.8, stroke_width=1)
            for i in range(N)
        ])
        cap2 = Text("Cut it into thin, equal slices", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap1))
        self.play(FadeOut(circle), FadeOut(radius_line), FadeOut(r_label))
        self.play(FadeIn(wedges), FadeIn(cap2))
        self.wait(1)

        # Step 3: rearrange the slices into a rough rectangle
        slot = 2 * np.pi * R / N
        half_w = np.pi * R / 2
        targets = []
        for i in range(N):
            k = i // 2
            x_k = Rc[0] - half_w + (k + 0.5) * slot
            if i % 2 == 0:
                apex = np.array([x_k, Rc[1] - R / 2, 0.0])
                pts = triangle_points(apex, Rc[1] + R / 2, x_k - slot / 2, x_k + slot / 2)
            else:
                apex = np.array([x_k, Rc[1] + R / 2, 0.0])
                pts = triangle_points(apex, Rc[1] - R / 2, x_k - slot / 2, x_k + slot / 2)
            targets.append(Polygon(*pts, color=colors[i % 4], fill_opacity=0.8, stroke_width=1))

        cap3 = Text("Rearrange the slices into a rough rectangle", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap2))
        self.play(FadeIn(cap3))
        self.play(*[Transform(wedges[i], targets[i]) for i in range(N)], run_time=3)

        rect = Rectangle(width=2 * half_w, height=R, color=WHITE, stroke_width=2).move_to(Rc)
        w_label = Text("width = π × r", font_size=28).next_to(rect, DOWN, buff=0.25)
        h_label = Text("height = r", font_size=28).next_to(rect, LEFT, buff=0.2)
        self.play(Create(rect), FadeIn(w_label), FadeIn(h_label))
        self.wait(1)

        # Step 4: the area is width times height
        cap4 = Text("Area = width × height = π × r × r = π × r²", font_size=26).to_edge(DOWN, buff=0.4)
        self.play(FadeOut(cap3))
        self.play(FadeIn(cap4))
        self.wait(2)

        self.play(
            FadeOut(wedges), FadeOut(rect), FadeOut(w_label),
            FadeOut(h_label), FadeOut(cap4), FadeOut(title),
        )
        self.wait(0.5)
