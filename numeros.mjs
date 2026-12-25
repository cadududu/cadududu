// Desenha o cartão de números do perfil, sem depender de nenhum site de fora.
// Uso: node numeros.mjs saida.svg   (precisa de GITHUB_TOKEN; com DADOS='{...}' desenha números de teste)
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";

const saida = process.argv[2] ?? "numeros.svg";
const consulta = `query($login: String!) {
  user(login: $login) {
    contributionsCollection { totalCommitContributions contributionCalendar { totalContributions } }
    repositories(first: 100, ownerAffiliations: OWNER, privacy: PUBLIC, isFork: false) { totalCount nodes { stargazerCount } }
  }
}`;

async function buscar() {
  if (process.env.DADOS) return JSON.parse(process.env.DADOS);
  const r = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: { authorization: `bearer ${process.env.GITHUB_TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify({ query: consulta, variables: { login: process.env.GITHUB_REPOSITORY_OWNER } }),
  });
  const { data, errors } = await r.json();
  if (!data?.user) throw new Error(`O GitHub não respondeu: ${r.status} ${JSON.stringify(errors)}`);
  const u = data.user;
  return {
    contribuicoes: u.contributionsCollection.contributionCalendar.totalContributions,
    commits: u.contributionsCollection.totalCommitContributions,
    repositorios: u.repositories.totalCount,
    estrelas: u.repositories.nodes.reduce((s, n) => s + n.stargazerCount, 0),
  };
}

const d = await buscar();
const itens = [
  [d.contribuicoes, "contribuições no ano"],
  [d.commits, "commits no ano"],
  [d.repositorios, "repositórios"],
  [d.estrelas, "estrelas"],
];
const n = new Intl.NumberFormat("pt-BR");
const partes = itens.map(([v, nome], i) => {
  const [x, y] = [28 + (i % 2) * 190, 48 + Math.floor(i / 2) * 64];
  return `<text x="${x}" y="${y}" class="v">${n.format(Number(v))}</text><text x="${x}" y="${y + 20}" class="n">${nome}</text>`;
});
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="150" viewBox="0 0 400 150" role="img" aria-label="${itens.map(([v, nome]) => `${v} ${nome}`).join(", ")}">
<style>
.f{fill:#161b22;stroke:#30363d}.v{fill:#f0f6fc;font:600 24px "Segoe UI",Ubuntu,sans-serif}.n{fill:#9198a1;font:400 13px "Segoe UI",Ubuntu,sans-serif}
@media (prefers-color-scheme:light){.f{fill:#f6f8fa;stroke:#d1d9e0}.v{fill:#1f2328}.n{fill:#59636e}}
</style>
<rect class="f" x=".5" y=".5" width="399" height="149" rx="14"/>
${partes.join("\n")}
</svg>
`;
mkdirSync(dirname(saida), { recursive: true });
writeFileSync(saida, svg);
