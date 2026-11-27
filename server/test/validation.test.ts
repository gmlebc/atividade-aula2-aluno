import { HttpError } from "../src/errors";
import {
  parseId,
  positiveInteger,
  validateBody,
  validateName,
} from "../src/validation";

// Verifica se a função lança um HttpError com statusCode 400.
function expectBadRequest(action: () => unknown) {
  expect(action).toThrow(HttpError);
  expect(action).toThrow(expect.objectContaining({ statusCode: 400 }));
}

describe("positiveInteger", () => {
  test.each([1, 2147483647])("retorna o próprio número para %p", (value) => {
    expect(positiveInteger(value, "RA")).toBe(value);
  });

  test.each([0, -1, 1.5, NaN, Infinity, 2147483648, "123", null, undefined])(
    "rejeita %p com erro 400",
    (value) => {
      expectBadRequest(() => positiveInteger(value, "RA"));
    },
  );
});

describe("parseId", () => {
  test.each([
    ["1", 1],
    ["2147483647", 2147483647],
  ])("converte %p para o número %p", (value, expected) => {
    expect(parseId(value, "RA")).toBe(expected);
  });

  test.each(["1abc", "1.2", "1e2", "", "-1", "0", "2147483648", 123])(
    "rejeita %p com erro 400",
    (value) => {
      expectBadRequest(() => parseId(value, "RA"));
    },
  );
});

describe("validateName", () => {
  test.each(["Ana", "a".repeat(100)])("retorna o nome válido %p", (value) => {
    expect(validateName(value)).toBe(value);
  });

  test.each(["", "ab", "   ", " a ", "a".repeat(101), 123, null, undefined])(
    "rejeita %p com erro 400",
    (value) => {
      expectBadRequest(() => validateName(value));
    },
  );
});

describe("validateBody", () => {
  test("retorna a mesma referência de um objeto congelado, sem modificá-lo", () => {
    const body = Object.freeze({ name: "Ana" });

    const result = validateBody(body);

    expect(result).toBe(body);
    expect(result).toStrictEqual({ name: "Ana" });
  });

  test.each([null, undefined, [], "Ana", 12])(
    "rejeita %p com erro 400",
    (value) => {
      expectBadRequest(() => validateBody(value));
    },
  );

  test("aceita campos extras e retorna a mesma referência sem alterar o objeto", () => {
    const body = { name: "Ana", extra: true };

    const result = validateBody(body);

    expect(result).toBe(body);
    expect(result).toStrictEqual({ name: "Ana", extra: true });
  });
});
