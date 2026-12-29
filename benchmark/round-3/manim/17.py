from manim import *


def caption(msg):
    return Text(msg, font_size=26).to_edge(DOWN, buff=0.4)


class Main(Scene):
    def construct(self):
        title = Text("How a neuron sends a signal", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title), run_time=1.5)

        # First neuron: cell body, dendrites, axon, terminal buttons
        body = Circle(radius=0.6, color=BLUE, fill_opacity=0.4).move_to(LEFT * 4.2)
        dendrites = VGroup(*[
            Line(
                body.get_center() + LEFT * 0.6,
                body.get_center() + LEFT * 2.2 + UP * dy,
                color=BLUE,
            )
            for dy in (-0.9, -0.3, 0.3, 0.9)
        ])
        axon = Line(
            body.get_center() + RIGHT * 0.6,
            RIGHT * 2.6,
            color=BLUE,
            stroke_width=6,
        )
        terminals = VGroup(*[
            Dot(RIGHT * 2.75 + UP * dy, radius=0.08, color=ORANGE)
            for dy in (-0.25, 0.0, 0.25)
        ])

        # Second neuron with receptors
        body2 = Circle(radius=0.6, color=GREEN, fill_opacity=0.4).move_to(RIGHT * 4.5)
        receptors = VGroup(*[
            Dot(body2.get_center() + LEFT * 0.62 + UP * dy, radius=0.08, color=GREEN)
            for dy in (-0.25, 0.0, 0.25)
        ])

        # Step 1: dendrites receive input
        cap = caption("Dendrites collect signals from other cells.")
        self.play(FadeIn(body), Create(dendrites), FadeIn(cap), run_time=2)
        self.play(*[Indicate(d, color=YELLOW) for d in dendrites], run_time=1.5)
        self.wait(1)

        # Step 2: impulse travels down the axon
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("An electrical impulse travels down the axon.")
        self.play(Create(axon), FadeIn(terminals), FadeIn(cap), run_time=1.5)
        pulse = Dot(body.get_center() + RIGHT * 0.6, radius=0.12, color=YELLOW)
        self.play(FadeIn(pulse), run_time=0.5)
        self.play(pulse.animate.move_to(RIGHT * 2.6), run_time=2)
        self.play(FadeOut(pulse), FadeOut(cap), run_time=0.5)

        # Step 3: chemical messengers cross the gap
        cap = caption("At the gap, chemical messengers cross over.")
        self.play(FadeIn(body2), FadeIn(receptors), FadeIn(cap), run_time=1.5)
        messengers = VGroup(*[
            Dot(RIGHT * 2.95 + UP * dy, radius=0.07, color=ORANGE)
            for dy in (-0.25, 0.0, 0.25)
        ])
        self.play(FadeIn(messengers), run_time=0.5)
        self.play(messengers.animate.shift(RIGHT * 0.9), run_time=1.5)
        self.play(FadeOut(messengers), run_time=0.5)

        # Step 4: the next neuron receives it
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("The next neuron receives the message.")
        self.play(
            FadeIn(cap),
            Indicate(body2, color=YELLOW),
            Indicate(receptors),
            run_time=2.5,
        )
        self.wait(2)

        self.play(FadeOut(cap), FadeOut(title), run_time=1)
