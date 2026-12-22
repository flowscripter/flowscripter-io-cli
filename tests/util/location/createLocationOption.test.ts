import { describe, expect, test } from "bun:test";
import {
  type ComplexOption,
  ComplexValueTypeName,
  ValueTypeName,
} from "@flowscripter/dynamic-cli-framework";
import type { ProviderRegistry } from "@flowscripter/pluggable-io-framework";
import type { IOProviderFactory } from "@flowscripter/pluggable-io-framework-api";
import type { ValidationContext } from "@flowscripter/dynamic-cli-framework-api";
import { z } from "zod";
import {
  createLocationOption,
  type TargetKind,
} from "../../../src/util/location/createLocationOption.ts";

const factories: Record<string, Partial<IOProviderFactory>> = {
  file: {
    locationSchema: z.object({
      path: z.string().default("/"),
      filename: z.string().optional(),
      pattern: z.string().optional(),
    }),
  },
  https: { locationSchema: z.object({ url: z.string() }) },
  s3: {
    locationSchema: z.object({
      bucket: z.string(),
      secretAccessKey: z.string().optional().meta({ secret: true }),
    }),
  },
};

function createRegistry(protocols: string[]): ProviderRegistry {
  return {
    getProtocols: () => protocols,
    getFactory: (protocol: string) => factories[protocol],
  } as unknown as ProviderRegistry;
}

const registry = createRegistry(Object.keys(factories));
const allKinds: TargetKind[] = ["entry", "container", "pattern"];

const validationContext = {} as ValidationContext;

function group(option: ComplexOption, protocol: string): ComplexOption {
  return option.properties.find(
    (property) => property.name === protocol,
  ) as ComplexOption;
}

describe("createLocationOption", () => {
  test("is discriminated by protocol with one required group per protocol", () => {
    const option = createLocationOption(
      registry,
      "source",
      "Source location",
      allKinds,
    );

    expect(option.name).toBe("source");
    expect(option.type).toBe(ComplexValueTypeName.COMPLEX);
    expect(option.discriminator).toBe("protocol");
    expect(option.isOptional).toBeUndefined();
    expect(option.properties).toEqual([
      {
        name: "protocol",
        description: "Protocol of the location",
        type: ValueTypeName.STRING,
        allowableValues: ["file", "https", "s3"],
      },
      {
        name: "file",
        description: "Location fields for the file protocol",
        type: ComplexValueTypeName.COMPLEX,
        properties: [
          {
            name: "path",
            description: "path",
            type: ValueTypeName.STRING,
            isOptional: true,
            defaultValue: "/",
          },
          {
            name: "filename",
            description: "filename",
            type: ValueTypeName.STRING,
            isOptional: true,
          },
          {
            name: "pattern",
            description: "pattern",
            type: ValueTypeName.STRING,
            isOptional: true,
          },
        ],
      },
      {
        name: "https",
        description: "Location fields for the https protocol",
        type: ComplexValueTypeName.COMPLEX,
        properties: [
          { name: "url", description: "url", type: ValueTypeName.STRING },
        ],
      },
      {
        name: "s3",
        description: "Location fields for the s3 protocol",
        type: ComplexValueTypeName.COMPLEX,
        properties: [
          { name: "bucket", description: "bucket", type: ValueTypeName.STRING },
          {
            name: "secretAccessKey",
            description: "secretAccessKey",
            type: ValueTypeName.SECRET,
            isOptional: true,
          },
        ],
      },
    ]);
  });

  test("an entry-only location requires filename and offers no pattern", () => {
    const file = group(
      createLocationOption(registry, "location", "Location", ["entry"]),
      "file",
    );

    expect(file.properties.map((property) => property.name)).toEqual([
      "path",
      "filename",
    ]);
    expect(file.properties[1]).toEqual({
      name: "filename",
      description: "filename",
      type: ValueTypeName.STRING,
    });
  });

  test("an entry or container location offers no pattern and keeps filename optional", () => {
    const file = group(
      createLocationOption(registry, "location", "Location", [
        "entry",
        "container",
      ]),
      "file",
    );

    expect(file.properties.map((property) => property.name)).toEqual([
      "path",
      "filename",
    ]);
    expect(file.properties[1]?.isOptional).toBe(true);
  });

  test("a group without the convention's fields is the same for every set of kinds", () => {
    const kindSets: TargetKind[][] = [
      ["entry"],
      ["entry", "container"],
      allKinds,
    ];
    for (const kinds of kindSets) {
      const option = createLocationOption(
        registry,
        "location",
        "Location",
        kinds,
      );
      expect(group(option, "https").properties).toEqual([
        { name: "url", description: "url", type: ValueTypeName.STRING },
      ]);
      expect(
        group(option, "s3").properties.map((property) => property.name),
      ).toEqual(["bucket", "secretAccessKey"]);
    }
  });

  test("is optional with an empty protocol list when no provider is installed", () => {
    const option = createLocationOption(
      createRegistry([]),
      "location",
      "Location",
      ["entry"],
    );

    expect(option.isOptional).toBe(true);
    expect(option.discriminator).toBe("protocol");
    expect(option.properties).toEqual([
      {
        name: "protocol",
        description: "Protocol of the location",
        type: ValueTypeName.STRING,
        allowableValues: [],
      },
    ]);
  });

  test("validates the selected protocol's group against its location schema", () => {
    const { validate } = createLocationOption(
      registry,
      "source",
      "Source location",
      allKinds,
    );

    expect(validate?.({ protocol: "file" }, validationContext)).toBeUndefined();
    expect(
      validate?.({ protocol: "s3", s3: { bucket: "b" } }, validationContext),
    ).toBeUndefined();
    expect(
      validate?.({ protocol: "s3", file: { path: "/" } }, validationContext),
    ).toStartWith("Invalid s3 location: bucket:");
    expect(validate?.({ protocol: "ftp" }, validationContext)).toBe(
      'No provider installed for protocol "ftp"',
    );
  });
});
