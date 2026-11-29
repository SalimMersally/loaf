import { type NativeImage, nativeImage } from 'electron';

/** An image with a 1× and a 2× version, so it's sharp on normal and high-DPI screens. */
export function iconFrom(oneX: string, twoX: string): NativeImage {
  const icon = nativeImage.createFromDataURL(oneX);
  icon.addRepresentation({ scaleFactor: 2, dataURL: twoX });
  return icon;
}
