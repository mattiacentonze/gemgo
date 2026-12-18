"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, Car, Clock3, Coins, Leaf, ParkingCircle, Users } from "lucide-react";
import type { Locale } from "../domain";
import DestinationPhoto from "./DestinationPhoto";

const copy = {
  en: { original: "Your original plan", hotspot: "Fénis Castle", suggested: "GemGo suggests", alternative: "Châtillon · Ussel & Gamba", crowd: "Higher crowd expected", parking: "Busier peak parking", peak: "Peak period", lower: "Usually less crowded", away: "Short valley hop in Valle d’Aosta", similar: "Historic castles & valley views", points: "+60 GemPoints", choose: "Choose this alternative" },
  it: { original: "Il tuo piano originale", hotspot: "Castello di Fénis", suggested: "GemGo suggerisce", alternative: "Châtillon · Ussel e Gamba", crowd: "Affollamento più alto previsto", parking: "Parcheggio più richiesto", peak: "Fascia di punta", lower: "Generalmente meno affollato", away: "Breve spostamento in Valle d’Aosta", similar: "Castelli storici e vista sulla valle", points: "+60 GemPoints", choose: "Scegli questa alternativa" },
  de: { original: "Dein ursprünglicher Plan", hotspot: "Schloss Fénis", suggested: "GemGo empfiehlt", alternative: "Châtillon · Ussel & Gamba", crowd: "Höherer Andrang erwartet", parking: "Stärker belegte Parkplätze", peak: "Stoßzeit", lower: "Meist weniger besucht", away: "Kurze Fahrt im Aostatal", similar: "Historische Burgen und Talblick", points: "+60 GemPoints", choose: "Alternative auswählen" },
  fr: { original: "Votre projet initial", hotspot: "Château de Fénis", suggested: "GemGo propose", alternative: "Châtillon · Ussel & Gamba", crowd: "Affluence plus élevée prévue", parking: "Stationnement plus chargé", peak: "Période de pointe", lower: "Généralement moins fréquenté", away: "Court trajet en Vallée d’Aoste", similar: "Châteaux historiques et vue vallée", points: "+60 GemPoints", choose: "Choisir cette alternative" },
  sl: { original: "Vaš prvotni načrt", hotspot: "Grad Fénis", suggested: "GemGo predlaga", alternative: "Châtillon · Ussel in Gamba", crowd: "Pričakovana večja gneča", parking: "Bolj zasedeno parkirišče", peak: "Čas največjega obiska", lower: "Običajno manj gneče", away: "Kratka vožnja po Dolini Aoste", similar: "Zgodovinski gradovi in razgledi", points: "+60 GemPoints", choose: "Izberi alternativo" },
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
        <DestinationPhoto destinationId="catalogue-vda_024" autoPlay autoPlayIntervalMs={5600} compact interactive={false} priority name="Châtillon" region="Valle d’Aosta" />
        <div className="hero-card-facts">
          <span><Users size={19} />{t.lower}</span>
          <span><Car size={19} />{t.away}</span>
          <span><Leaf size={19} />{t.similar}</span>
          <strong><Coins size={19} />{t.points}</strong>
        </div>
        <Link href="/app/experience/catalogue-vda_024" className="button button-primary button-full">{t.choose}</Link>
      </article>
    </div>
  );
}
