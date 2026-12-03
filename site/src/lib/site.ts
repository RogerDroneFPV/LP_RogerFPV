export const site = {
  owner: "Roger Santos",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "https://rogerfpv.com.br",
  whatsapp: "5569992101315",
  whatsappDisplay: "(69) 99210-1315",
  email: "roger.drone.fpv@gmail.com",
  instagram: "https://www.instagram.com/roger.fpv/",
  base: "Ariquemes · RO",
} as const;

export function whatsappLink(message = "Olá Roger! Vi seu site e quero um orçamento de filmagem aérea.") {
  return `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(message)}`;
}
