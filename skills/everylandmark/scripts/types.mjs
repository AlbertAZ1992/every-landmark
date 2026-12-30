// Specific forms come before generic building types when an entity has several P31 values.
const groups = {
  bridge: "Q12280 Q537127 Q158438 Q12570 Q158555 Q158218 Q474",
  tower: "Q12518 Q1440476 Q1440300 Q11166728 Q39715 Q853854 Q200334 Q1798641 Q1068623 Q48356",
  defense: "Q23413 Q1785071 Q57821 Q82117",
  monument: "Q143912 Q170980 Q162875 Q12516 Q4989906 Q5003624",
  palace: "Q53536964 Q16560",
  worship:
    "Q2977 Q163687 Q34627 Q44613 Q845945 Q5393308 Q199451 Q842402 Q427287 Q44539 Q32815 Q16970",
  performance: "Q153562 Q1060829 Q24354 Q57660343",
  museum: "Q33506 Q207694 Q17431399 Q24699794 Q3329412",
  civic: "Q25550691 Q543654 Q1254933",
  venue: "Q483110 Q641226 Q1076486 Q1154710",
  transport: "Q55488 Q849706",
  wheel: "Q202570",
  artwork: "Q860861 Q179700",
  highrise: "Q11303 Q18142",
  landmark: "Q2319498",
  building: "Q41176 Q1021645",
};

const byGroup = Object.entries(groups).map(([name, ids]) => ({ name, ids: ids.split(" ") }));
export const types = byGroup.flatMap(({ ids }) => ids);

export function family(kinds = []) {
  const ids = new Set(kinds.map((value) => value.split("/").at(-1)));
  return byGroup.find((group) => group.ids.some((id) => ids.has(id)))?.name ?? "unknown";
}
