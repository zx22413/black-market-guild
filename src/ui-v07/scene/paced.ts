/**
 * Runs `run` on each item, one every `gapMs`, starting a gap from now: for work that can wait
 * (loading models nobody is looking at yet) without crowding the frames in between. `later` is
 * the clock (`setTimeout` in the page). An item that throws does not stop the ones after it.
 */
export function paced<T>(items: readonly T[], run: (item: T) => void, gapMs: number, later: (run: () => void, ms: number) => void): void {
  const step = (index: number): void => {
    if (index >= items.length) return;
    later(() => {
      // The next one is booked first, so a failure here still surfaces but does not end the run.
      step(index + 1);
      run(items[index]!);
    }, gapMs);
  };
  step(0);
}
