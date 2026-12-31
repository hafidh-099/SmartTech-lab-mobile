import { evaluate } from "mathjs";

const allowedNames = new Set(["sqrt", "pi", "ans"]);
const expressionCharacters = /^[\d+\-*/^().%! \t\r\n,a-zA-Z]+$/;

export function evaluateExpression(
  expression: string,
  answer = 0,
): number {
  const normalized = expression.replace(/π/g, "pi").trim();
  if (!normalized || !expressionCharacters.test(normalized)) {
    throw new Error("Enter a valid math expression");
  }

  const names = normalized.match(/[A-Za-z]+/g) ?? [];
  if (names.some((name) => !allowedNames.has(name))) {
    throw new Error("Expression contains an unsupported operation");
  }

  const result: unknown = evaluate(normalized, { pi: Math.PI, ans: answer });
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error("The result is not a finite number");
  }
  return result;
}
