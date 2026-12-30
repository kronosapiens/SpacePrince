import { CHART_STYLE } from "./chart-style";

export type PrinceFormat = "svg" | "png";

// Embed the chart fonts so the saved artwork also works offline.
async function fontFace(family: string, file: string) {
  const response = await fetch(`/fonts/${file}-latin.woff2`);
  if (!response.ok) throw new Error(`Could not load ${family}`);
  const font = await response.blob();
  const reader = new FileReader();
  const url = await new Promise<string>((resolve, reject) => {
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(font);
  });
  return `@font-face { font-family: '${family}'; font-weight: 400 700; src: url('${url}'); }`;
}

async function renderPng(xml: string): Promise<Blob> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(xml)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas unavailable");
  context.drawImage(image, 0, 0);
  const png = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve));
  if (!png) throw new Error("Could not encode PNG");
  return png;
}

export async function downloadPrince(artwork: SVGSVGElement, format: PrinceFormat) {
  // Keep the viewBox, gradients and native rotations. Strip the card's controls and reveal.
  const svg = artwork.cloneNode(true) as SVGSVGElement;
  svg.querySelectorAll(
    '[data-arrival], [data-dev-grid], [data-inspection="ring"], [data-inspection="sign"], circle[fill="transparent"]',
  ).forEach((node) => node.remove());
  svg.querySelectorAll('[data-inspection="aspect"]').forEach((node) => {
    node.setAttribute("stroke-width", String(CHART_STYLE.aspect.restStroke));
    node.removeAttribute("data-inspection");
  });
  svg.querySelectorAll(".sign-label").forEach((node) => {
    for (const attribute of ["class", "color", "style", "aria-label"]) node.removeAttribute(attribute);
  });
  svg.querySelector(".chart-svg")?.setAttribute("role", "img");
  svg.querySelectorAll(".run-star-arrive, .mark-arrive").forEach((node) => node.removeAttribute("class"));
  svg.querySelectorAll('[role="button"]').forEach((node) => {
    for (const attribute of ["role", "tabindex", "aria-haspopup", "data-hovered"]) node.removeAttribute(attribute);
  });
  if (format === "png") {
    svg.setAttribute("width", String(2 * artwork.viewBox.baseVal.width));
    svg.setAttribute("height", String(2 * artwork.viewBox.baseVal.height));
  }
  svg.style.setProperty("--serif", getComputedStyle(artwork).getPropertyValue("--serif"));
  const style = document.createElementNS("http://www.w3.org/2000/svg", "style");
  const fonts = await Promise.all([
    fontFace("Alegreya", "alegreya"),
    fontFace("Cormorant Garamond", "cormorant-garamond"),
  ]);
  style.textContent = `${fonts.join("\n")}
    text {
      font-family: 'Cormorant Garamond', 'Noto Sans Symbols 2', 'Segoe UI Symbol', 'Apple Symbols', serif;
      font-variant-emoji: text;
      text-rendering: optimizeLegibility;
      -webkit-font-smoothing: antialiased;
    }`;
  svg.prepend(style);

  // XMLSerializer declares the root namespace itself.
  svg.removeAttribute("xmlns");
  const xml = new XMLSerializer().serializeToString(svg);
  const file = format === "png" ? await renderPng(xml) : new Blob([xml], { type: "image/svg+xml;charset=utf-8" });
  const link = document.createElement("a");
  link.download = `space-prince.${format}`;
  link.href = URL.createObjectURL(file);
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 0);
}
