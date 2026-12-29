from manim import *


class Main(Scene):
    def construct(self):
        title = Text("How a web page reaches your browser", font_size=30).to_edge(UP, buff=0.4)
        self.play(Write(title))

        browser = RoundedRectangle(width=2.6, height=1.8, corner_radius=0.2, color=BLUE).shift(LEFT * 5 + DOWN * 0.5)
        browser_label = Text("Browser", font_size=22).move_to(browser)
        server = RoundedRectangle(width=2.6, height=1.8, corner_radius=0.2, color=GREEN).shift(RIGHT * 5 + DOWN * 0.5)
        server_label = Text("Web server", font_size=22).move_to(server)
        dns = RoundedRectangle(width=3.8, height=1.0, corner_radius=0.2, color=YELLOW).shift(UP * 1.5)
        dns_label = Text("Address lookup (DNS)", font_size=20).move_to(dns)
        self.play(
            FadeIn(browser), FadeIn(browser_label),
            FadeIn(server), FadeIn(server_label),
            FadeIn(dns), FadeIn(dns_label),
        )

        # Step 1: look up the server's address
        caption = Text("1. Look up the server's address", font_size=26).to_edge(DOWN, buff=0.5)
        ask = Arrow(browser.get_top(), dns.get_left(), buff=0.1, color=YELLOW)
        ip = Text("203.0.113.5", font_size=22, color=YELLOW).next_to(dns, RIGHT, buff=0.3)
        self.play(Write(caption), GrowArrow(ask))
        self.play(FadeIn(ip))
        self.wait(0.5)

        # Step 2: send a request to that address
        caption2 = Text("2. Browser sends a request", font_size=26).to_edge(DOWN, buff=0.5)
        request = Arrow(browser.get_right(), server.get_left(), buff=0.1, color=BLUE)
        packet = Square(side_length=0.3, color=BLUE, fill_opacity=1).move_to(browser.get_right())
        self.play(FadeOut(caption), FadeIn(caption2), FadeOut(ask), FadeOut(ip), GrowArrow(request))
        self.play(FadeIn(packet))
        self.play(packet.animate.move_to(server.get_left()), run_time=1.5)
        self.play(FadeOut(packet))

        # Step 3: the server sends the page back
        caption3 = Text("3. The server sends the page back", font_size=26).to_edge(DOWN, buff=0.5)
        response = Arrow(server.get_left() + DOWN * 0.7, browser.get_right() + DOWN * 0.7, buff=0, color=GREEN)
        reply = Square(side_length=0.3, color=GREEN, fill_opacity=1).move_to(server.get_left() + DOWN * 0.7)
        self.play(FadeOut(caption2), FadeIn(caption3), FadeOut(request), GrowArrow(response))
        self.play(FadeIn(reply))
        self.play(reply.animate.move_to(browser.get_right() + DOWN * 0.7), run_time=1.5)
        self.play(FadeOut(reply))

        # Step 4: the browser draws the page
        caption4 = Text("4. Your browser draws the page", font_size=26).to_edge(DOWN, buff=0.5)
        self.play(FadeOut(caption3), FadeIn(caption4), FadeOut(response))
        self.play(Flash(browser, color=BLUE), Indicate(browser_label))
        self.wait(1)
