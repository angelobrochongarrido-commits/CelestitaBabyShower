const ADJ = [
  "Feliz","Risueño","Tierno","Suavecito","Brillante","Mágico","Curioso","Soñador",
  "Saltarín","Travieso","Dulce","Cariñoso","Valiente","Juguetón","Estrellado",
  "Encantador","Celeste","Rosado","Lindo","Pequeñito","Alegre","Divertido",
];
const NOUN = [
  "Sapito","Conejito","Osito","Pollito","Patito","Gatito","Perrito","Elefantito",
  "Pandita","Ranita","Pingüino","Unicornio","Estrella","Lunita","Nubecita",
  "Burbujita","Caracol","Cupcake","Algodón","Chupete","Manta","Sonajero","Bebé",
];

export function randomNickname(): string {
  const a = ADJ[Math.floor(Math.random() * ADJ.length)];
  const n = NOUN[Math.floor(Math.random() * NOUN.length)];
  const num = Math.floor(Math.random() * 900) + 10;
  return `${n}${a}${num}`;
}
