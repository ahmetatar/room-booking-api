/** A clock for `startApp` that stands still until a test moves it. */
export function clockAt(start: string) {
  let time = new Date(start).getTime();
  return {
    now: () => new Date(time),
    set(to: string) { time = new Date(to).getTime(); },
  };
}
