import { test, expect } from "@playwright/test";
import { mapToolResultToActions } from "../agent/utils/actionMapping";

test.describe("mapToolResultToActions for fillForm", () => {
  test("should carry typed values into replayable actions (currently missing)", () => {
    const toolResult = {
      output: {
        playwrightArguments: [
          {
            selector: "xpath=//input[@id='name']",
            description: "name input",
            method: "fill",
            arguments: ["Alice"],
          },
        ],
      },
    };

    const args = {
      fields: [{ action: "type name", value: "Alice" }],
    };

    const actions = mapToolResultToActions({
      toolCallName: "fillForm",
      toolResult,
      args,
      reasoning: "hydrate values for replay",
    });

    expect(actions).toHaveLength(2);
    const replayed = actions[1]?.playwrightArguments as {
      arguments?: unknown[];
    };

    // Desired: the replayable action should include the value to type.
    expect(replayed?.arguments?.[0]).toBe("Alice");
  });
});
