import { z } from "zod";

export const solutionModes = [
  "solid",
  "dilution",
  "molarity",
  "percent",
] as const;
export type SolutionMode = (typeof solutionModes)[number];
export type SolutionValues = Record<string, string>;

export interface SolutionResult {
  value: number;
  unit: string;
  formula: string;
  substitution: string;
  summary: string;
}

const positive = z.coerce.number().finite().positive("Enter a positive number");

function value(values: SolutionValues, key: string): number {
  const parsed = positive.safeParse(values[key]);
  if (!parsed.success) {
    throw new Error(parsed.error.issues[0]?.message ?? `${key} is required`);
  }
  return parsed.data;
}

function volumeInLiters(values: SolutionValues, key = "volume"): number {
  const amount = value(values, key);
  return values.volumeUnit === "L" ? amount : amount / 1000;
}

function format(number: number): string {
  return Number(number.toPrecision(6)).toString();
}

function ensurePositiveResult(number: number): number {
  if (!Number.isFinite(number) || number <= 0) {
    throw new Error("Calculation result is outside the supported numeric range");
  }
  return number;
}

export function calculateSolution(
  mode: SolutionMode,
  values: SolutionValues,
): SolutionResult {
  if (mode === "solid") {
    const molarity = value(values, "molarity");
    const liters = volumeInLiters(values);
    const molarMass = value(values, "molarMass");
    const result = ensurePositiveResult(molarity * liters * molarMass);
    return {
      value: result,
      unit: "g",
      formula: "mass = M × V(L) × Mr",
      substitution: `${format(molarity)} × ${format(liters)} × ${format(molarMass)}`,
      summary: `${format(result)} g solid`,
    };
  }

  if (mode === "dilution") {
    const fields = ["c1", "v1", "c2", "v2"] as const;
    const missing = fields.filter((field) => !values[field]?.trim());
    if (missing.length !== 1) {
      throw new Error("Leave exactly one dilution value blank to solve it");
    }
    const missingField = missing[0];
    const c1 = missingField === "c1" ? 0 : value(values, "c1");
    const v1 = missingField === "v1" ? 0 : value(values, "v1");
    const c2 = missingField === "c2" ? 0 : value(values, "c2");
    const v2 = missingField === "v2" ? 0 : value(values, "v2");
    const solved = ensurePositiveResult(
      missingField === "c1"
        ? (c2 * v2) / v1
        : missingField === "v1"
          ? (c2 * v2) / c1
          : missingField === "c2"
            ? (c1 * v1) / v2
            : (c1 * v1) / c2,
    );
    const units: Record<(typeof fields)[number], string> = {
      c1: "M",
      v1: "mL",
      c2: "M",
      v2: "mL",
    };
    const substitution = `${format(c1 || solved)} × ${format(v1 || solved)} = ${format(c2 || solved)} × ${format(v2 || solved)}`;
    return {
      value: solved,
      unit: units[missingField],
      formula: "C1 × V1 = C2 × V2",
      substitution,
      summary: `${missingField.toUpperCase()} = ${format(solved)} ${units[missingField]}`,
    };
  }

  if (mode === "molarity") {
    const mass = value(values, "mass");
    const molarMass = value(values, "molarMass");
    const liters = volumeInLiters(values);
    const result = ensurePositiveResult(mass / molarMass / liters);
    return {
      value: result,
      unit: "M",
      formula: "M = (mass / Mr) / V(L)",
      substitution: `(${format(mass)} / ${format(molarMass)}) / ${format(liters)}`,
      summary: `${format(result)} M`,
    };
  }

  const soluteMass = value(values, "soluteMass");
  const milliliters =
    values.volumeUnit === "L"
      ? value(values, "volume") * 1000
      : value(values, "volume");
  const result = ensurePositiveResult((soluteMass / milliliters) * 100);
  return {
    value: result,
    unit: "% w/v",
    formula: "% w/v = (solute mass / solution volume) × 100",
    substitution: `(${format(soluteMass)} / ${format(milliliters)}) × 100`,
    summary: `${format(result)}% w/v`,
  };
}
