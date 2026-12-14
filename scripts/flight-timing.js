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
