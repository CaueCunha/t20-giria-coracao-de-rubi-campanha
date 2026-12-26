/**
 * Poderes customizados: PROMESSAS DO FUNERAL DO SHIMBA   ·   Tormenta20, Foundry v14
 *
 * Execute uma vez como Mestre. Cria um poder por personagem na pasta de Itens "CdR · Poderes dos jogadores".
 * Arraste cada um para a ficha do dono.
 *
 * Cada promessa cumprida libera um bônus. Os bônus ainda não foram definidos pelo mestre: por ora os poderes
 * só registram a promessa, sem efeito nenhum. Quando forem definidos, acrescente-os aqui (texto e effects).
 */
const PROMESSAS = [
	{ role: "promessaThorne", pj: "Thorne", promessa: "Não abandonar uns aos outros", img: "icons/creatures/abilities/lion-roar-yellow.webp" },
	{ role: "promessaUrich", pj: "Urich", promessa: "Matar a assassina de cobra", img: "icons/creatures/reptiles/snake-fangs-bite-green-yellow.webp" },
	{ role: "promessaMaribel", pj: "Maribel", promessa: "Encontrar Aloysius", img: "icons/sundries/lights/lantern-iron-yellow.webp" },
	{ role: "promessaOcto", pj: "Octo", promessa: "Matar um certo alguém", img: "icons/magic/perception/eye-slit-orange.webp" },
	{ role: "promessaBadawi", pj: "Badawi", promessa: "Não hesitar perante o mal", img: "icons/magic/light/beams-explosion-blue.webp" },
	{ role: "promessaKaelion", pj: "Kaelion", promessa: "Morrer em uma grande batalha", img: "icons/weapons/swords/greatsword-guard-gold-worn.webp" }
];

if (!game.user.isGM) return ui.notifications.error("Execute esta macro como Mestre.");

// Marca do módulo giriarpg-coracao-de-rubi (o build exige em todo documento gerado).
const TAG = "pjs";
const FLAGS = (role) => ({ world: role ? { cdr: TAG, cdrRole: role } : { cdr: TAG } });
const pasta = game.folders.find((f) => f.type === "Item" && f.getFlag?.("world", "cdr") === TAG)
	?? await Folder.create({ name: "CdR · Poderes dos jogadores", type: "Item", color: "#8b1a1a", flags: FLAGS() });

const papeis = new Set(PROMESSAS.map((p) => p.role));
const velhos = game.items.filter((i) => papeis.has(i.getFlag?.("world", "cdrRole")));
if (velhos.length) await Item.deleteDocuments(velhos.map((i) => i.id));

await Item.createDocuments(PROMESSAS.map(({ role, pj, promessa, img }) => ({
	name: `Promessa de ${pj}: ${promessa}`,
	type: "poder",
	img,
	folder: pasta.id,
	flags: FLAGS(role),
	system: {
		description: {
			value: `<p><em>Promessa feita por ${pj} no funeral de Sir Shimba Lionhart.</em></p>
<p><strong>${promessa}.</strong></p>`,
			unidentified: ""
		},
		source: "Poder customizado — mesa Coração de Rubi",
		tipo: "geral",
		subtipo: "Customizado",
		ativacao: { execucao: "passive", custo: 0, qtd: "", condicao: "", special: "" },
		duracao: { value: 0, units: "perm", special: "" },
		alcance: "self",
		rolls: []
	}
})));

ui.notifications.info(`Criados: ${PROMESSAS.length} poderes com as promessas do funeral do Shimba.`);
