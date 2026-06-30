// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Raw = any;

function slimType(uri?: string): string | undefined {
  if (!uri) return undefined;
  if (uri.startsWith("data:,")) {
    const raw = uri.slice(6);
    return raw ? decodeURIComponent(raw.replace(/\+/g, " ")) : undefined;
  }
  const slash = uri.lastIndexOf("/");
  const raw = slash >= 0 ? uri.slice(slash + 1) : uri;
  return raw ? decodeURIComponent(raw.replace(/\+/g, " ")) : undefined;
}

function slimFact(fact: Raw): { type: string; date?: string; place?: string } | null {
  const type = slimType(fact.type);
  if (!type) return null;
  return {
    type,
    ...(fact.date?.original ? { date: fact.date.original } : {}),
    ...(fact.place?.original ? { place: fact.place.original } : {}),
  };
}

function slimPersonDisplay(p: Raw): { id: string; name?: string; gender?: string; lifespan?: string } {
  const d = p.display ?? {};
  return {
    id: p.id,
    ...(d.name ? { name: d.name } : {}),
    ...(d.gender ? { gender: d.gender } : {}),
    ...(d.lifespan ? { lifespan: d.lifespan } : {}),
  };
}

export function formatPerson(raw: Raw) {
  const facts: Raw[] = raw.facts ?? [];
  const birthFact = facts.find((f: Raw) => f.type?.endsWith("/Birth"));
  const deathFact = facts.find((f: Raw) => f.type?.endsWith("/Death"));
  const otherFacts = facts
    .filter((f: Raw) => !f.type?.endsWith("/Birth") && !f.type?.endsWith("/Death"))
    .map(slimFact)
    .filter(Boolean);

  return {
    id: raw.id,
    name: raw.display?.name,
    gender: raw.display?.gender,
    ...(raw.living !== undefined ? { living: raw.living } : {}),
    ...(birthFact
      ? {
          birth: {
            ...(birthFact.date?.original ? { date: birthFact.date.original } : {}),
            ...(birthFact.place?.original ? { place: birthFact.place.original } : {}),
          },
        }
      : {}),
    ...(deathFact
      ? {
          death: {
            ...(deathFact.date?.original ? { date: deathFact.date.original } : {}),
            ...(deathFact.place?.original ? { place: deathFact.place.original } : {}),
          },
        }
      : {}),
    ...(otherFacts.length > 0 ? { facts: otherFacts } : {}),
  };
}

export function formatPersonWithRelationships(raw: Raw, pid: string) {
  const persons: Raw[] = raw.persons ?? [];
  const personMap = new Map<string, ReturnType<typeof slimPersonDisplay>>();
  for (const p of persons) personMap.set(p.id, slimPersonDisplay(p));

  const subject = personMap.get(pid) ?? { id: pid };

  const spouses = (raw.relationships ?? [])
    .filter((r: Raw) => (!r.type || r.type.endsWith("/Couple")) &&
      (r.person1?.resourceId === pid || r.person2?.resourceId === pid))
    .map((r: Raw) => {
      const otherId = r.person1?.resourceId === pid ? r.person2?.resourceId : r.person1?.resourceId;
      const other = personMap.get(otherId) ?? { id: otherId };
      return { ...other, relationshipId: r.id };
    });

  const parents: Raw[] = [];
  const children: Raw[] = [];
  for (const r of raw.childAndParentsRelationships ?? []) {
    if (r.child?.resourceId === pid) {
      if (r.parent1?.resourceId) {
        const p = personMap.get(r.parent1.resourceId);
        if (p) parents.push(p);
      }
      if (r.parent2?.resourceId) {
        const p = personMap.get(r.parent2.resourceId);
        if (p) parents.push(p);
      }
    } else if (r.parent1?.resourceId === pid || r.parent2?.resourceId === pid) {
      const childId = r.child?.resourceId;
      const p = personMap.get(childId);
      if (p) children.push(p);
    }
  }

  return {
    person: subject,
    ...(spouses.length > 0 ? { spouses } : {}),
    ...(parents.length > 0 ? { parents } : {}),
    ...(children.length > 0 ? { children } : {}),
  };
}

export function formatAncestry(raw: Raw) {
  const persons = (raw.persons ?? []).map((p: Raw) => ({
    ...slimPersonDisplay(p),
    ahnentafel: p.display?.ascendancyNumber,
  }));
  return { persons };
}

export function formatDescendancy(raw: Raw) {
  const persons = (raw.persons ?? []).map((p: Raw) => ({
    ...slimPersonDisplay(p),
    position: p.display?.descendancyNumber,
  }));
  return { persons };
}

export function formatSearchResults(raw: Raw) {
  const results = (raw.results ?? []).map((r: Raw) => {
    const d = r.person?.display ?? {};
    return {
      id: r.person?.id,
      name: d.name,
      gender: d.gender,
      ...(d.birthDate || d.birthPlace
        ? { birth: { ...(d.birthDate ? { date: d.birthDate } : {}), ...(d.birthPlace ? { place: d.birthPlace } : {}) } }
        : {}),
      ...(d.deathDate || d.deathPlace
        ? { death: { ...(d.deathDate ? { date: d.deathDate } : {}), ...(d.deathPlace ? { place: d.deathPlace } : {}) } }
        : {}),
      score: r.score,
    };
  });
  return { total: raw.total ?? results.length, results };
}

export function formatMemories(raw: Raw) {
  const items: Raw[] = Array.isArray(raw) ? raw : (raw.sourceDescriptions ?? []);
  return items.map((m: Raw) => ({
    id: m.id,
    type: m.mediaType,
    url: m.links?.["image"]?.href ?? m.about,
    ...(m.links?.["image-thumbnail"]?.href ? { thumbnailUrl: m.links["image-thumbnail"].href } : {}),
    title: m.titles?.[0]?.value ?? m.artifactMetadata?.[0]?.titles?.[0]?.value ?? null,
    description: m.descriptions?.[0]?.value ?? m.artifactMetadata?.[0]?.descriptions?.[0]?.value ?? null,
  }));
}

export function formatSources(raw: Raw) {
  const items: Raw[] = Array.isArray(raw) ? raw : (raw.sourceDescriptions ?? []);
  return items.map((s: Raw) => ({
    id: s.id,
    title: s.titles?.[0]?.value ?? null,
    citation: s.citations?.[0]?.value ?? null,
    url: s.about ?? null,
    ...(s.notes?.[0]?.text ? { notes: s.notes[0].text } : {}),
  }));
}

export function formatCurrentUser(raw: Raw) {
  return {
    id: raw.id,
    displayName: raw.displayName,
    personId: raw.personId,
  };
}
