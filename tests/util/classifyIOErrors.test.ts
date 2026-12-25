import { describe, expect, test } from "bun:test";
import type { Context, SubCommand } from "@flowscripter/dynamic-cli-framework";
import {
  PermanentIOError,
  TransientIOError,
} from "@flowscripter/pluggable-io-framework-api";
import { classifyIOErrors } from "../../src/util/classifyIOErrors.ts";

function failingCommand(error: Error): SubCommand {
  return {
    name: "fail",
    options: [],
    positionals: [],
    execute: () => Promise.reject(error),
  };
}

async function errorOf(command: SubCommand): Promise<Error> {
  try {
    await command.execute({} as Context, {});
  } catch (error) {
    return error as Error;
  }
  throw new Error("expected the command to fail");
}

describe("classifyIOErrors", () => {
  test("keeps the command's other fields", () => {
    const command = failingCommand(new Error("x"));
    expect(classifyIOErrors(command).name).toBe("fail");
  });

  test("reports a PermanentIOError as permanent", async () => {
    const cause = new PermanentIOError("missing");
    const error = await errorOf(classifyIOErrors(failingCommand(cause)));
    expect(error.message).toBe("Permanent IO error: missing");
    expect(error.cause).toBe(cause);
  });

  test("reports a TransientIOError as worth retrying", async () => {
    const cause = new TransientIOError("timeout");
    const error = await errorOf(classifyIOErrors(failingCommand(cause)));
    expect(error.message).toBe(
      "Transient IO error, retrying may succeed: timeout",
    );
    expect(error.cause).toBe(cause);
  });

  test("passes other errors through unchanged", async () => {
    const cause = new Error("Interrupted");
    expect(await errorOf(classifyIOErrors(failingCommand(cause)))).toBe(cause);
  });
});
