from manim import *


class Main(Scene):
    def construct(self):
        title = Text("The water cycle", font_size=36).to_edge(UP, buff=0.4)
        self.play(Write(title))

        sun = Circle(radius=0.5, color=YELLOW, fill_opacity=1).shift(LEFT * 5 + UP * 2.2)
        ocean = Rectangle(width=10, height=0.9, color=BLUE, fill_opacity=0.6).shift(DOWN * 2.4)
        ocean_label = Text("Ocean", font_size=22).move_to(ocean)
        cloud = VGroup(
            Circle(radius=0.5, color=WHITE, fill_opacity=1).shift(LEFT * 0.5),
            Circle(radius=0.65, color=WHITE, fill_opacity=1),
            Circle(radius=0.5, color=WHITE, fill_opacity=1).shift(RIGHT * 0.6),
        ).shift(UP * 2.0 + RIGHT * 0.5)
        self.play(FadeIn(sun), FadeIn(ocean), FadeIn(ocean_label))

        # Step 1: evaporation, droplets rise from the ocean
        caption = Text("1. Sun heats water: evaporation", font_size=26).to_edge(DOWN, buff=0.5)
        vapour = VGroup(*[
            Dot(radius=0.08, color=BLUE_B).move_to(DOWN * 1.8 + RIGHT * x)
            for x in (-1.5, -0.5, 0.5, 1.5)
        ])
        self.play(Write(caption), FadeIn(vapour))
        self.play(vapour.animate.shift(UP * 3.2), run_time=2)

        # Step 2: vapour cools into clouds
        caption2 = Text("2. Vapour cools into clouds", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(caption), FadeIn(caption2), FadeOut(vapour), FadeIn(cloud))

        # Step 3: precipitation, rain falls from the cloud
        caption3 = Text("3. Clouds release rain", font_size=26).to_edge(DOWN, buff=0.5)
        rain = VGroup(*[
            Dot(radius=0.08, color=BLUE).move_to(UP * 1.2 + RIGHT * x)
            for x in (-0.4, 0.2, 0.8)
        ])
        self.play(FadeOut(caption2), FadeIn(caption3), FadeIn(rain))
        self.play(rain.animate.shift(DOWN * 3.2), run_time=2)

        # Step 4: water flows back to the ocean
        caption4 = Text("4. Water flows back to the ocean", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(caption3), FadeIn(caption4), FadeOut(rain), Indicate(ocean, color=WHITE))
        self.wait(1)
