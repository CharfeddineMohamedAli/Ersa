from manim import *


class Main(Scene):
    def construct(self):
        base = -2.5
        title = Text("Why does x^0 = 1?", font_size=40).to_edge(UP)
        self.play(Write(title))

        xs = [-4.5, -1.5, 1.5, 4.5]
        bars = VGroup()
        value_labels = VGroup()
        power_labels = VGroup()
        for v, x, p in zip([8, 4, 2], xs[:3], ["2^3", "2^2", "2^1"]):
            h = 0.3 * v
            bar = Rectangle(width=1.2, height=h, color=BLUE, fill_opacity=0.8)
            bar.move_to([x, base + h / 2, 0])
            bars.add(bar)
            value_labels.add(Text(str(v), font_size=32).next_to(bar, UP, buff=0.15))
            power_labels.add(Text(p, font_size=30).move_to([x, base - 0.5, 0]))

        self.play(LaggedStart(*[GrowFromEdge(b, DOWN) for b in bars], lag_ratio=0.3))
        self.play(FadeIn(value_labels), FadeIn(power_labels))
        self.wait(0.5)

        arrows = VGroup()
        arrow_labels = VGroup()
        for x1, x2 in [(xs[0], xs[1]), (xs[1], xs[2])]:
            arrows.add(Arrow([x1 + 0.4, 1.2, 0], [x2 - 0.4, 1.2, 0], buff=0, color=YELLOW))
            arrow_labels.add(Text("÷ 2", font_size=28, color=YELLOW).move_to([(x1 + x2) / 2, 1.7, 0]))
        self.play(LaggedStart(*[Create(a) for a in arrows], lag_ratio=0.5), FadeIn(arrow_labels))
        self.wait(0.5)

        arrow3 = Arrow([1.9, 1.2, 0], [4.1, 1.2, 0], buff=0, color=YELLOW)
        label3 = Text("÷ 2", font_size=28, color=YELLOW).move_to([3.0, 1.7, 0])
        spot = Rectangle(width=1.2, height=0.3, color=BLUE, fill_opacity=0.8)
        spot.move_to([4.5, base + 0.15, 0])
        power_last = Text("2^0", font_size=30).move_to([4.5, base - 0.5, 0])
        question = Text("?", font_size=32).next_to(spot, UP, buff=0.15)
        self.play(Create(arrow3), FadeIn(label3))
        self.play(GrowFromEdge(spot, DOWN), FadeIn(power_last))
        self.play(FadeIn(question))
        self.wait(0.8)

        answer = Text("1", font_size=32).next_to(spot, UP, buff=0.15)
        self.play(FadeOut(question))
        self.play(FadeIn(answer))
        self.wait(0.5)

        explain = Text("Each step halves: 2 ÷ 2 = 1", font_size=30).move_to([0, -3.6, 0])
        self.play(Write(explain))
        self.wait(1.5)
        self.play(FadeOut(explain))

        final = Text("So x^0 = 1 for any x except 0", font_size=30, color=YELLOW).move_to([0, -3.6, 0])
        self.play(FadeIn(final))
        self.wait(2)
