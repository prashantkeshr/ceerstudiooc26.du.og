// A small, local synonym/abbreviation dictionary so the job-description match
// credits equivalent terms — e.g. a résumé that says "JavaScript" should cover a
// posting that asks for "JS". Deterministic and offline; no AI. Each group is a
// set of interchangeable surface forms (all lowercase). Extend freely.

const GROUPS: string[][] = [
  ['javascript', 'js', 'ecmascript'],
  ['typescript', 'ts'],
  ['python', 'py'],
  ['node', 'nodejs', 'node.js'],
  ['react', 'reactjs', 'react.js'],
  ['angular', 'angularjs'],
  ['vue', 'vuejs', 'vue.js'],
  ['postgres', 'postgresql'],
  ['mongo', 'mongodb'],
  ['kubernetes', 'k8s'],
  ['docker', 'containers', 'containerization', 'containerisation'],
  ['ci/cd', 'cicd', 'continuous integration', 'continuous delivery'],
  ['aws', 'amazon web services'],
  ['gcp', 'google cloud', 'google cloud platform'],
  ['azure', 'microsoft azure'],
  ['machine learning', 'ml'],
  ['artificial intelligence', 'ai'],
  ['natural language processing', 'nlp'],
  ['user interface', 'ui'],
  ['user experience', 'ux'],
  ['quality assurance', 'qa'],
  ['object oriented', 'object-oriented', 'oop'],
  ['database', 'db', 'databases'],
  ['api', 'apis', 'rest', 'restful'],
  ['graphql', 'gql'],
  ['test driven development', 'tdd'],
  ['infrastructure as code', 'iac', 'terraform'],
  ['search engine optimization', 'search engine optimisation', 'seo'],
  ['customer relationship management', 'crm'],
  ['key performance indicator', 'kpi', 'kpis'],
  ['software as a service', 'saas'],
  ['business to business', 'b2b'],
  ['business to consumer', 'b2c'],
  ['figma', 'sketch', 'adobe xd'],
  ['agile', 'scrum', 'kanban'],
  ['c#', 'csharp', 'c sharp', '.net', 'dotnet'],
  ['c++', 'cpp'],
  ['golang', 'go'],
];

const INDEX = new Map<string, Set<string>>();
for (const group of GROUPS) {
  const set = new Set(group);
  for (const term of group) {
    const existing = INDEX.get(term);
    if (existing) for (const t of set) existing.add(t);
    else INDEX.set(term, new Set(set));
  }
}

/** Every equivalent surface form of a term, including the term itself. */
export function synonymsOf(term: string): string[] {
  const key = term.toLowerCase().trim();
  const set = INDEX.get(key);
  return set ? Array.from(set) : [key];
}

/** True when the term has known synonyms beyond itself. */
export function hasSynonyms(term: string): boolean {
  return (INDEX.get(term.toLowerCase().trim())?.size ?? 1) > 1;
}
