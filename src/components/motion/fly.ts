import { prefersReducedMotion } from "@/utils/motionTimings";

interface FlyOptions {
  /** What travels; it is moved onto a layer of its own that ignores touches. */
  node: HTMLElement;
  from: DOMRect;
  to: DOMRect;
  ms: number;
  delay?: number;
  easing: string;
  /** Fade out over the last part of the trip, as it lands. */
  fadeOut?: boolean;
}

/**
 * Flies a small copy from one place on screen to another. The copy never takes taps,
 * and with reduced motion nothing flies at all (the landing place fades in by itself).
 */
export const fly = ({
  node,
  from,
  to,
  ms,
  delay = 0,
  easing,
  fadeOut = true,
}: FlyOptions): Promise<void> => {
  if (
    typeof document === "undefined" ||
    prefersReducedMotion() ||
    !node.animate
  )
    return Promise.resolve();
  Object.assign(node.style, {
    position: "fixed",
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    margin: "0",
    zIndex: "90",
    pointerEvents: "none",
    transformOrigin: "top left",
    willChange: "transform, opacity",
  });
  node.setAttribute("aria-hidden", "true");
  node.dataset["calmFlight"] = "";
  document.body.appendChild(node);
  const end = `translate(${to.left - from.left}px, ${to.top - from.top}px) scale(${to.width / from.width}, ${to.height / from.height})`;
  const animation = node.animate(
    [
      { transform: "none", opacity: 1 },
      { transform: end, opacity: 1, offset: fadeOut ? 0.8 : 1 },
      { transform: end, opacity: fadeOut ? 0 : 1 },
    ],
    { duration: ms, delay, easing, fill: "both" },
  );
  const done = () => node.remove();
  return animation.finished.then(done, done);
};

/** A plain copy of a photo, cropped like the original. */
export const photoCopy = (src: string, radius: string) => {
  const image = document.createElement("img");
  image.src = src;
  image.alt = "";
  Object.assign(image.style, { objectFit: "cover", borderRadius: radius });
  return image;
};
