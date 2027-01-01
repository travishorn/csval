import { test, expect } from "vitest";
import { parseCsv } from "../src/parseCsv.js";
import { validate } from "../src/validate.js";

test("validates a valid CSV string with no rules", async () => {
  const parsed = await parseCsv("name,age\nJohn,30");
  const valid = await validate(parsed);
  expect(valid).toBe(true);
});

test("validates a valid CSV string with empty rules", async () => {
  const parsed = await parseCsv("name,age\nJohn,30");
  const valid = await validate(parsed, {});
  expect(valid).toBe(true);
});

test("validates a valid CSV string with rules", async () => {
  const parsed = await parseCsv("name,age\nJohn,30");

  const rules = {
    properties: {
      age: {
        type: "number",
      },
    },
    required: ["age"],
  };

  const valid = await validate(parsed, rules);
  expect(valid).toBe(true);
});

test("validates a valid CSV string with a boolean", async () => {
  const parsed = await parseCsv("name,active\nJohn,true");

  const rules = {
    properties: {
      active: {
        type: "boolean",
      },
    },
  };

  const valid = await validate(parsed, rules);
  expect(valid).toBe(true);
});

test('validates rules with the optional type:"object" property', async () => {
  const parsed = await parseCsv("name,age\nJohn,30");

  const rules = {
    type: "object",
    properties: {
      age: {
        type: "number",
      },
    },
    required: ["age"],
  };

  const valid = await validate(parsed, rules);
  expect(valid).toBe(true);
});

test("throws an error when validation fails", async () => {
  const parsed = await parseCsv("name,age\nJohn,30");

  const rules = {
    properties: {
      salary: {
        type: "number",
      },
    },
    required: ["salary"],
  };

  await expect(validate(parsed, rules)).rejects.toThrow(
    "Row 2: must have required property 'salary'",
  );
});

test("throws an error when validation fails on multiple rows", async () => {
  const parsed = await parseCsv("name,age\nJohn,30\nJane,abc");

  const rules = {
    properties: {
      age: {
        type: "number",
      },
      salary: {
        type: "number",
      },
    },
    required: ["salary"],
  };

  await expect(validate(parsed, rules)).rejects.toThrow(
    "Row 2: must have required property 'salary'\nRow 3: must have required property 'salary'\nRow 3: 'age' must be number",
  );
});

test("throws an error when multiple checks fail on the same row", async () => {
  const parsed = await parseCsv("name,age,salary\nJohn,-10,abc");

  const rules = {
    properties: {
      age: {
        type: "number",
        minimum: 0,
      },
      salary: {
        type: "number",
      },
    },
  };

  await expect(validate(parsed, rules)).rejects.toThrow(
    "Row 2: 'age' must be >= 0\nRow 2: 'salary' must be number",
  );
});

test("throws an error when extra properties are specified while additionalProperties is set to false", async () => {
  const parsed = await parseCsv("name,age,salary\nJohn,10,5000");

  const rules = {
    properties: {
      age: {
        type: "number",
        minimum: 0,
      },
      salary: {
        type: "number",
      },
    },
    additionalProperties: false,
  };

  await expect(validate(parsed, rules)).rejects.toThrow(
    "Row 2: property 'name' is not allowed",
  );
});

test("names the column for every rule on a column", async () => {
  const parsed = await parseCsv("item,qty,unit\nbolt,500,xx");

  const rules = {
    properties: {
      item: {
        type: "string",
        pattern: "^[A-Z]",
      },
      qty: {
        type: "number",
        maximum: 100,
      },
      unit: {
        enum: ["EA", "KG"],
      },
    },
  };

  await expect(validate(parsed, rules)).rejects.toThrow(
    "Row 2: 'item' must match pattern \"^[A-Z]\"\nRow 2: 'qty' must be <= 100\nRow 2: 'unit' must be equal to one of the allowed values",
  );
});

test("validates more than one file with the same rules when they have an $id", async () => {
  const rules = {
    $id: "https://example.com/stock.json",
    properties: {
      qty: {
        type: "number",
      },
    },
  };

  const first = await parseCsv("item,qty\nbolt,5");
  const second = await parseCsv("item,qty\nnut,7");

  expect(await validate(first, rules)).toBe(true);
  expect(await validate(second, rules)).toBe(true);
});
