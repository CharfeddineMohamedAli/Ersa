/* A whole video as one picture: a few moments side by side, each with its time. */

/** The moments worth looking at: the end of each step, or fewer when there are many. */
export function moments(film, most = 12) {
  const ends = film.steps
    .map((s, i) => Math.max(s.t0, (film.steps[i + 1]?.t0 ?? film.total) - 0.02))
    .filter((t, i, all) => film.steps[i].v !== 'wait' || i === all.length - 1);
  if (ends.length <= most) return ends;
  return Array.from({ length: most }, (_, i) => ends[Math.round((i * (ends.length - 1)) / Math.max(1, most - 1))]);
}

/** Draws the storyboard. "draw(time)" paints one moment on "canvas", and "make(width, height)" gives an empty canvas. */
export function drawStoryboard({ film, canvas, draw, make, count = 12 }) {
  const times = moments(film, count);
  draw(times[0] ?? 0);
  const shape = canvas.height / canvas.width,
    across = Math.min(times.length || 1, shape > 1.2 ? 6 : shape > 0.9 ? 4 : 3),
    gap = 16,
    label = 34,
    w = shape > 1.2 ? 270 : shape > 0.9 ? 360 : 520,
    h = Math.round(w * shape),
    page = make(across * (w + gap) + gap, Math.ceil((times.length || 1) / across) * (h + label + gap) + gap),
    g = page.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, page.width, page.height);
  g.font = '600 20px Archivo, Helvetica, Arial, sans-serif';
  g.textBaseline = 'middle';
  times.forEach((time, i) => {
    draw(time);
    const x = gap + (i % across) * (w + gap),
      y = gap + Math.floor(i / across) * (h + label + gap);
    g.drawImage(canvas, x, y, w, h);
    g.fillStyle = '#222222';
    g.fillText(`${time.toFixed(1)} s`, x, y + h + label / 2 + 2);
  });
  return page;
}
