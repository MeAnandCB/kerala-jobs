// The report designs. Each turns the same figures into its own slides.
import classic from "./classic.js";
import midnight from "./midnight.js";
import clean from "./clean.js";
import sunrise from "./sunrise.js";

export const DESIGNS = [classic, midnight, clean, sunrise];
export const designOf = (key) => DESIGNS.find((d) => d.key === key) || classic;
