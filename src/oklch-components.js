import { getCleanCtx, initCanvasSize } from "./canvas.js";
import { build, canvasFormat, fastFormat } from "./colors.js";

/**
 * @typedef {Object} ChannelValues
 * @property {number} [l]
 * @property {number} [c]
 * @property {number} [h]
 * @property {number} [a]
 */

/**
 * Base for channel controls: range slider + numeric input + optional canvas gradient.
 * @abstract
 * @extends HTMLElement
 */
class OklchChannel extends HTMLElement {
	constructor() {
		super();
		/** @protected @type {HTMLInputElement|null} */
		this.rangeInput = null;
		/** @protected @type {HTMLInputElement|null} */
		this.numericInput = null;
		/** @protected @type {HTMLCanvasElement|null} */
		this.canvas = null;
		/** @protected @type {number} */
		this._value = 0;
	}

	connectedCallback() {
		this.render();
		this.setupInputs();
	}

	static get observedAttributes() {
		return ["value"];
	}

	/**
	 * @param {string} name
	 * @param {string|null} oldValue
	 * @param {string|null} newValue
	 */
	attributeChangedCallback(name, oldValue, newValue) {
		if (name === "value" && oldValue !== newValue) {
			this._value = parseFloat(newValue ?? "") || this.defaultValue;
			this.updateInputs();
		}
	}

	get value() {
		return this._value;
	}

	/** @param {number} val */
	set value(val) {
		this._value = this.clampValue(val);
		this.setAttribute("value", String(this._value));
		this.updateInputs();
		this.dispatchEvent(
			new CustomEvent(this.eventName, {
				detail: { value: this._value },
				bubbles: true,
			}),
		);
	}

	/**
	 * @abstract
	 * @protected
	 * @param {number} val
	 * @returns {number}
	 */
	clampValue(_val) {
		throw new Error("clampValue must be implemented by subclasses");
	}

	/**
	 * @abstract
	 * @protected
	 * @returns {void}
	 */
	paintGradient() {
		throw new Error("paintGradient must be implemented by subclasses");
	}

	/** @protected */
	get hasCanvas() {
		return true;
	}

	render() {
		const value = this.getAttribute("value") || String(this.defaultValue);
		this._value = parseFloat(value);
		const labelId = `${this.label.toLowerCase()}-input`;

		this.innerHTML = `
			<label for="${labelId}">${this.label}</label>
			<input type="number"
				id="${labelId}"
				min="${this.min}"
				max="${this.max}"
				step="${this.numericStep}"
				value="${value}">
			${this.hasCanvas ? "<canvas></canvas>" : ""}
			<input type="range"
				min="${this.min}"
				max="${this.max}"
				step="${this.step}"
				aria-labelledby="${labelId}"
				value="${value}"
				tabindex="-1">
		`;
	}

	setupInputs() {
		const rangeInput = this.querySelector('input[type="range"]');
		const numericInput = this.querySelector('input[type="number"]');

		if (
			!(rangeInput instanceof HTMLInputElement) ||
			!(numericInput instanceof HTMLInputElement)
		) {
			throw new Error("Channel requires both range and numeric inputs");
		}

		this.rangeInput = rangeInput;
		this.numericInput = numericInput;

		if (this.hasCanvas) {
			const canvas = this.querySelector("canvas");
			if (canvas && !(canvas instanceof HTMLCanvasElement)) {
				throw new Error("Expected canvas element");
			}
			this.canvas = canvas || null;
		} else {
			this.canvas = null;
		}

		this.rangeInput.addEventListener("input", () => {
			this.value = parseFloat(this.rangeInput.value);
		});

		this.numericInput.addEventListener("input", () => {
			this.value = parseFloat(this.numericInput.value);
		});

		if (this.canvas) this.paintGradient();
	}

	updateInputs() {
		if (!this.rangeInput || !this.numericInput) return;

		this.rangeInput.value = String(this._value);
		if (parseFloat(this.numericInput.value) !== this._value) {
			this.numericInput.value = String(this._value);
		}

		if (this.canvas) this.paintGradient();
	}
}

class OklchLightness extends OklchChannel {
	label = "Lightness";
	min = 0;
	max = 1;
	step = 0.0001;
	numericStep = 0.01;
	defaultValue = 0.7;
	eventName = "lightness-change";

	_chroma = 0.1;
	_hue = 286;

	/** @override */
	clampValue(val) {
		return Math.max(0, Math.min(1, val));
	}

