import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { handle } from "./helpers.js";
import type { ServerContext } from "../config.js";
import {
  formatPerson,
  formatPersonWithRelationships,
  formatAncestry,
  formatDescendancy,
  formatSearchResults,
  formatMemories,
  formatSources,
  formatCurrentUser,
} from "./formatters.js";

const PID = z
  .string()
  .min(1)
  .describe("FamilySearch Family Tree person id (PID), e.g. 'L123-456'.");

const readOnly = (title: string) => ({ title, readOnlyHint: true });

export function registerReadTools(server: McpServer, ctx: ServerContext): void {
  const { client } = ctx;

  server.registerTool(
    "get_current_user",
    {
      title: "Get current user",
      description:
        "Get the authenticated FamilySearch user's account, including their own tree person id.",
      inputSchema: {},
      annotations: readOnly("Get current user"),
    },
    handle(async () => formatCurrentUser(await client.users.getCurrent())),
  );

  server.registerTool(
    "get_person",
    {
      title: "Get person",
      description: "Get a single Family Tree person by id, with names, facts, and gender.",
      inputSchema: { pid: PID },
      annotations: readOnly("Get person"),
    },
    handle(async ({ pid }) => formatPerson(await client.persons.getPerson(pid))),
  );

  server.registerTool(
    "get_person_with_relationships",
    {
      title: "Get person with relationships",
      description:
        "Get a person together with their immediate relationships (spouses, parents, children) " +
        "and the related persons.",
      inputSchema: { pid: PID },
      annotations: readOnly("Get person with relationships"),
    },
    handle(async ({ pid }) => formatPersonWithRelationships(await client.persons.getPersonWithRelationships(pid), pid)),
  );

  server.registerTool(
    "get_ancestry",
    {
      title: "Get ancestry",
      description:
        "Get a pedigree (ancestors) for a person. Returns up to `generations` generations.",
      inputSchema: {
        pid: PID,
        generations: z
          .number()
          .int()
          .min(1)
          .max(8)
          .optional()
          .describe("Number of generations (1-8). FamilySearch default is 4."),
      },
      annotations: readOnly("Get ancestry"),
    },
    handle(async ({ pid, generations }) =>
      formatAncestry(await client.pedigree.getAncestry(pid, generations !== undefined ? { generations } : {})),
    ),
  );

  server.registerTool(
    "get_descendancy",
    {
      title: "Get descendancy",
      description: "Get descendants for a person, up to `generations` generations.",
      inputSchema: {
        pid: PID,
        generations: z
          .number()
          .int()
          .min(1)
          .max(8)
          .optional()
          .describe("Number of generations (1-8). FamilySearch default is 2."),
      },
      annotations: readOnly("Get descendancy"),
    },
    handle(async ({ pid, generations }) =>
      formatDescendancy(await client.pedigree.getDescendancy(pid, generations !== undefined ? { generations } : {})),
    ),
  );

  server.registerTool(
    "search_persons",
    {
      title: "Search persons",
      description:
        "Search the Family Tree for persons matching the given criteria. Provide at least one " +
        "criterion. Returns ranked matches with scores.",
      inputSchema: {
        givenName: z.string().optional(),
        surname: z.string().optional(),
        gender: z.enum(["male", "female"]).optional(),
        birthLikeDate: z.string().optional().describe("e.g. '1880' or '12 Jan 1880'."),
        birthLikePlace: z.string().optional(),
        deathLikeDate: z.string().optional(),
        deathLikePlace: z.string().optional(),
        marriageLikeDate: z.string().optional(),
        marriageLikePlace: z.string().optional(),
        fatherGivenName: z.string().optional(),
        fatherSurname: z.string().optional(),
        motherGivenName: z.string().optional(),
        motherSurname: z.string().optional(),
        spouseGivenName: z.string().optional(),
        spouseSurname: z.string().optional(),
        count: z.number().int().min(1).max(100).optional().describe("Max results (default 20)."),
      },
      annotations: readOnly("Search persons"),
    },
    handle(async (args) => {
      const { count, ...query } = args;
      return formatSearchResults(await client.search.persons(query, count !== undefined ? { count } : {}));
    }),
  );

  server.registerTool(
    "get_person_memories",
    {
      title: "Get person memories",
      description: "List the memories (photos, documents, stories) attached to a person.",
      inputSchema: { pid: PID },
      annotations: readOnly("Get person memories"),
    },
    handle(async ({ pid }) => formatMemories(await client.memories.forPerson(pid))),
  );

  server.registerTool(
    "get_person_sources",
    {
      title: "Get person sources",
      description: "List the source descriptions attached to a person.",
      inputSchema: { pid: PID },
      annotations: readOnly("Get person sources"),
    },
    handle(async ({ pid }) => formatSources(await client.sources.forPerson(pid))),
  );
}
