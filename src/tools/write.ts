import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { Fact, Person } from "familysearch-client";
import { handle } from "./helpers.js";
import type { ServerContext } from "../config.js";

const GENDER_URI: Record<string, string> = {
  male: "http://gedcomx.org/Male",
  female: "http://gedcomx.org/Female",
  unknown: "http://gedcomx.org/Unknown",
};

const FACT_TYPE_URI: Record<string, string> = {
  Birth: "http://gedcomx.org/Birth",
  Christening: "http://gedcomx.org/Christening",
  Death: "http://gedcomx.org/Death",
  Burial: "http://gedcomx.org/Burial",
  Residence: "http://gedcomx.org/Residence",
  Occupation: "http://gedcomx.org/Occupation",
  Marriage: "http://gedcomx.org/Marriage",
};

function buildPerson(args: {
  givenName?: string;
  surname?: string;
  gender?: string;
  living?: boolean;
  changeMessage?: string;
}): Person {
  const person: Person = {};
  if (args.living !== undefined) person.living = args.living;
  if (args.changeMessage) person.attribution = { changeMessage: args.changeMessage };
  if (args.gender) {
    person.gender = { type: GENDER_URI[args.gender] ?? GENDER_URI.unknown };
  }
  if (args.givenName || args.surname) {
    const fullText = [args.givenName, args.surname].filter(Boolean).join(" ");
    const parts: Array<{ type: string; value: string }> = [];
    if (args.givenName)
      parts.push({ type: "http://gedcomx.org/Given", value: args.givenName });
    if (args.surname)
      parts.push({ type: "http://gedcomx.org/Surname", value: args.surname });
    person.names = [
      {
        type: "http://gedcomx.org/BirthName",
        preferred: true,
        nameForms: [{ fullText, parts }],
      },
    ];
  }
  return person;
}

