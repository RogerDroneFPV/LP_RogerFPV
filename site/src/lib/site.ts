export const site = {
  name: "Roger.FPV",
  owner: "Roger Santos",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://rogerfpv.com.br",
  whatsapp: "5569992101315",
  whatsappDisplay: "(69) 99210-1315",
  email: "roger.sntm@gmail.com",
  instagram: "https://www.instagram.com/roger.fpv/",
  instagramHandle: "@roger.fpv",
  base: "Ariquemes · RO",
  cities: ["Ariquemes", "Porto Velho", "Ji-Paraná", "Cacoal"],
  coords: "9°54'48\"S 63°02'27\"W",
} as const;

export function whatsappLink(message = "Olá Roger! Vi seu site e quero um orçamento de filmagem aérea.") {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
