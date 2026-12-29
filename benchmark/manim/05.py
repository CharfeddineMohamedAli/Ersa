from manim import *


def pt(x, y):
    return ORIGIN + RIGHT * x + UP * y


class Main(Scene):
    def construct(self):
        title = Text("Compound interest", font_size=32).to_edge(UP, buff=0.3)
        self.play(Write(title))

        base = -2.5
        per_unit = 50  # 50 dollars for each unit of bar height

        def make_bar(i, value):
            hgt = value / per_unit
            x = -4.5 + i * 1.5
            bar = Rectangle(width=0.9, height=hgt, fill_color=BLUE, fill_opacity=0.8,
                            stroke_color=WHITE, stroke_width=1)
            bar.move_to(pt(x, base + hgt / 2))
            lbl = Text(f"{value:.2f}", font_size=24).next_to(bar, UP, buff=0.1)
            return bar, lbl

        baseline = Line(pt(-5.2, base), pt(4.2, base), color=GRAY)
        self.play(Create(baseline))

        rate = Text("Each year: +10%", font_size=26, color=YELLOW).move_to(pt(-3.5, 2.7))
        self.play(FadeIn(rate))

        # Step 1 to 5: each year the balance grows by 10 percent
        value = 100.0
        for i in range(6):
            if i > 0:
                value = value * 1.1
            bar, lbl = make_bar(i, value)
            year_lbl = Text(f"Year {i}", font_size=22).move_to(pt(-4.5 + i * 1.5, base - 0.4))
            self.play(FadeIn(bar), FadeIn(lbl), FadeIn(year_lbl), run_time=0.8)
            self.wait(0.3)

        # Step 6: compare with simple interest, which adds 10 each year
        simple_line = DashedLine(pt(-5.2, base + 3.0), pt(4.2, base + 3.0), color=YELLOW)
        simple_txt = Text("Simple interest: 150.00", font_size=24, color=YELLOW).move_to(pt(-3.5, 2.1))
        compound_txt = Text(f"Compound: {value:.2f}", font_size=24, color=BLUE).move_to(pt(-3.5, 1.6))
        self.play(Create(simple_line), FadeIn(simple_txt), FadeIn(compound_txt))

        formula = MathTex(r"A = P(1 + r)^t", font_size=36).move_to(pt(5.3, 1.5))
        self.play(Write(formula))
        self.wait(2)
