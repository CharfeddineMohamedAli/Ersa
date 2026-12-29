from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Supply and demand", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title))

        axes = Axes(
            x_range=[0, 10, 1], y_range=[0, 10, 1], x_length=7, y_length=5,
            axis_config={"include_tip": True, "include_numbers": False},
        ).shift(DOWN * 0.3)
        x_label = Text("Quantity", font_size=22).next_to(axes.x_axis, DOWN, buff=0.2)
        y_label = Text("Price", font_size=22).next_to(axes.y_axis, UP, buff=0.2)
        self.play(Create(axes), FadeIn(x_label), FadeIn(y_label))

        demand = axes.plot(lambda x: 9 - 0.8 * x, x_range=[0, 10], color=BLUE)
        supply = axes.plot(lambda x: 1 + 0.8 * x, x_range=[0, 10], color=ORANGE)
        d_label = Text("Demand", font_size=22, color=BLUE).next_to(demand.get_end(), RIGHT, buff=0.1)
        s_label = Text("Supply", font_size=22, color=ORANGE).next_to(supply.get_end(), RIGHT, buff=0.1)

        # Step 1: demand curve
        caption = Text("1. Buyers want less at higher prices", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(Write(caption), Create(demand), FadeIn(d_label))

        # Step 2: supply curve
        caption2 = Text("2. Sellers offer more at higher prices", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(caption), FadeIn(caption2), Create(supply), FadeIn(s_label))

        # Step 3: the equilibrium point where the curves cross (x = 5, y = 5)
        caption3 = Text("3. They meet at an equilibrium price", font_size=26).to_edge(DOWN, buff=0.5)
        eq_dot = Dot(axes.c2p(5, 5), color=YELLOW)
        guide_x = DashedLine(axes.c2p(5, 0), axes.c2p(5, 5), color=YELLOW)
        guide_y = DashedLine(axes.c2p(0, 5), axes.c2p(5, 5), color=YELLOW)
        self.play(FadeOut(caption2), FadeIn(caption3))
        self.play(FadeIn(eq_dot), Create(guide_x), Create(guide_y))

        # Step 4: demand shifts right, new equilibrium at (6.25, 6)
        caption4 = Text("4. More demand raises the price", font_size=26).to_edge(DOWN, buff=0.5)
        demand2 = axes.plot(lambda x: 11 - 0.8 * x, x_range=[1.5, 10], color=BLUE)
        self.play(FadeOut(caption3), FadeIn(caption4), FadeOut(guide_x), FadeOut(guide_y))
        self.play(
            Transform(demand, demand2),
            d_label.animate.next_to(demand2.get_end(), RIGHT, buff=0.1),
            eq_dot.animate.move_to(axes.c2p(6.25, 6)),
        )
        new_guide_x = DashedLine(axes.c2p(6.25, 0), axes.c2p(6.25, 6), color=YELLOW)
        new_guide_y = DashedLine(axes.c2p(0, 6), axes.c2p(6.25, 6), color=YELLOW)
        self.play(Create(new_guide_x), Create(new_guide_y))
        self.wait(1)
