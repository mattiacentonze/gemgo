"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, Car, Clock3, Coins, Leaf, ParkingCircle, Users } from "lucide-react";
import type { Locale } from "../domain";
import DestinationPhoto from "./DestinationPhoto";

const copy = {
  en: { original: "Your original plan", hotspot: "Fénis Castle", suggested: "GemGo suggests", alternative: "Aymavilles Castle", crowd: "Higher crowd expected", parking: "Busier peak parking", peak: "Peak period", lower: "Usually less crowded", away: "~23 min by car · 24 km", similar: "Four-tower castle & vineyard views", points: "+60 GemPoints", choose: "Choose this alternative" },
  it: { original: "Il tuo piano originale", hotspot: "Castello di Fénis", suggested: "GemGo suggerisce", alternative: "Castello di Aymavilles", crowd: "Affollamento più alto previsto", parking: "Parcheggio più richiesto", peak: "Fascia di punta", lower: "Generalmente meno affollato", away: "~23 min in auto · 24 km", similar: "Castello a quattro torri tra i vigneti", points: "+60 GemPoints", choose: "Scegli questa alternativa" },
  de: { original: "Dein ursprünglicher Plan", hotspot: "Schloss Fénis", suggested: "GemGo empfiehlt", alternative: "Schloss Aymavilles", crowd: "Höherer Andrang erwartet", parking: "Stärker belegte Parkplätze", peak: "Stoßzeit", lower: "Meist weniger besucht", away: "~23 Min. mit dem Auto · 24 km", similar: "Schloss mit vier Türmen & Weinbergen", points: "+60 GemPoints", choose: "Alternative auswählen" },
  fr: { original: "Votre projet initial", hotspot: "Château de Fénis", suggested: "GemGo propose", alternative: "Château d’Aymavilles", crowd: "Affluence plus élevée prévue", parking: "Stationnement plus chargé", peak: "Période de pointe", lower: "Généralement moins fréquenté", away: "~23 min en voiture · 24 km", similar: "Château à quatre tours et vignobles", points: "+60 GemPoints", choose: "Choisir cette alternative" },
  sl: { original: "Vaš prvotni načrt", hotspot: "Grad Fénis", suggested: "GemGo predlaga", alternative: "Grad Aymavilles", crowd: "Pričakovana večja gneča", parking: "Bolj zasedeno parkirišče", peak: "Čas največjega obiska", lower: "Običajno manj gneče", away: "~23 min z avtom · 24 km", similar: "Grad s štirimi stolpi in vinogradi", points: "+60 GemPoints", choose: "Izberi alternativo" },
} as const;

export default function HeroComparison({ locale }: { locale: Locale }) {
  const t = copy[locale];
  return (
    <div className="hero-comparison" aria-label={`${t.hotspot} → ${t.alternative}`}>
      <article className="hero-plan-card hero-plan-original">
        <span className="hero-card-kicker">{t.original}</span>
        <DestinationPhoto destinationId="catalogue-vda_004" autoPlay autoPlayIntervalMs={4800} compact interactive={false} priority name="Fénis Castle" region="Valle d’Aosta" />
        <div className="hero-card-facts">
          <span><Users size={19} />{t.crowd}</span>
          <span><ParkingCircle size={19} />{t.parking}</span>
          <span><Clock3 size={19} />{t.peak}</span>
        </div>
      </article>
      <span className="hero-plan-arrow"><ArrowRight className="desktop-arrow" size={24} /><ArrowDown className="mobile-arrow" size={24} /></span>
      <article className="hero-plan-card hero-plan-alternative">
        <span className="hero-card-kicker">{t.suggested}</span>
        <DestinationPhoto destinationId="catalogue-vda_037" autoPlay autoPlayIntervalMs={5600} compact interactive={false} priority name="Aymavilles Castle" region="Valle d’Aosta" />
        <div className="hero-card-facts">
          <span><Users size={19} />{t.lower}</span>
          <span><Car size={19} />{t.away}</span>
          <span><Leaf size={19} />{t.similar}</span>
          <strong><Coins size={19} />{t.points}</strong>
        </div>
        <Link href="/app/experience/catalogue-vda_037" className="button button-primary button-full">{t.choose}</Link>
      </article>
    </div>
  );
}
