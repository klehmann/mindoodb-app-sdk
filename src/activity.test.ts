import { describe, expect, it } from "vitest";

import {
  activityRulesForDatabase,
  activitySegmentsToText,
  renderMindooDBAppActivityTemplate,
  validateMindooDBAppActivitySpec,
} from "./activity";
import { validateMindooDBAppDefinition } from "./appDefinition";

const TEAMEDIT = {
  subjects: [
    {
      id: "word",
      match: { type: "word" },
      kind: { en: "Word document", de: "Word-Dokument" },
      icon: "file-word",
      fields: ["title", "status"],
      report: ["create", "edit", "delete", "comment"],
      render: {
        edit: { en: "{actor} edited **{title}**", de: "{actor} hat **{title}** bearbeitet" },
      },
      detail: { edit: { en: "{parts} sections · {count} changes" } },
      digest: { en: "{n} documents edited" },
      open: { target: "changes" },
    },
  ],
  parts: [
    { match: { type: "wordChunk" }, subject: "parentId" },
    { match: { type: "wordComment" }, subject: "parentId", as: "comment" },
  ],
};

describe("activity block", () => {
  it("accepts a TeamEdit-like block and keeps it in the app definition", () => {
    expect(validateMindooDBAppActivitySpec(TEAMEDIT)).toEqual({ activity: TEAMEDIT, errors: [] });
    const { definition, errors } = validateMindooDBAppDefinition({
      format: "mindoodb.haven.app",
      formatVersion: 1,
      appId: "teamedit",
      label: "TeamEdit",
      databases: [{ logicalDatabaseId: "docs" }],
      activity: TEAMEDIT,
    });
    expect(errors).toEqual([]);
    expect(definition?.activity?.subjects[0].id).toBe("word");
  });

  it("names what is wrong", () => {
    expect(validateMindooDBAppActivitySpec({ subjects: [] }).errors[0]).toMatch(/1-32 subjects/);
    expect(validateMindooDBAppActivitySpec({ subjects: [{ id: "Word", match: { type: "word" } }] }).errors[0]).toMatch(/\.id/);
    expect(validateMindooDBAppActivitySpec({ subjects: [{ id: "word", match: {} }] }).errors[0]).toMatch(/match/);
    expect(
      validateMindooDBAppActivitySpec({ subjects: [{ id: "deal", match: { type: "deal" }, events: [{ id: "won", when: { field: "stage" } }] }] })
        .errors[0],
    ).toMatch(/"to", "from" or "changed"/);
    expect(validateMindooDBAppActivitySpec({ subjects: [{ id: "a", match: { type: "a" } }], parts: [{ match: { type: "x" } }] }).errors[0])
      .toMatch(/subject must name/);
    expect(validateMindooDBAppActivitySpec({ subjects: [{ id: "a", match: { type: "a" }, render: { edit: { de: "x" } } }] }).errors[0])
      .toMatch(/"en"/);
  });

  it("gives MindooDB the rules of one logical database, title always kept", () => {
    const rules = activityRulesForDatabase(
      {
        subjects: [
          { id: "word", match: { type: "word" }, fields: ["status"] },
          { id: "deal", databases: ["crm"], match: { type: "deal" } },
        ],
        parts: [
          { match: { type: "wordChunk" }, subject: "parentId", databases: ["docs"] },
          { match: { type: "node" }, subject: "rootId", fields: ["subject"] },
        ],
      },
      "docs",
    );
    expect(rules).toEqual({
      subjects: [{ id: "word", match: { type: "word" }, fields: ["title", "status"] }],
      parts: [
        { match: { type: "wordChunk" }, subject: "parentId" },
        { match: { type: "node" }, subject: "rootId", fields: ["subject"] },
      ],
    });
    expect(validateMindooDBAppActivitySpec({ subjects: [{ id: "a", match: { type: "a" } }], parts: [{ match: { type: "x" }, subject: "p", fields: ["bad field!"] }] }).errors[0])
      .toMatch(/fields/);
  });
});

describe("activity templates", () => {
  it("renders placeholders, bold and italic in the user's language", () => {
    const segments = renderMindooDBAppActivityTemplate(
      { en: "{actor} edited **{title}**", de: "{actor} hat **{title}** bearbeitet" },
      { actor: "Anna", title: "Angebot Müller" },
      "de-CH",
    );
    expect(segments).toEqual([
      { text: "Anna hat " },
      { text: "Angebot Müller", bold: true },
      { text: " bearbeitet" },
    ]);
  });

  it("never reads markup from values and formats numbers, money and dates", () => {
    const text = activitySegmentsToText(
      renderMindooDBAppActivityTemplate(
        "*{title}* · {amount:currency} · {due:date} · {missing}",
        { title: "**<b>x</b>**", amount: 12000, currency: "EUR", due: Date.UTC(2026, 11, 4) },
        "de",
      ),
    );
    expect(text.replace(/\u00a0/g, " ")).toBe("**<b>x</b>** · 12.000,00 € · 04.12.2026 · ");
    const italic = renderMindooDBAppActivityTemplate("*{title}*", { title: "**x**" }, "en");
    expect(italic).toEqual([{ text: "**x**", italic: true }]);
  });
});
