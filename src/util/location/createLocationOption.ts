import {
  type ComplexOption,
  ComplexValueTypeName,
  type Option,
  type Values,
  ValueTypeName,
} from "@flowscripter/dynamic-cli-framework";
import type { ProviderRegistry } from "@flowscripter/pluggable-io-framework";
import { zodToComplexOption } from "../zodToComplexOption.ts";

/** What a command's location may address: one entry, a container or a glob pattern. */
export type TargetKind = "entry" | "container" | "pattern";

/**
 * Shapes a protocol's location fields for the target kinds a command accepts,
 * relying on the `locationSchema` field-name convention: `pattern` is left out
 * unless patterns are accepted, and `filename` is required when only an entry
 * is. Fields with other names, such as `url`, are unchanged.
 */
function shapeGroup(
  properties: ReadonlyArray<Option | ComplexOption>,
  targetKinds: ReadonlyArray<TargetKind>,
): ReadonlyArray<Option | ComplexOption> {
  const entryOnly = targetKinds.length === 1 && targetKinds[0] === "entry";
  return properties
    .filter(
      (property) =>
        property.name !== "pattern" || targetKinds.includes("pattern"),
    )
    .map((property) => {
      if (!entryOnly || property.name !== "filename") {
        return property;
      }
      const { isOptional: _isOptional, ...required } = property;
      return required;
    });
}

/**
 * Builds a location argument discriminated by a `protocol` property,
 * restricted to the installed protocols, with one nested group per protocol
 * holding that protocol's location fields shaped by `targetKinds`, e.g.
 * `--source.protocol=file --source.file.path=/data --source.file.filename=a.txt`.
 * The selected protocol's group is validated against its factory's
 * `locationSchema`. With no protocol installed the option is optional, so the
 * framework neither prompts for it nor reports it missing and the command's
 * `requireProvider` check reports the missing plugin instead.
 */
export function createLocationOption(
  registry: ProviderRegistry,
  name: string,
  description: string,
  targetKinds: ReadonlyArray<TargetKind>,
): ComplexOption {
  const protocols = registry.getProtocols();
  return {
    name,
    description,
    type: ComplexValueTypeName.COMPLEX,
    ...(protocols.length === 0 ? { isOptional: true } : {}),
    discriminator: "protocol",
    properties: [
      {
        name: "protocol",
        description: "Protocol of the location",
        type: ValueTypeName.STRING,
        allowableValues: protocols,
      },
      ...protocols.map((protocol) => ({
        name: protocol,
        description: `Location fields for the ${protocol} protocol`,
        type: ComplexValueTypeName.COMPLEX as const,
        properties: shapeGroup(
          zodToComplexOption(registry.getFactory(protocol)!.locationSchema),
          targetKinds,
        ),
      })),
    ],
    validate: (value) => {
      const location = value as Values;
      const protocol = location.protocol as string;
      const factory = registry.getFactory(protocol);
      if (!factory) {
        return `No provider installed for protocol "${protocol}"`;
      }
      const result = factory.locationSchema.safeParse(location[protocol] ?? {});
      if (result.success) {
        return undefined;
      }
      const issues = result.error.issues.map((issue) =>
        issue.path.length > 0
          ? `${issue.path.join(".")}: ${issue.message}`
          : issue.message,
      );
      return `Invalid ${protocol} location: ${issues.join("; ")}`;
    },
  };
}