	/** @override */
	paintGradient() {
		if (!this.canvas) return;
		const [width, height] = initCanvasSize(this.canvas);
		const ctx = getCleanCtx(this.canvas);

		for (let x = 0; x <= width; x++) {
			const lightness = x / width;
			const color = build(lightness, this._chroma, this._hue);
			ctx.fillStyle = canvasFormat(color);
			ctx.fillRect(x, 0, 1, height);
		}
	}

	/**
	 * @param {number} chroma
	 * @param {number} hue
	 */
	setContext(chroma, hue) {
		this._chroma = chroma;
		this._hue = hue;
		this.paintGradient();
	}
}

class OklchChroma extends OklchChannel {
	label = "Chroma";
	min = 0;
	max = 0.37;
	step = 0.0001;
	numericStep = 0.01;
	defaultValue = 0.1;
	eventName = "chroma-change";

	_lightness = 0.7;
	_hue = 286;

	/** @override */
	clampValue(val) {
		return Math.max(0, Math.min(0.37, val));
	}

	/** @override */
	paintGradient() {
		if (!this.canvas) return;
		const [width, height] = initCanvasSize(this.canvas);
		const ctx = getCleanCtx(this.canvas);

		for (let x = 0; x <= width; x++) {
			const chroma = (0.37 * x) / width;
			const color = build(this._lightness, chroma, this._hue);
			ctx.fillStyle = canvasFormat(color);
			ctx.fillRect(x, 0, 1, height);
		}
	}

	/**
	 * @param {number} lightness
	 * @param {number} hue
	 */
	setContext(lightness, hue) {
		this._lightness = lightness;
		this._hue = hue;
		this.paintGradient();
	}
}

class OklchHue extends OklchChannel {
	label = "Hue";
	min = 0;
	max = 360;
	step = 0.1;
	numericStep = 1;
	defaultValue = 286;
	eventName = "hue-change";

	_lightness = 0.7;
	_chroma = 0.1;

	/** @override */
	clampValue(val) {
		return ((val % 360) + 360) % 360;
	}

	/** @override */
	paintGradient() {
		if (!this.canvas) return;
		const [width, height] = initCanvasSize(this.canvas);
		const ctx = getCleanCtx(this.canvas);

		for (let x = 0; x <= width; x++) {
			const hue = (360 * x) / width;
			const color = build(this._lightness, this._chroma, hue);
			ctx.fillStyle = canvasFormat(color);
			ctx.fillRect(x, 0, 1, height);
		}
	}

	/**
	 * @param {number} lightness
	 * @param {number} chroma
	 */
	setContext(lightness, chroma) {
		this._lightness = lightness;
		this._chroma = chroma;
		this.paintGradient();
	}
}

class OklchAlpha extends OklchChannel {
	label = "Alpha";
	min = 0;
	max = 1;
	step = 0.001;
	numericStep = 0.01;
	defaultValue = 1;
	eventName = "alpha-change";

	/** @override */
	get hasCanvas() {
		return false;
	}

	/** @override */
	clampValue(val) {
		return Math.max(0, Math.min(1, val));
	}

	/** @override */
	paintGradient() {}
}

/**
 * Main color picker element composed of the channel controls.
 */
class OklchPicker extends HTMLElement {
	constructor() {
		super();
		/** @type {OklchLightness|null} */
		this.lightnessControl = null;
		/** @type {OklchChroma|null} */
		this.chromaControl = null;
		/** @type {OklchHue|null} */
		this.hueControl = null;
		/** @type {OklchAlpha|null} */
		this.alphaControl = null;
	}

	connectedCallback() {
		this.render();
		this.setupControls();
	}

	static get observedAttributes() {
		return ["l", "c", "h", "a", "value"];
	}

	/**
	 * @param {string} name
	 * @param {string|null} oldValue
	 * @param {string|null} newValue
	 */
	attributeChangedCallback(name, oldValue, newValue) {
		if (oldValue === newValue) return;

		switch (name) {
			case "l":
				if (this.lightnessControl)
					this.lightnessControl.value = parseFloat(newValue ?? "") || 0.7;
				break;
			case "c":
				if (this.chromaControl)
					this.chromaControl.value = parseFloat(newValue ?? "") || 0.1;
				break;
			case "h":
				if (this.hueControl)
					this.hueControl.value = parseFloat(newValue ?? "") || 286;
				break;
			case "a":
				if (this.alphaControl)
					this.alphaControl.value = parseFloat(newValue ?? "") || 1;
				break;
			case "value":
				if (typeof newValue === "string") this.parseOklchString(newValue);
				break;
		}
	}

	get l() {
		return this.lightnessControl?.value || 0.7;
	}

