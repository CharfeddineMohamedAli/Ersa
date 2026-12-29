from manim import *


def caption(msg):
    return Text(msg, font_size=26).to_edge(DOWN, buff=0.4)


class Main(Scene):
    def construct(self):
        title = Text("How a plant grows from a seed", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title), run_time=1.5)

        # Soil and seed
        soil = Rectangle(width=8, height=2.0, stroke_width=0,
                         fill_color="#8B5A2B", fill_opacity=0.5)
        soil.move_to(DOWN * 2.0)
        seed = Ellipse(width=0.7, height=0.45, color=ORANGE, fill_opacity=1.0).move_to(DOWN * 1.4)

        # Root system (grows down)
        root_main = Line(DOWN * 1.6, DOWN * 2.8, color=ORANGE, stroke_width=5)
        root_left = Line(DOWN * 2.0, DOWN * 2.4 + LEFT * 0.5, color=ORANGE, stroke_width=3)
        root_right = Line(DOWN * 2.3, DOWN * 2.7 + RIGHT * 0.5, color=ORANGE, stroke_width=3)

        # Shoot (grows up)
        stem = Line(DOWN * 1.0, UP * 0.9, color=GREEN, stroke_width=8)
        leaf_right = (
            Ellipse(width=0.9, height=0.45, color=GREEN, fill_opacity=0.8)
            .move_to(RIGHT * 0.5 + UP * 0.7)
            .rotate(PI / 6)
        )
        leaf_left = (
            Ellipse(width=0.9, height=0.45, color=GREEN, fill_opacity=0.8)
            .move_to(LEFT * 0.5 + UP * 0.3)
            .rotate(-PI / 6)
        )
        leaves = VGroup(leaf_right, leaf_left)

        # Water and light
        drops = VGroup(
            Dot(UP * 1.5 + LEFT * 0.8, radius=0.08, color=BLUE),
            Dot(UP * 1.8, radius=0.08, color=BLUE),
            Dot(UP * 1.5 + RIGHT * 0.8, radius=0.08, color=BLUE),
        )
        sun = Circle(radius=0.4, color=YELLOW, fill_opacity=1.0).move_to(RIGHT * 3.0 + UP * 2.2)
        sun_ray = Arrow(RIGHT * 2.45 + UP * 2.0, RIGHT * 0.9 + UP * 1.0,
                        color=YELLOW, buff=0.1)

        # Step 1: the seed
        cap = caption("A seed holds an embryo and stored food.")
        self.play(FadeIn(soil), FadeIn(seed), FadeIn(cap), run_time=2)
        self.wait(2)

        # Step 2: water makes the seed swell
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("Water soaks in and the seed swells.")
        self.play(FadeIn(drops), run_time=0.5)
        self.play(drops.animate.shift(DOWN * 2.6), run_time=1.5)
        self.play(FadeOut(drops), seed.animate.scale(1.3), FadeIn(cap), run_time=1.5)
        self.wait(1)

        # Step 3: the root grows down first
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("Roots grow down first, to anchor and drink.")
        self.play(Create(root_main), FadeIn(cap), run_time=1.5)
        self.play(Create(root_left), Create(root_right), run_time=1)
        self.wait(1)

        # Step 4: the shoot grows up toward light
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("The shoot grows up toward the light.")
        self.play(Create(stem), FadeIn(sun), Create(sun_ray), FadeIn(cap), run_time=2)
        self.wait(1)

        # Step 5: leaves
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("Leaves capture light to make sugar.")
        self.play(GrowFromCenter(leaves), FadeIn(cap), run_time=1.5)
        self.wait(2)

        self.play(
            FadeOut(cap), FadeOut(title), FadeOut(sun), FadeOut(sun_ray),
            run_time=1,
        )
