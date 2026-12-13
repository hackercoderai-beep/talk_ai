import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

declare global {
  var __UI_SDK_STRICT__: boolean | undefined;
}

globalThis.__UI_SDK_STRICT__ = true;

HTMLElement.prototype.showPopover = () => undefined;
HTMLElement.prototype.hidePopover = () => undefined;
Element.prototype.getAnimations = () => [];
Element.prototype.scrollIntoView = () => undefined;
Element.prototype.checkVisibility = () => true;
Element.prototype.getClientRects = () => [] as unknown as DOMRectList;
document.elementFromPoint = () => null;
document.elementsFromPoint = () => [];
const observedElements = new Set<Element>();
globalThis.ResizeObserver ??= class {
  observe(target: Element) {
    observedElements.add(target);
  }
  unobserve(target: Element) {
    observedElements.delete(target);
  }
  disconnect() {
    observedElements.clear();
  }
};
document.head.appendChild(
  Object.assign(document.createElement("style"), {
    textContent: "[popover] { display: block !important }",
  })
);

afterEach(cleanup);