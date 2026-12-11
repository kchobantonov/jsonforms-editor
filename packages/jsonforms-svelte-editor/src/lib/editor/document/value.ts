import { transferIdentities } from "./identity.js";
import type { JsonValue } from "./types.js";

export type ObjectValue = { [key: string]: JsonValue };

export const clone = <T>(value: T): T => {
  const copy = JSON.parse(JSON.stringify(value));
  transferIdentities(value, copy);
  return copy;
};
export const object = (value: unknown): ObjectValue =>
  value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as ObjectValue)
    : {};
