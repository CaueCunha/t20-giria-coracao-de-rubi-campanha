/**
 * Ajuste das ameaças para o tamanho da mesa. Os geradores guardam os números do livro (escrito para 4
 * personagens); o build passa as criaturas de FICHAS_AJUSTADAS por aqui antes de ligar ao Giria.
 *
 * Coração de Rubi, p. 5, para 5 personagens: inimigo único com +1 em testes e dano e +20% de PV; grupos com
 * +25% de criaturas; perigos complexos com +2 na CD. Regra da mesa: cada personagem além do quarto soma um
 * passo de inimigo único, então 6 personagens dão +2 em testes, dano e CD das habilidades e +40% de PV.
 * A Defesa, a cura acelerada, a RD e a perda de PM não mudam.
 *
 * Aqui só entra a ficha de quem luta sozinho ou lidera. Quem luta em grupo ganha mais criaturas em vez de
 * ficha, e isso (como as CDs dos perigos complexos) está escrito nos próprios geradores, já para 6 personagens.
 */

/** Personagens na mesa. Vale para as fichas; quantidades e perigos dos geradores estão escritos para 6. */
export const JOGADORES = 6;

/** Nomes por aventura (flags.world.cdr). Rhond fica de fora: o duelo dele é contra um personagem só. */
export const FICHAS_AJUSTADAS = {
	a1: ["Mamãe Glop", "Stagh", "Zelin Alexevich", "Milla Hofforva", "Ruschel Vodorov", "Igor Raitter"],
	a2: ["Stroka", "Zhura", "Jaren", "Guardião de Rubi", "Troll Rubi", "Abominação Rubi", "K (hostil)"],
	a3: ["Dazan, o Vampiro Falido", "Enxame de Papa-dim", "Rà", "Sihnion", "Sillion", "Siora"],
	a4: ["Aaron Sauer", "Capitã Alurra", "Goblin", "Kaminari", "Raijin", "Pudim Alvinegro", "Thalliathos", "Bhalorg"],
	a5: [
		"Hidra Helicoide", "Diligência Dracocérbera", "Corvo de Krauser", "Grupo de Assalto de Elite", "Ber'baram",
		"Manada de Ber'baram", "Príncipe Conrad Kor Kovith", "ARQUEMIS-B", "Reator de Tormenta"
	],
	a6: [
		"Ezzayn com Batalhão Burodron", "Ezzayn com Cavalaria Hurobakk", "Ezzayn com Esquadrão Veridak",
		"Lefeu, Zirradak", "Lefeu, Sarektril", "Elemental Corrompido", "Queklain, Cardeal da Devoção",
		"Adramalek, Cardeal da Dominação", "Hashmalan, Cardeal da Assimilação",
		"Eridibus, Cardeal da Evolução (Bisão da Montanha)", "Eridibus, Cardeal da Evolução (Centopeia-Dragão)",
		"Eridibus, Cardeal da Evolução (Lula Abissal)", "Ezequias Heldret (sumo-sacerdote)"
	]
};

/** O que o ajuste não cobre, por aventura (entra na página do diário). */
const EXCECOES = {
	a2: "<b>Trolls rubi (Andar 3, área 5):</b> continuam 2, com a ficha ajustada, em vez de um terceiro troll.",
	a4: "<b>Kaminari contra um herói sozinho (Parte 1, Cena 7):</b> use os números do livro (80 PV, ataque +36, dano 4d8+26).",
	a6: "<b>Rhond:</b> luta um contra um, então a ficha é a do livro."
};

/** Perícias que toda ameaça usa, mesmo quando o bônus fixo da ficha é 0. */
const PERICIAS_BASE = ["luta", "pont", "fort", "refl", "vont", "inic", "perc"];
/** Rolagens que não são dano de um ataque ou habilidade da própria criatura. */
const SEM_DANO = new Set(["curapv", "curatpv", "curapm", "curatpm"]);
/** Dados extras somados a um ataque que já recebeu o bônus. */
const DANO_EXTRA = new Set(["Ataque Furtivo"]);
/** Rolagens de dano sem tipo na ficha. */
const DANO_SEM_TIPO = new Set(["Dano do escudo"]);
const RESISTENCIA = "(?:Fort|Ref|Von|Fortitude|Reflexos|Vontade)";

const escapar = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const sinal = (n) => (n < 0 ? `${n}` : `+${n}`);

/** "2d6+10" com bônus 2 → "2d6+12"; "6d6" → "6d6+2"; "150" → "152". Null se não for uma fórmula simples. */
export function somarNaFormula(formula, bonus) {
	const f = String(formula ?? "").replace(/\s+/g, "");
	if (/^\d+$/.test(f)) return Number(f) ? String(Number(f) + bonus) : null;
	const m = /^(\d+d\d+)([+-]\d+)?$/.exec(f);
	if (!m) return null;
	const fixo = Number(m[2] ?? 0) + bonus;
	return `${m[1]}${fixo ? sinal(fixo) : ""}`;
}