	get c() {
		return this.chromaControl?.value || 0.1;
	}

	get h() {
		return this.hueControl?.value || 286;
	}

	get a() {
		return this.alphaControl?.value || 1;
	}

	get value() {
		return `oklch(${this.l} ${this.c} ${this.h} / ${this.a})`;
	}

	/** @param {string} oklchString */
	set value(oklchString) {
		this.setAttribute("value", oklchString);
	}

	/** @returns {ChannelValues} */
	getValue() {
		return { l: this.l, c: this.c, h: this.h, a: this.a };
	}

	/** @param {ChannelValues} values */
	setValue(values) {
		if (values.l !== undefined && this.lightnessControl)
			this.lightnessControl.value = values.l;
		if (values.c !== undefined && this.chromaControl)
			this.chromaControl.value = values.c;
		if (values.h !== undefined && this.hueControl)
			this.hueControl.value = values.h;
		if (values.a !== undefined && this.alphaControl)
			this.alphaControl.value = values.a;
	}

	render() {
		const l = this.getAttribute("l") || "0.7";
		const c = this.getAttribute("c") || "0.1";
		const h = this.getAttribute("h") || "286";
		const a = this.getAttribute("a") || "1";

		this.innerHTML = `
			<oklch-lightness value="${l}"></oklch-lightness>
			<oklch-chroma value="${c}"></oklch-chroma>
			<oklch-hue value="${h}"></oklch-hue>
			<oklch-alpha value="${a}"></oklch-alpha>
		`;
	}

	setupControls() {
		this.lightnessControl = this.querySelector("oklch-lightness");
		this.chromaControl = this.querySelector("oklch-chroma");
		this.hueControl = this.querySelector("oklch-hue");
		this.alphaControl = this.querySelector("oklch-alpha");

		if (
			!this.lightnessControl ||
			!this.chromaControl ||
			!this.hueControl ||
			!this.alphaControl
		) {
			throw new Error("Picker is missing one or more channel controls");
		}

		this.updateAlphaGradient();

		this.addEventListener(
			"lightness-change",
			/** @param {CustomEvent<{value: number}>} event */ (event) => {
				const { value } = event.detail;
				this.setAttribute("l", String(value));
				this.chromaControl.setContext(value, this.h);
				this.hueControl.setContext(value, this.c);
				this.emitChange();
			},
		);

		this.addEventListener(
			"chroma-change",
			/** @param {CustomEvent<{value: number}>} event */ (event) => {
				const { value } = event.detail;
				this.setAttribute("c", String(value));
				this.lightnessControl.setContext(value, this.h);
				this.hueControl.setContext(this.l, value);
				this.emitChange();
			},
		);

		this.addEventListener(
			"hue-change",
			/** @param {CustomEvent<{value: number}>} event */ (event) => {
				const { value } = event.detail;
				this.setAttribute("h", String(value));
				this.lightnessControl.setContext(this.c, value);
				this.chromaControl.setContext(this.l, value);
				this.emitChange();
			},
		);

		this.addEventListener(
			"alpha-change",
			/** @param {CustomEvent<{value: number}>} event */ (event) => {
				const { value } = event.detail;
				this.setAttribute("a", String(value));
				this.emitChange();
			},
		);
	}

	/**
	 * @param {string} value
	 */
	parseOklchString(value) {
		const match = value.match(/oklch\(([^)]+)\)/);
		if (!match) return;

		const parts = match[1].split(/[\s/]+/);
		if (parts.length >= 3) {
			this.setAttribute("l", parts[0] || "0.7");
			this.setAttribute("c", parts[1] || "0.1");
			this.setAttribute("h", parts[2] || "286");
			if (parts.length > 3) this.setAttribute("a", parts[3] || "1");
		}
	}

	emitChange() {
		this.updateAlphaGradient();
		this.dispatchEvent(
			new CustomEvent("change", {
				detail: {
					l: this.l,
					c: this.c,
					h: this.h,
					a: this.a,
					value: this.value,
				},
				bubbles: true,
			}),
		);
	}

	updateAlphaGradient() {
		const color = build(this.l, this.c, this.h);
		this.style.setProperty(
			"--range-a-from",
			fastFormat({ ...color, alpha: 0 }),
		);
		this.style.setProperty("--range-a-to", fastFormat({ ...color, alpha: 1 }));
	}
}

customElements.define("oklch-lightness", OklchLightness);
customElements.define("oklch-chroma", OklchChroma);
customElements.define("oklch-hue", OklchHue);
customElements.define("oklch-alpha", OklchAlpha);
customElements.define("oklch-picker", OklchPicker);
