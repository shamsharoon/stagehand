import { test, expect } from "@playwright/test";
import { createFillFormTool } from "../agent/tools/v3-fillform";
import type { Action } from "../types/public/methods";
import type { V3 } from "../v3";

test.describe("fillForm tool", () => {
  test("forwards provided values into act calls (currently missing)", async () => {
    const observeResults: Action[] = [
      {
        selector: "xpath=//input[@id='name']",
        description: "name input",
        method: "fill",
        arguments: [],
      },
      {
        selector: "xpath=//input[@id='email']",
        description: "email input",
        method: "fill",
        arguments: [],
      },
    ];

    const actCalls: Action[] = [];

    const v3Mock: Partial<V3> = {
      logger: () => {},
      observe: (async (..._args: unknown[]) => observeResults) as V3["observe"],
      act: (async (action: string | Action, _options?: unknown) => {
        const normalized =
          typeof action === "string" ? ({ method: "fill" } as Action) : action;
        actCalls.push(normalized);
        return { success: true, actions: [normalized] };
      }) as V3["act"],
      recordAgentReplayStep: () => {},
    };

    const fillForm = createFillFormTool(v3Mock as V3) as any;

    await fillForm.execute({
      fields: [
        { action: "type into the name field", value: "Alice" },
        { action: "type into the email field", value: "alice@example.com" },
      ],
    });

    expect(actCalls).toHaveLength(2);
    // Desired: typed values should reach act(). Current implementation omits them.
    expect(actCalls[0]?.arguments?.[0]).toBe("Alice");
    expect(actCalls[1]?.arguments?.[0]).toBe("alice@example.com");
  });

  test("fails when observations do not cover all requested fields", async () => {
    const observeResults: Action[] = [
      {
        selector: "xpath=//input[@id='only']",
        description: "only field",
        method: "fill",
        arguments: [],
      },
    ];

    const v3Mock: Partial<V3> = {
      logger: () => {},
      observe: (async (..._args: unknown[]) => observeResults) as V3["observe"],
      act: (async (_action: string | Action, _options?: unknown) => ({
        success: true,
        actions: [],
      })) as V3["act"],
      recordAgentReplayStep: () => {},
    };

    const fillForm = createFillFormTool(v3Mock as V3) as any;

    await expect(
      fillForm.execute({
        fields: [
          { action: "type first", value: "One" },
          { action: "type second", value: "Two" },
        ],
      }),
    ).rejects.toThrow();
  });
});
