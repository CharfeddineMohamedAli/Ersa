from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Why does ice float?", font_size=44).to_edge(UP, buff=0.4)
        self.play(Write(title))
        self.wait(0.5)

        # Step 1: liquid water molecules packed closely on the left
        water_dots = VGroup(*[
            Dot(point=[-4.0 + (c - 2) * 0.4, 0.3 + (r - 1.5) * 0.4, 0], radius=0.1, color=BLUE_B)
            for r in range(4) for c in range(5)
        ])
        water_name = Text("Liquid water: packed tight", font_size=26).move_to([-4.0, -1.4, 0])
        self.play(FadeIn(water_dots), FadeIn(water_name))
        self.wait(1.5)

        # Step 2: the same molecules in ice spread out into an open pattern
        ice_dots = VGroup(*[
            Dot(point=[-4.0 + (c - 2) * 0.6, 0.3 + (r - 1.5) * 0.6, 0], radius=0.1, color=BLUE_B)
            for r in range(4) for c in range(5)
        ])
        ice_name = Text("Ice: molecules spread out", font_size=26).move_to([-4.0, -1.4, 0])
        self.play(FadeOut(water_name))
        self.play(Transform(water_dots, ice_dots), FadeIn(ice_name), run_time=2.5)
        self.wait(1)

        # Step 3: a tank of water, and an ice cube dropping onto it
        water_block = Rectangle(width=5.6, height=3.4, fill_color=BLUE, fill_opacity=0.5, stroke_width=0)
        water_block.move_to([4.0, -0.9, 0])  # surface at y = 0.8
        water_text = Text("Water", font_size=28).move_to([4.0, -2.1, 0])
        ice_block = Rectangle(width=2.0, height=1.8, fill_color=WHITE, fill_opacity=1, stroke_color=WHITE, stroke_width=2)
        ice_block.move_to([4.0, 2.4, 0])
        self.play(FadeIn(water_block), FadeIn(water_text), FadeIn(ice_block))
        self.wait(0.5)
        self.play(ice_block.animate.move_to([4.0, 0.08, 0]), run_time=2)
        ice_label = Text("Ice", font_size=28).move_to([4.0, 1.5, 0])
        waterline = DashedLine([1.2, 0.8, 0], [6.8, 0.8, 0], color=WHITE, stroke_width=2)
        self.play(FadeIn(ice_label), Create(waterline))

        caption1 = Text("Ice is less dense than water, so it floats.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(caption1))
        self.wait(2)

        # Step 4: most of the cube stays under the surface
        self.play(FadeOut(caption1))
        caption2 = Text("About one-tenth of the ice sticks out above the water.", font_size=28).to_edge(DOWN, buff=0.3)
        self.play(FadeIn(caption2))
        self.wait(3)
        self.play(*[FadeOut(m) for m in self.mobjects])
        self.wait(0.5)
