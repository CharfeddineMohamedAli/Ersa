from manim import *

COLORS = {"A": BLUE, "T": RED, "G": GREEN, "C": YELLOW}
PAIR = {"A": "T", "T": "A", "G": "C", "C": "G"}
SEQ = ["A", "T", "G", "C", "G", "A", "T", "C"]


def base_tile(letter):
    sq = Square(side_length=0.7, color=COLORS[letter], fill_opacity=0.35)
    label = Text(letter, font_size=30).move_to(sq.get_center())
    return VGroup(sq, label)


def caption(msg):
    return Text(msg, font_size=26).to_edge(DOWN, buff=0.4)


class Main(Scene):
    def construct(self):
        title = Text("How DNA stores information", font_size=34).to_edge(UP, buff=0.4)
        self.play(Write(title), run_time=1.5)

        # Step 1: one strand of four letters
        top = VGroup(*[base_tile(b) for b in SEQ]).arrange(RIGHT, buff=0.15)
        top.move_to(UP * 0.6)
        cap = caption("DNA is a chain of four letters: A, T, G, C.")
        self.play(FadeIn(cap), LaggedStart(*[FadeIn(t) for t in top], lag_ratio=0.1), run_time=3)
        self.wait(2)

        # Step 2: letters pair up across a second strand
        self.play(FadeOut(cap), run_time=0.5)
        cap = caption("A always pairs with T; G always pairs with C.")
        bottom = VGroup(*[base_tile(PAIR[b]) for b in SEQ]).arrange(RIGHT, buff=0.15)
        bottom.move_to(DOWN * 1.4)
        rungs = VGroup(*[
            Line(top[i][0].get_bottom(), bottom[i][0].get_top(), color=GREY)
            for i in range(len(SEQ))
        ])
        self.play(FadeIn(bottom), Create(rungs), FadeIn(cap), run_time=3)
        self.wait(2)

        # Step 3: same letters, different order, different message
        self.play(FadeOut(cap), FadeOut(top), FadeOut(bottom), FadeOut(rungs), run_time=1)
        new_seq = ["G", "C", "A", "T", "T", "G", "A", "C"]
        reordered = VGroup(*[base_tile(b) for b in new_seq]).arrange(RIGHT, buff=0.15)
        reordered.move_to(UP * 0.6)
        cap = caption("Same letters, new order, new message.")
        self.play(FadeIn(reordered), FadeIn(cap), run_time=2)
        self.wait(2)

        # Step 4: groups of three letters
        self.play(FadeOut(cap), FadeOut(reordered), run_time=1)
        triplets = VGroup(*[base_tile(b) for b in SEQ[:6]]).arrange(RIGHT, buff=0.15)
        triplets.move_to(UP * 0.6)
        brace_a = Brace(triplets[0:3], DOWN, color=WHITE)
        brace_b = Brace(triplets[3:6], DOWN, color=WHITE)
        cap = caption("Each 3-letter group can code an amino acid.")
        self.play(FadeIn(triplets), run_time=1.5)
        self.play(GrowFromCenter(brace_a), GrowFromCenter(brace_b), FadeIn(cap), run_time=2)
        self.wait(3)

        self.play(
            FadeOut(cap), FadeOut(triplets), FadeOut(brace_a), FadeOut(brace_b),
            FadeOut(title), run_time=1,
        )
