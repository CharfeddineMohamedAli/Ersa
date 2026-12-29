from manim import *


class Main(Scene):
    def construct(self):
        title = Text("Password hashing", font_size=40).move_to(UP * 3.4)
        self.play(Write(title))

        typed = RoundedRectangle(corner_radius=0.2, width=3.4, height=1.2, color=WHITE)
        typed.move_to(LEFT * 4.6)
        typed_txt = Text("password", font_size=28).move_to(typed)

        machine = RoundedRectangle(
            corner_radius=0.2, width=3.0, height=1.6, color=YELLOW,
            fill_color=YELLOW, fill_opacity=0.2,
        ).move_to(ORIGIN)
        machine_txt = Text("Hash function", font_size=26).move_to(machine)

        out = RoundedRectangle(corner_radius=0.2, width=3.4, height=1.2, color=GREEN)
        out.move_to(RIGHT * 4.6)
        out_txt = Text("5e884898da28…", font_size=24).move_to(out)

        a1 = Arrow(typed.get_right(), machine.get_left(), buff=0.1, color=WHITE)
        a2 = Arrow(machine.get_right(), out.get_left(), buff=0.1, color=WHITE)

        caption = Text("You type a password", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(typed), FadeIn(typed_txt), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("A one-way function scrambles it", font_size=28).move_to(DOWN * 3)
        self.play(GrowArrow(a1), FadeIn(machine), FadeIn(machine_txt), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("The site stores only this hash", font_size=28).move_to(DOWN * 3)
        self.play(GrowArrow(a2), FadeIn(out), FadeIn(out_txt), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("To log in, hash the guess and compare", font_size=28).move_to(DOWN * 3)
        self.play(Indicate(out), FadeIn(caption))
        self.wait(1)

        self.play(FadeOut(caption))
        caption = Text("The stored hash is very hard to reverse", font_size=28).move_to(DOWN * 3)
        self.play(FadeIn(caption))
        self.wait(2)
