import { BookScene } from "./BookScene";
import { FlatBook } from "./FlatBook";
import type { BookView } from "./types";

export interface MountedBook {
  book: BookView;
  canvas: HTMLCanvasElement;
}

/** Puts a canvas inside `host` and picks the best renderer this device can run. */
export function createBook(host: HTMLElement): MountedBook {
  const addCanvas = () => {
    const canvas = document.createElement("canvas");
    canvas.setAttribute("aria-hidden", "true");
    canvas.className = "absolute max-w-none opacity-0 transition-opacity duration-500";
    host.append(canvas);
    return canvas;
  };

  const canvas = addCanvas();
  try {
    return { book: new BookScene(canvas), canvas };
  } catch (error) {
    console.warn("The 3D book is unavailable, drawing it flat.", error);
    canvas.remove();
    const plain = addCanvas();
    return { book: new FlatBook(plain), canvas: plain };
  }
}