export function registerWriteTools(server: McpServer, ctx: ServerContext): void {
  const { client } = ctx;

  server.registerTool(
    "create_person",
    {
      title: "Create person",
      description:
        "Create a new person in the Family Tree. This adds a real record to live tree data. " +
        "Returns the new person id.",
      inputSchema: {
        givenName: z.string().optional(),
        surname: z.string().optional(),
        gender: z.enum(["male", "female", "unknown"]).optional(),
        living: z.boolean().optional().describe("Whether the person is living."),
        changeMessage: z.string().optional().describe("Reason recorded in the change log."),
      },
      annotations: { title: "Create person", readOnlyHint: false },
    },
    handle(async (args) => {
      const person = buildPerson(args);
      const id = await client.persons.createPerson(person);
      return { created: true, personId: id };
    }),
  );

  server.registerTool(
    "update_person",
    {
      title: "Update person name/gender",
      description:
        "Update a person's preferred name and/or gender. Modifies live tree data. " +
        "Only the fields you supply are changed.",
      inputSchema: {
        pid: z.string().min(1).describe("Person id to update."),
        givenName: z.string().optional(),
        surname: z.string().optional(),
        gender: z.enum(["male", "female", "unknown"]).optional(),
        changeMessage: z.string().optional(),
      },
      annotations: { title: "Update person name/gender", readOnlyHint: false, destructiveHint: true },
    },
    handle(async ({ pid, ...rest }) => {
      const person = buildPerson(rest);
      await client.persons.updatePerson(pid, person);
      return { updated: true, personId: pid };
    }),
  );

  server.registerTool(
    "add_fact",
    {
      title: "Add fact to person",
      description:
        "Add a fact (event) such as Birth, Death, Marriage, Residence to a person. " +
        "Modifies live tree data.",
      inputSchema: {
        pid: z.string().min(1),
        factType: z
          .enum([
            "Birth",
            "Christening",
            "Death",
            "Burial",
            "Residence",
            "Occupation",
            "Marriage",
          ])
          .describe("The type of fact/event."),
        date: z.string().optional().describe("Original date text, e.g. '12 Jan 1880'."),
        place: z.string().optional().describe("Original place text."),
        value: z.string().optional().describe("Fact value, e.g. an occupation title."),
        changeMessage: z.string().optional(),
      },
      annotations: { title: "Add fact to person", readOnlyHint: false },
    },
    handle(async ({ pid, factType, date, place, value, changeMessage }) => {
      const fact: Fact = { type: FACT_TYPE_URI[factType] };
      if (date) fact.date = { original: date };
      if (place) fact.place = { original: place };
      if (value) fact.value = value;
      const person: Person = { id: pid, facts: [fact] };
      if (changeMessage) {
        person.attribution = { changeMessage };
      }
      await client.persons.updatePerson(pid, person);
      return { updated: true, personId: pid, addedFact: factType };
    }),
  );

  server.registerTool(
    "create_couple_relationship",
    {
      title: "Create couple relationship",
      description:
        "Create a spouse/couple relationship between two existing persons. Modifies live tree data.",
      inputSchema: {
        person1Id: z.string().min(1),
        person2Id: z.string().min(1),
      },
      annotations: { title: "Create couple relationship", readOnlyHint: false },
    },
    handle(async ({ person1Id, person2Id }) => {
      const id = await client.coupleRelationships.createCoupleRelationship(person1Id, person2Id);
      return { created: true, relationshipId: id };
    }),
  );

  server.registerTool(
    "create_child_and_parents_relationship",
    {
      title: "Create child-and-parents relationship",
      description:
        "Link a child to one or two parents. Modifies live tree data.",
      inputSchema: {
        childId: z.string().min(1),
        parent1Id: z.string().optional(),
        parent2Id: z.string().optional(),
      },
      annotations: { title: "Create child-and-parents relationship", readOnlyHint: false },
    },
    handle(async ({ childId, parent1Id, parent2Id }) => {
      const id = await client.childAndParents.createChildAndParentsRelationship({
        childId,
        ...(parent1Id ? { parent1Id } : {}),
        ...(parent2Id ? { parent2Id } : {}),
      });
      return { created: true, relationshipId: id };
    }),
  );

  server.registerTool(
    "attach_source_to_person",
    {
      title: "Attach source to person",
      description:
        "Attach an existing source description (by its URI) to a person. Modifies live tree data. " +
        "To create a brand-new source, use create_and_attach_source.",
      inputSchema: {
        pid: z.string().min(1),
        sourceDescriptionUri: z
          .string()
          .url()
          .describe("The `about`/href URI of an existing SourceDescription."),
        changeMessage: z.string().optional(),
      },
      annotations: { title: "Attach source to person", readOnlyHint: false },
    },
    handle(async ({ pid, sourceDescriptionUri, changeMessage }) => {
      await client.sources.attachToPerson(pid, sourceDescriptionUri, changeMessage);
      return { attached: true, personId: pid };
    }),
  );

  server.registerTool(
    "create_and_attach_source",
    {
      title: "Create and attach source",
      description:
        "Create a new source description from a citation/title/URL and attach it to a person. " +
        "Modifies live tree data.",
      inputSchema: {
        pid: z.string().min(1),
        citation: z.string().min(1).describe("The full source citation text."),
        title: z.string().optional().describe("A short title for the source."),
        url: z.string().url().optional().describe("A URL the source record lives at."),
        changeMessage: z.string().optional(),
      },
      annotations: { title: "Create and attach source", readOnlyHint: false },
    },
    handle(async ({ pid, citation, title, url, changeMessage }) => {
      const result = await client.sources.createAndAttachToPerson(
        pid,
        {
          citations: [{ value: citation }],
          ...(title ? { titles: [{ value: title }] } : {}),
          ...(url ? { about: url } : {}),
        },
        changeMessage,
      );
      return {
        created: true,
        sourceDescriptionId: result.sourceDescriptionId,
        attachedTo: pid,
      };
    }),
  );

  server.registerTool(
    "attach_memory_to_person",
    {
      title: "Attach memory to person",
      description:
        "Attach an existing memory/artifact (by id or URI) to a person. Modifies live tree data.",
      inputSchema: {
        pid: z.string().min(1),
        memoryUri: z.string().min(1).describe("The memory/artifact id or URI."),
      },
      annotations: { title: "Attach memory to person", readOnlyHint: false },
    },
    handle(async ({ pid, memoryUri }) => {
      await client.memories.attachToPerson(pid, memoryUri);
      return { attached: true, personId: pid };
    }),
  );
}
