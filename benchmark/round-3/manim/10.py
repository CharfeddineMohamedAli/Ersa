from manim import *


class Main(Scene):
    def construct(self):
        title = Text("A hash table jumps straight to the slot", font_size=36).to_edge(UP, buff=0.4)
        self.play(Write(title))

        # Step 1: six numbered slots
        slots = VGroup(*[Rectangle(width=1.6, height=1.0, color=BLUE) for _ in range(6)])
        slots.arrange(RIGHT, buff=0.2)
        slots.move_to(DOWN * 0.5)
        indexes = VGroup(
            *[Text(str(i), font_size=24).next_to(slots[i], DOWN, buff=0.2) for i in range(6)]
        )
        self.play(Create(slots), FadeIn(indexes))
        self.wait(1)

        # Step 2: a key arrives
        key = Text("cat", font_size=34, color=YELLOW).move_to(UP * 2.0 + RIGHT * 0.9)
        self.play(FadeIn(key))
        self.wait(1)

        # Step 3: the hash function picks a slot (slot 3 in this example)
        arrow = Arrow(key.get_bottom(), slots[3].get_top(), buff=0.1, color=YELLOW)
        caption1 = Text("hash('cat') gives slot 3 in this example", font_size=28, color=YELLOW).move_to(DOWN * 2.8)
        self.play(Create(arrow), FadeIn(caption1))
        self.wait(1)

        # Step 4: the key is stored in that slot
        self.play(key.animate.move_to(slots[3].get_center()), FadeOut(arrow))
        self.wait(1)

        # Step 5: a lookup computes the same slot and checks it directly
        self.play(FadeOut(caption1))
        probe = Arrow(UP * 1.0, ORIGIN, buff=0, color=GREEN).next_to(slots[3], UP, buff=0.1)
        caption2 = Text("Finding 'cat': same hash, one check", font_size=28, color=GREEN).move_to(DOWN * 2.8)
        self.play(FadeIn(probe), FadeIn(caption2), Indicate(slots[3], color=GREEN))
        self.wait(2)
