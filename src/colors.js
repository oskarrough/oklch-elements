/**
 * Simplified color utilities for standalone OKLCH custom elements
 * Hardcoded to OKLCH color space (no build-time globals)
 */

import { formatRgb as formatRgbFast, modeOklch, useMode } from "culori/fn";

/** @typedef {import('culori/fn').Oklch} Oklch */
/** @typedef {import('culori/fn').Color} Color */

// Register OKLCH mode for conversions
useMode(modeOklch);

/**
 * Build an OKLCH color object
 * @param {number} l
 * @param {number} c
 * @param {number} h
 * @param {number} [alpha=1]
 * @returns {Oklch}
 */
export function build(l, c, h, alpha = 1) {
	return { mode: "oklch", l, c, h, alpha };
}

/**
 * Format color for canvas rendering (RGB format)
 * @param {Color} color
 * @returns {string}
 */
export function canvasFormat(color) {
	return formatRgbFast(color);
}

/**
 * Fast format for CSS output
 * @param {Color} color
 * @returns {string}
 */
export function fastFormat(color) {
	if (color.mode === "oklch") {
		const { l, c, h, alpha } = /** @type {Oklch} */ (color);
		const a =
			alpha !== undefined && alpha < 1 ? ` / ${clean(100 * alpha)}%` : "";
		return `oklch(${clean(l, 4)} ${c} ${h}${a})`;
	}
	return formatRgbFast(color);
}

/**
 * Clean up floating point precision issues
 * @param {number} value
 * @param {number} [precision=2]
 * @returns {number}
 */
function clean(value, precision = 2) {
	return (
		Math.round(parseFloat((value * 10 ** precision).toFixed(precision))) /
		10 ** precision
	);
}
