export const flightSpeed = .85;
export const chapterMs = 1200 / flightSpeed;

// Native touch, keyboard and anchor scrolling can finish before the aircraft.
// Limit travel to one chapter per glide, without queuing skipped chapters.
export function followScroll() {
  let position, last;
  return (target, now, immediate = false) => {
    const destination = target * chapterMs;
    if (immediate || position === undefined || Math.abs(destination - position) > 1.01 * chapterMs) {
      position = destination;
    } else {
      const step = Math.max(0, Math.min(160, now - (last ?? now)));
      const delta = destination - position;
      position += Math.sign(delta) * Math.min(Math.abs(delta), step);
    }
    last = immediate ? undefined : now;
    return position === destination ? target : position / chapterMs;
  };
}

// Use a little more of the turn for the orbit, while the Earth is still
// in view. The page moves immediately, including on interrupted turns.
export const orbitWindow=.075;
export function turnProgress(t,earthAtStart,earthAtEnd) {
  const s=t*t*(3-2*t);
  const slow=u=>u*(.09+.91*u);
  return earthAtStart ? slow(s) : earthAtEnd ? 1-slow(1-s) : s;
}
