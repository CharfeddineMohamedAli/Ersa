from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Newton's second law: F = m × a", font_size=32).to_edge(UP)
        self.play(FadeIn(title))

        # Step 1: a force pushes a box
        box = Square(side_length=1.2, color=BLUE, fill_opacity=0.5).move_to(LEFT * 4.5)
        push = Arrow(LEFT * 6.6, box.get_left(), buff=0.1, color=YELLOW, stroke_width=6)
        force_label = Text("Force F", font_size=24, color=YELLOW).next_to(push, UP, buff=0.15)
        cap1 = Text("A force pushes the box", font_size=26).to_edge(DOWN)
        self.play(Create(box), GrowArrow(push), FadeIn(force_label), FadeIn(cap1))
        self.wait(0.5)

        # Step 2: the box speeds up while the force acts
        group = VGroup(box, push, force_label)
        cap2 = Text("The force makes the box speed up", font_size=26).to_edge(DOWN)
        self.play(FadeOut(cap1))
        self.play(FadeIn(cap2))
        self.play(group.animate.shift(RIGHT * 2.5), run_time=1.5)
        self.wait(0.5)
        self.play(FadeOut(group), FadeOut(cap2))

        # Step 3: same force on a small mass and on twice the mass
        small = Square(side_length=1.0, color=BLUE, fill_opacity=0.5).move_to(UP * 1.5 + LEFT * 3.5)
        big = Rectangle(width=2.0, height=1.0, color=TEAL, fill_opacity=0.5).move_to(DOWN * 1.0 + LEFT * 3.0)
        a1 = Arrow(LEFT * 5.2 + UP * 1.5, LEFT * 4.0 + UP * 1.5, buff=0, color=YELLOW, stroke_width=6)
        a2 = Arrow(LEFT * 5.2 + DOWN * 1.0, LEFT * 4.0 + DOWN * 1.0, buff=0, color=YELLOW, stroke_width=6)
        l1 = Text("m", font_size=26).next_to(small, UP, buff=0.15)
        l2 = Text("2m", font_size=26).next_to(big, UP, buff=0.15)
        g1 = VGroup(small, a1, l1)
        g2 = VGroup(big, a2, l2)
        cap3 = Text("Same force, a small mass and twice the mass", font_size=24).to_edge(DOWN)
        self.play(FadeIn(g1), FadeIn(g2), FadeIn(cap3))
        self.wait(0.5)

        # Step 4: twice the mass moves less in the same time
        cap4 = Text("Twice the mass means half the acceleration", font_size=24).to_edge(DOWN)
        self.play(FadeOut(cap3))
        self.play(FadeIn(cap4))
        self.play(g1.animate.shift(RIGHT * 4), g2.animate.shift(RIGHT * 2), run_time=2)
        self.wait(0.5)

        # Final line
        self.play(FadeOut(cap4))
        cap5 = Text("Acceleration = force ÷ mass", font_size=28).to_edge(DOWN)
        self.play(FadeIn(cap5))
        self.wait(2)
