import type { SubCommand } from "@flowscripter/dynamic-cli-framework";
import {
  PermanentIOError,
  TransientIOError,
} from "@flowscripter/pluggable-io-framework-api";

/**
 * Wraps a command so that an IO error thrown by a provider plugin is reported
 * with its class: a `PermanentIOError` will fail again, a `TransientIOError`
 * may succeed on retry. Other errors are passed through unchanged.
 */
export function classifyIOErrors(command: SubCommand): SubCommand {
  return {
    ...command,
    async execute(context, argumentValues) {
      try {
        await command.execute(context, argumentValues);
      } catch (error) {
        if (error instanceof PermanentIOError) {
          throw new Error(`Permanent IO error: ${error.message}`, {
            cause: error,
          });
        }
        if (error instanceof TransientIOError) {
          throw new Error(
            `Transient IO error, retrying may succeed: ${error.message}`,
            {
              cause: error,
            },
          );
        }
        throw error;
      }
    },
  };
}
