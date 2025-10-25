/**
 * Canvas utilities for OKLCH components
 */

/**
 * Detect if browser supports P3 color space
 * @returns {boolean}
 */
function supportsP3() {
	try {
		const canvas = document.createElement("canvas");
		const ctx = canvas.getContext("2d", { colorSpace: "display-p3" });
		return ctx !== null;
	} catch {
		return false;
	}
}

const hasP3 = supportsP3();

/**
 * Get a clean canvas context with appropriate color space
 * @param {HTMLCanvasElement} canvas
 * @returns {CanvasRenderingContext2D}
 */
export function getCleanCtx(canvas) {
	const ctx = canvas.getContext("2d", {
		colorSpace: hasP3 ? "display-p3" : "srgb",
	});
	if (!ctx) {
		throw new Error("Canvas 2D context not available");
	}
	ctx.clearRect(0, 0, canvas.width, canvas.height);
	return ctx;
}

/**
 * Initialize canvas size based on device pixel ratio
 * @param {HTMLCanvasElement} canvas
 * @returns {[number, number]}
 */
export function initCanvasSize(canvas) {
	const pixelRatio = Math.ceil(window.devicePixelRatio);
	const canvasSize = canvas.getBoundingClientRect();
	const width = canvasSize.width * pixelRatio;
	const height = canvasSize.height * pixelRatio;
	canvas.width = width;
	canvas.height = height;
	return [width, height];
}
