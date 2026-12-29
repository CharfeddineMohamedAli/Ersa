from manim import *
import numpy as np


class Main(Scene):
    def construct(self):
        title = Text("What an integral means", font_size=40).to_edge(UP, buff=0.3)
        self.play(Write(title))

        # Axes: x = 0 maps to about -5.5 on screen, and x = 2 maps to about 0.1
        axes = Axes(
            x_range=[0, 2.5, 0.5],
            y_range=[0, 4.5, 1],
            x_length=7,
            y_length=4.5,
            tips=False,
            axis_config={"include_numbers": False},
        ).shift(LEFT * 2.0 + DOWN * 0.35)
        graph = axes.plot(lambda x: x ** 2, x_range=[0, 2], color=YELLOW)
        graph_label = Text("y = x²", font_size=30, color=YELLOW).next_to(graph.get_end(), LEFT, buff=0.3)

        # Step 1: the curve and the region under it
        cap1 = Text("The area under y = x² from x = 0 to x = 2", font_size=28).to_edge(DOWN, buff=0.4)
        self.play(Create(axes), Create(graph), FadeIn(graph_label))
        self.play(FadeIn(cap1))
        self.wait(1)

        # Step 2: four rectangles
        cap2 = Text("Cut the area into 4 thin rectangles and add them", font_size=28).to_edge(DOWN, buff=0.4)
        rects4 = axes.get_riemann_rectangles(
            graph, x_range=[0, 2], dx=0.5, input_sample_type="center", fill_opacity=0.6, color=BLUE,
        )
        sum4 = Text("Sum of 4 rectangles ≈ 2.63", font_size=30, color=BLUE).move_to(RIGHT * 4.5 + UP * 2.0)
        self.play(FadeOut(cap1))
        self.play(FadeIn(cap2))
        self.play(FadeIn(rects4), FadeIn(sum4), run_time=2)
        self.wait(2)

        # Step 3: eight rectangles give a closer answer
        cap3 = Text("More, thinner rectangles give a closer answer", font_size=28).to_edge(DOWN, buff=0.4)
        rects8 = axes.get_riemann_rectangles(
            graph, x_range=[0, 2], dx=0.25, input_sample_type="center", fill_opacity=0.6, color=TEAL,
        )
        sum8 = Text("Sum of 8 rectangles ≈ 2.66", font_size=30, color=TEAL).move_to(sum4.get_center())
        self.play(FadeOut(cap2), FadeOut(rects4), FadeOut(sum4))
        self.play(FadeIn(cap3))
        self.play(FadeIn(rects8), FadeIn(sum8), run_time=2)
        self.wait(2)

        # Step 4: the limit is the integral
        cap4 = Text("Let the width shrink to zero: the sum becomes an integral", font_size=26).to_edge(DOWN, buff=0.4)
        result = Text("∫ from 0 to 2 of x² dx = 8/3 ≈ 2.67", font_size=32, color=YELLOW).move_to(
            RIGHT * 3.5 + DOWN * 0.5)
        self.play(FadeOut(cap3), FadeOut(rects8), FadeOut(sum8))
        self.play(FadeIn(cap4))
        self.play(FadeIn(result))
        self.wait(2)

        self.play(FadeOut(axes), FadeOut(graph), FadeOut(graph_label), FadeOut(cap4),
                  FadeOut(result), FadeOut(title))
        self.wait(0.5)
