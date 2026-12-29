from manim import *


def note(text):
    return Text(text, font_size=26).move_to([0, -3.4, 0])


class Main(Scene):
    def construct(self):
        title = Text("Photosynthesis: how plants make food", font_size=36).move_to([0, 3.4, 0])
        self.play(Write(title))

        leaf = Ellipse(width=3.0, height=2.0, color=GREEN, fill_opacity=0.6)
        leaf_label = Text("Leaf", font_size=28).move_to(leaf.get_center())
        self.play(FadeIn(leaf), FadeIn(leaf_label))

        sun_arrow = Arrow(start=[0, 2.6, 0], end=[0, 1.1, 0], buff=0, color=YELLOW)
        sun_label = Text("Sunlight", font_size=26, color=YELLOW).move_to([1.4, 2.6, 0])
        co2_arrow = Arrow(start=[-4.2, 0, 0], end=[-1.6, 0, 0], buff=0, color=WHITE)
        co2_label = Text("Carbon dioxide", font_size=26).move_to([-2.9, 0.5, 0])
        water_arrow = Arrow(start=[0, -2.6, 0], end=[0, -1.1, 0], buff=0, color=BLUE)
        water_label = Text("Water", font_size=26, color=BLUE).move_to([1.0, -2.6, 0])
        o2_arrow = Arrow(start=[1.6, 0, 0], end=[4.2, 0, 0], buff=0, color=RED)
        o2_label = Text("Oxygen", font_size=26, color=RED).move_to([3.0, 0.5, 0])
        sugar_arrow = Arrow(start=[1.0, 0.75, 0], end=[3.0, 1.9, 0], buff=0, color=ORANGE)
        sugar_label = Text("Glucose", font_size=26, color=ORANGE).move_to([4.3, 2.3, 0])

        cap = note("Sunlight provides the energy")
        self.play(Write(cap), GrowArrow(sun_arrow), FadeIn(sun_label))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Carbon dioxide enters through the leaf")
        self.play(FadeIn(cap), GrowArrow(co2_arrow), FadeIn(co2_label))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Water comes up from the roots")
        self.play(FadeIn(cap), GrowArrow(water_arrow), FadeIn(water_label))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Oxygen is released into the air")
        self.play(FadeIn(cap), GrowArrow(o2_arrow), FadeIn(o2_label))
        self.wait(1.5)

        self.play(FadeOut(cap))
        cap = note("Sugar (glucose) is made as the plant's food")
        self.play(FadeIn(cap), GrowArrow(sugar_arrow), FadeIn(sugar_label))
        self.wait(1.5)

        self.play(FadeOut(cap))
        equation = MathTex(r"6CO_2 + 6H_2O \rightarrow C_6H_{12}O_6 + 6O_2").scale(0.8).move_to([0, -3.4, 0])
        self.play(Write(equation))
        self.wait(2)
