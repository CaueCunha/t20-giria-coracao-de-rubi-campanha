/** Ajuste para 6 personagens: fichas de quem luta sozinho mudam, as de grupo e o duelo com Rhond não. */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { lerPackFonte } from "../tools/sim/sistema.mjs";
import { FONTE_PACKS } from "../tools/caminhos.mjs";
import { ajustarParaMesa, ajustarTexto, somarNaFormula, FICHAS_AJUSTADAS } from "../tools/ajuste-mesa.mjs";

const atores = lerPackFonte(path.join(FONTE_PACKS, "ameacas")).docs;
const ficha = (nome) => atores.find((a) => a.name === nome);
const dano = (ator, item) => ator.items.find((i) => i.name === item).system.rolls.find((r) => r.type !== "ataque").parts[0][0];

test("ficha de inimigo único: PV, testes, dano e CD para 6 personagens", () => {
	const troll = ficha("Troll Rubi");
	assert.equal(troll.system.attributes.pv.max, 280);
	assert.equal(troll.system.attributes.pv.value, 280);
	assert.equal(dano(troll, "Garra"), "1d6+12");
	assert.equal(dano(troll, "Dilacerar"), "2d6+12");
	assert.match(troll.system.detalhes.ataquescac, /\+19 \(1d6\+12\)/);
	assert.match(troll.system.detalhes.biography.value, /PV 280 \(livro: 200\)/);
	const jaren = ficha("Jaren");
	assert.equal(jaren.system.attributes.pv.max, 196);
	assert.equal(jaren.system.attributes.cd, 25);
	const bomba = jaren.items.find((i) => i.name === "Bomba de Ácido");
	assert.equal(bomba.system.rolls[0].parts[0][0], "6d4+8");
	assert.match(bomba.system.description.value, /6d4\+8 pontos.*Ref CD 25/);
});

test("quem luta em grupo ou um contra um fica com a ficha do livro", () => {
	assert.equal(ficha("Guardião de Aço").system.attributes.pv.max, 40);
	assert.equal(ficha("Guardião de Aço").system.attributes.cd, 17);
	assert.equal(ficha("Rhond, o Deus das Armas").system.attributes.pv.max, 1200);
	const ajustadas = new Set(Object.values(FICHAS_AJUSTADAS).flat());
	for (const a of atores.filter((x) => x.type === "npc")) {
		assert.equal(/Ficha para 6 personagens/.test(a.system.detalhes.biography?.value ?? ""), ajustadas.has(a.name), a.name);
	}
});

test("cura, perda de PM e dano extra não recebem bônus; dano dividido recebe uma vez", () => {
	assert.equal(dano(ficha("Troll Rubi"), "Cura Acelerada 15/ácido"), "15");
	assert.equal(dano(ficha("Aaron Sauer"), "Ataque Furtivo"), "1d6");
	assert.equal(dano(ficha("Lefeu, Zirradak"), "Insanidade da Tormenta"), "3d10");
	const torrente = ficha("Elemental Corrompido").items.find((i) => i.name === "Torrente Cáustica");
	assert.deepEqual(torrente.system.rolls.map((r) => r.parts[0][0]).sort(), ["5d6", "5d6+2"]);
	assert.match(torrente.system.description.value, /10d6\+2 \(metade/);
});

test("fórmulas e textos", () => {
	assert.equal(somarNaFormula("1d4-1", 2), "1d4+1");
	assert.equal(somarNaFormula("1d4-2", 2), "1d4");
	assert.equal(somarNaFormula("150", 2), "152");
	assert.equal(somarNaFormula("", 2), null);
	assert.equal(ajustarTexto("Garra +17 (1d6+10). Ref CD 18; Ofício CD 15 + custo; escapa com CD 20", 2, 20), "Garra +19 (1d6+12). Ref CD 20; Ofício CD 15 + custo; escapa com CD 22");
});

test("mesa de 4 usa o livro e ameaça renomeada interrompe o build", () => {
	assert.deepEqual(ajustarParaMesa({}, ["a2"], 4), []);
	assert.throws(() => ajustarParaMesa({ Actor: [] }, ["a2"], 6), /não existe no gerador/);
});
