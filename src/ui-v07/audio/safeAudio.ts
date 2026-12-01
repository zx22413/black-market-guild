// The audio device can refuse to start or pause (no speakers, a Bluetooth headset that dropped, a browser that
// gives the page no audio at all). That costs the player their sound and nothing else, so it is given up quietly
// instead of surfacing as an unhandled rejection.

type Pausable = Pick<AudioContext, 'resume' | 'suspend'>;

/** Resumes the context; true when it is running, false when the device would not start (nothing is thrown). */
export async function resumeQuietly(ctx: Pausable): Promise<boolean> {
  try {
    await ctx.resume();
    return true;
  } catch {
    return false;
  }
}

/** Pauses the context; a device that will not pause is left as it is. */
export async function suspendQuietly(ctx: Pausable): Promise<void> {
  try {
    await ctx.suspend();
  } catch {
    // Nothing to do: the sound is already as quiet as it can be made.
  }
}
