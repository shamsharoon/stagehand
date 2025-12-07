import { tool } from "ai";
import { z } from "zod";
import type { V3 } from "../../v3";
import type { Action } from "../../types/public/methods";
import { StagehandInvalidArgumentError } from "../../types/public/sdkErrors";

export const createFillFormTool = (v3: V3, executionModel?: string) =>
  tool({
    description: `📝 FORM FILL - MULTI-FIELD INPUT TOOL\nFor any form with 2+ inputs/textareas. Faster than individual typing.`,
    inputSchema: z.object({
      fields: z
        .array(
          z.object({
            action: z
              .string()
              .describe(
                'Description of typing action, e.g. "type foo into the email field"',
              ),
            value: z.string().describe("Text to type into the target"),
          }),
        )
        .min(1, "Provide at least one field to fill"),
    }),
    execute: async ({ fields }) => {
      v3.logger({
        category: "agent",
        message: `Agent calling tool: fillForm`,
        level: 1,
        auxiliary: {
          arguments: {
            value: JSON.stringify(fields),
            type: "object",
          },
        },
      });
      const instruction = `Return observation results for the following actions: ${fields
        .map((f) => f.action)
        .join(", ")}`;

      const observeOptions = executionModel
        ? { model: executionModel }
        : undefined;
      const observeResults = await v3.observe(instruction, observeOptions);

      const completed = [] as unknown[];
      if (observeResults.length < fields.length) {
        throw new StagehandInvalidArgumentError(
          `fillForm: found ${observeResults.length} actions for ${fields.length} fields`,
        );
      }

      const hydratedActions: Action[] = fields.map((field, i) => {
        const res = observeResults[i];
        const args = Array.isArray(res.arguments) ? [...res.arguments] : [];
        if (field.value !== undefined) {
          if (args.length === 0) {
            args.push(field.value);
          } else {
            args[0] = field.value;
          }
        }
        return { ...res, arguments: args };
      });

      const replayableActions: Action[] = [];
      for (const action of hydratedActions) {
        const actResult = await v3.act(action);
        completed.push(actResult);
        if (Array.isArray(actResult.actions)) {
          replayableActions.push(...(actResult.actions as Action[]));
        }
      }
      v3.recordAgentReplayStep({
        type: "fillForm",
        fields,
        observeResults: hydratedActions,
        actions: replayableActions,
      });
      return {
        success: true,
        actions: completed,
        playwrightArguments: replayableActions,
      };
    },
  });
