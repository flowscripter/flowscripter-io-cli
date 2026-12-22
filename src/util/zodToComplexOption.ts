import {
  type ComplexOption,
  ComplexValueTypeName,
  type Option,
  ValueTypeName,
} from "@flowscripter/dynamic-cli-framework";
import type { ZodType } from "zod";

interface ZodNode {
  readonly def: {
    readonly type: string;
    readonly innerType?: ZodNode;
    readonly element?: ZodNode;
    readonly entries?: Record<string, string>;
    readonly defaultValue?: unknown;
  };
  readonly shape?: Record<string, ZodNode>;
  meta(): Record<string, unknown> | undefined;
}

interface Unwrapped {
  readonly node: ZodNode;
  readonly isOptional: boolean;
  readonly isSecret: boolean;
  readonly description: string | undefined;
  readonly defaultValue: unknown;
}

function unwrap(node: ZodNode): Unwrapped {
  let isOptional = false;
  let isSecret = node.meta()?.secret === true;
  let description = node.meta()?.description as string | undefined;
  let defaultValue: unknown;
  while (node.def.type === "optional" || node.def.type === "default") {
    isOptional = true;
    if (node.def.type === "default" && defaultValue === undefined) {
      defaultValue = node.def.defaultValue;
    }
    node = node.def.innerType as ZodNode;
    isSecret ||= node.meta()?.secret === true;
    description ??= node.meta()?.description as string | undefined;
  }
  return { node, isOptional, isSecret, description, defaultValue };
}

function toOption(name: string, schema: ZodNode): Option | ComplexOption {
  const { node, isOptional, isSecret, description, defaultValue } =
    unwrap(schema);
  const base = {
    name,
    description: description ?? name,
    ...(isOptional ? { isOptional } : {}),
  };
  const scalar = {
    ...base,
    ...(defaultValue === undefined
      ? {}
      : { defaultValue: defaultValue as string | number | boolean }),
  };
  switch (node.def.type) {
    case "string":
      return {
        ...scalar,
        type: isSecret ? ValueTypeName.SECRET : ValueTypeName.STRING,
      };
    case "number":
      return {
        ...scalar,
        type: isSecret ? ValueTypeName.SECRET : ValueTypeName.NUMBER,
      };
    case "boolean":
      return { ...scalar, type: ValueTypeName.BOOLEAN };
    case "enum":
      return {
        ...scalar,
        type: ValueTypeName.STRING,
        allowableValues: Object.values(node.def.entries ?? {}),
      };
    case "object":
      return {
        ...base,
        type: ComplexValueTypeName.COMPLEX,
        properties: toOptions(node),
      };
    case "array": {
      const element = unwrap(node.def.element as ZodNode).node;
      if (element.def.type !== "object") {
        throw new Error(
          `Unsupported array element type "${element.def.type}" for "${name}"`,
        );
      }
      return {
        ...base,
        type: ComplexValueTypeName.COMPLEX,
        isArray: true,
        properties: toOptions(element),
      };
    }
    default:
      throw new Error(
        `Unsupported schema type "${node.def.type}" for "${name}"`,
      );
  }
}

function toOptions(node: ZodNode): ReadonlyArray<Option | ComplexOption> {
  return Object.entries(node.shape ?? {})
    .filter(([, child]) => unwrap(child).node.def.type !== "record")
    .map(([name, child]) => toOption(name, child));
}

/**
 * Converts the fields of a Zod object schema into `ComplexOption` properties:
 * strings, numbers and booleans become single-value options (`SECRET` when
 * marked `.meta({ secret: true })`), enums become strings with allowable
 * values, nested objects become nested `ComplexOption`s and arrays of objects
 * become array `ComplexOption`s. Optional and defaulted fields are optional,
 * and a scalar field's `.default(...)` value becomes its `defaultValue`.
 * A field's `.describe()` text is its description, defaulting to its name.
 * Record fields (free-form key/value maps) have no command line form and are
 * left out.
 */
export function zodToComplexOption(
  schema: ZodType,
): ReadonlyArray<Option | ComplexOption> {
  const { node } = unwrap(schema as unknown as ZodNode);
  if (node.def.type !== "object") {
    throw new Error(`Expected an object schema, got "${node.def.type}"`);
  }
  return toOptions(node);
}
