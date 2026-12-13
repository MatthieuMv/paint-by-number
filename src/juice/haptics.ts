import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

/** Vibration is a bonus: devices without it must not notice. */
function attempt(vibrate: () => Promise<void>): void {
  vibrate().catch(() => undefined);
}

export const haptics = {
  fill: (): void => attempt(() => Haptics.impact({ style: ImpactStyle.Light })),
  wrong: (): void => attempt(() => Haptics.impact({ style: ImpactStyle.Medium })),
  select: (): void => attempt(() => Haptics.vibrate({ duration: 5 })),
  colorFinished: (): void => attempt(() => Haptics.notification({ type: NotificationType.Success })),
  paintingFinished: (): void => attempt(() => Haptics.impact({ style: ImpactStyle.Heavy })),
};