/**
 * Soma o bônus aos ataques ("+17 (1d6+10") e às CDs de um texto: as de testes de resistência e as iguais à CD
 * da criatura (magias, escapar de um agarrão), mas não a de Furtividade para passar por ela.
 */
export function ajustarTexto(texto, bonus, cd = null) {
	if (!texto) return texto;
	return String(texto)
		.replace(/\+(\d+) \((\d+d\d+(?:[+–-]\d+)?)/g, (_, atq, dano) => `+${Number(atq) + bonus} (${somarNaFormula(dano.replace("–", "-"), bonus)}`)
		.replace(new RegExp(`(${RESISTENCIA} )?(?<!Furtividade )CD (\\d+)`, "g"), (tudo, res, n) => (res || Number(n) === cd ? `${res ?? ""}CD ${Number(n) + bonus}` : tudo));
}

/**
 * Troca os números do texto pelos novos, todos de uma vez para uma troca não alterar o resultado da outra. O dano
 * só na primeira vez que aparece (o texto traz a própria habilidade primeiro); o bônus de teste em todas.
 */
function trocarNumeros(texto, { dano, testes }) {
	const antigas = [...dano.keys(), ...testes.keys()].sort((a, b) => b.length - a.length).map(escapar).join("|");
	if (!texto || !antigas) return texto;
	const usadas = new Set();
	return String(texto).replace(new RegExp(`(?<![\\d+])(${antigas})(?![\\d+]|d\\d)`, "g"), (f) => {
		if (testes.has(f)) return testes.get(f);
		if (usadas.has(f)) return f;
		usadas.add(f);
		return dano.get(f);
	});
}

/** Ajusta as rolagens do item e devolve as trocas de números para o texto dele. */
function ajustarRolagens(item, bonus) {
	const trocas = { dano: new Map(), testes: new Map() };
	// Uma habilidade com dois tipos de dano (ex.: impacto e ácido) é um dano só: o bônus entra uma vez.
	let somou = DANO_EXTRA.has(item.name);
	const rolagens = item.system.rolls ?? [];
	for (const r of rolagens) {
		const parte = r.parts?.[0];
		if (!parte) continue;
		const [formula, tipo] = parte;
		const teste = /^1d20\+(\d+)$/.exec(String(formula));
		if (teste) {
			const [antigo, novo] = [`+${teste[1]}`, `+${Number(teste[1]) + bonus}`];
			trocas.testes.set(antigo, novo);
			parte[0] = `1d20${novo}`;
			r.name = r.name.replace(antigo, novo);
			continue;
		}
		if (somou || r.type === "ataque" || SEM_DANO.has(tipo) || !(tipo || DANO_SEM_TIPO.has(r.name))) continue;
		const nova = somarNaFormula(formula, bonus);
		if (!nova) continue;
		trocas.dano.set(String(formula), nova);
		// "12d6 (metade fogo, metade trevas)" são duas rolagens de 6d6: o texto traz o total.
		const metade = /^(\d+)(d\d+)$/.exec(formula);
		if (metade && rolagens.some((x) => x !== r && x.parts?.[0]?.[0] === formula)) {
			const total = `${metade[1] * 2}${metade[2]}`;
			trocas.dano.set(total, somarNaFormula(total, bonus));
		}
		parte[0] = nova;
		somou = true;
	}
	return trocas;
}

function ajustarItem(item, bonus, cd) {
	const trocas = ajustarRolagens(item, bonus);
	const texto = (t) => ajustarTexto(trocarNumeros(t, trocas), bonus, cd);
	const s = item.system;
	if (item.type !== "magia" && s.description?.value) s.description.value = texto(s.description.value);
	if (s.resistencia?.txt) s.resistencia.txt = texto(s.resistencia.txt);
	item.name = ajustarTexto(item.name, bonus, cd);
	for (const e of item.effects ?? []) if (e.description) e.description = texto(e.description);
	return trocas.testes;
}

/** Ajusta uma ameaça no lugar. `passos` = personagens além do quarto. */
export function ajustarAmeaca(ator, passos) {
	const bonus = passos;
	const a = ator.system.attributes;
	const pvLivro = a.pv.max;
	const cdLivro = Number(a.cd);
	const temCd = cdLivro !== 10;
	const pv = Math.round((pvLivro * (100 + 20 * passos)) / 100);
	a.pv.max = pv;
	a.pv.value = pv;
	if (temCd) a.cd = cdLivro + bonus;
	for (const [id, p] of Object.entries(ator.system.pericias)) {
		if (PERICIAS_BASE.includes(id) || Number(p.outros)) p.outros = Number(p.outros ?? 0) + bonus;
	}
	const cd = temCd ? cdLivro : null;
	const testes = new Map((ator.items ?? []).flatMap((i) => [...ajustarItem(i, bonus, cd)]));
	const d = ator.system.detalhes;
	d.ataquescac = ajustarTexto(d.ataquescac, bonus, cd);
	d.ataquesad = ajustarTexto(d.ataquesad, bonus, cd);
	d.resistencias = ajustarTexto(d.resistencias, bonus, cd);
	const nota = `<p><b>Ficha para ${4 + passos} personagens:</b> PV ${pv} (livro: ${pvLivro}), +${bonus} em testes e dano${temCd ? ` e CD ${cdLivro + bonus} (livro: ${cdLivro})` : ""}.</p>`;
	d.biography = { ...d.biography, value: `${nota}${ajustarTexto(trocarNumeros(d.biography?.value ?? "", { dano: new Map(), testes }), bonus, cd)}` };
}

/** Página "Mesa de N personagens" no diário "Como usar no Foundry" da aventura, com as fichas ajustadas. */
function paginaDaMesa(docs, aventura, fichas, jogadores) {
	const diario = (docs.JournalEntry ?? []).find((j) => j.flags?.world?.cdr === aventura && j.flags.world.cdrRole === "comoUsar");
	if (!diario) throw new Error(`Ajuste da mesa: a aventura ${aventura} não tem o diário "Como usar no Foundry"`);
	const passos = jogadores - 4;
	const linhas = fichas.map((f) => `<tr><td>@UUID[Actor.${f.id}]{${f.dono}}</td><td>${f.pvLivro}</td><td>${f.pv}</td><td>${f.cd ? `${f.cd - passos} → ${f.cd}` : "—"}</td></tr>`);
	const excecao = EXCECOES[aventura] ? `<li>${EXCECOES[aventura]}</li>` : "";
	const html = `<p>O livro é escrito para 4 personagens. O ajuste usa o dobro da regra dele para 5 (<i>Coração de Rubi</i>, p. 5).</p><ul>`
		+ `<li><b>Quem luta sozinho ou lidera:</b> +${passos} em testes, dano e CD das habilidades e +${20 * passos}% de PV. Já está na ficha. Defesa, cura acelerada e RD ficam como no livro.</li>`
		+ `<li><b>Grupos:</b> cerca de 50% mais criaturas, com a ficha do livro. O roteiro traz o número novo e o do livro entre parênteses.</li>`
		+ `<li><b>Perigos complexos do livro:</b> +2 nas CDs. Armadilhas, enigmas e outros testes estendidos não mudam.</li>`
		+ `<li><b>Criaturas do Giria T20:</b> a ficha é a de lá. Onde uma delas luta sozinha, o roteiro avisa o que somar na mesa.</li>${excecao}</ul>`
		+ `<table><thead><tr><th>Ficha ajustada</th><th>PV do livro</th><th>PV</th><th>CD</th></tr></thead><tbody>${linhas.join("")}</tbody></table>`;
	const pagina = structuredClone(diario.pages[0]);
	pagina._id = `${900 + Number(aventura.slice(1))}x`;
	pagina.name = `Mesa de ${jogadores} personagens`;
	pagina.sort = Math.max(...diario.pages.map((p) => p.sort ?? 0)) + 100;
	pagina.text = { ...pagina.text, content: html };
	diario.pages.push(pagina);
}

/**
 * Ajusta as ameaças de um ato e explica o ajuste no diário de cada aventura. Retorna [{ dono, id, pvLivro, pv, cd }]
 * para o relatório do build e falha se um nome de FICHAS_AJUSTADAS não existir mais (ex.: ameaça renomeada).
 */
export function ajustarParaMesa(docs, aventuras, jogadores = JOGADORES) {
	const passos = jogadores - 4;
	const registro = [];
	if (passos <= 0) return registro;
	for (const aventura of aventuras) {
		const nomes = FICHAS_AJUSTADAS[aventura];
		if (!nomes) continue;
		const fichas = nomes.map((nome) => {
			const ator = (docs.Actor ?? []).find((a) => a.type === "npc" && a.name === nome && a.flags?.world?.cdr === aventura);
			if (!ator) throw new Error(`Ajuste da mesa: a ameaça "${nome}" (${aventura}) não existe no gerador`);
			const { attributes } = ator.system;
			const pvLivro = attributes.pv.max;
			ajustarAmeaca(ator, passos);
			return { dono: nome, id: ator._id, pvLivro, pv: attributes.pv.max, cd: Number(attributes.cd) === 10 ? null : attributes.cd };
		});
		paginaDaMesa(docs, aventura, fichas, jogadores);
		registro.push(...fichas);
	}
	return registro;
}
