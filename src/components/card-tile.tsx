"use client";

import Link from "next/link";
import { languageLabel } from "@/catalog/labels";
import type { CardImageSource } from "@/images/candidates";
import type { Wish } from "@/master-set/load";
import { formatMoney } from "./money";
import { CardImage } from "./card-image";
import { ErrorText, QuantityControl, useQuantity } from "./quantity-control";
import { PRIORITY_LABELS, useWish, WishToggle } from "./wish-button";

export type CardTileProps = {
  cardId: number;
  printingId: number;
  quantity: number;
  name: string;
  setName: string;
  number: string;
  title: string;
  language: string;
  images: CardImageSource[];
  wish: Wish | null;
  /** Dónde están las copias de esta carta, en cualquier idioma. */
  locations: string[];
  /** Idiomas, distintos del mostrado, en los que ya la tengo. */
  otherLanguages: string[];
};

export function CardTile(props: CardTileProps) {
  const { quantity, change, error } = useQuantity(props.printingId, props.quantity);
  const wish = useWish(props.printingId, props.wish);
  const language = languageLabel(props.language);
  const owned = quantity > 0 || props.otherLanguages.length > 0;
  const label = `${props.name} ${props.number} de ${props.setName}, ${props.title}, ${language}`;
  return (
    <li className="flex flex-col">
      <Link href={`/carta/${props.cardId}`} className="group rounded-md">
        <CardImage
          images={props.images}
          language={props.language}
          name={props.name}
          setName={props.setName}
          number={props.number}
          missing={!owned}
        />
        <p className="mt-2 text-sm leading-snug font-semibold group-hover:underline">
          {props.name} <span className="tabular-nums">{props.number}</span>
        </p>
        <p className="text-sm leading-snug text-muted-foreground">
          {props.setName}
          <br />
          {props.title}
          <br />
          {language}
        </p>
      </Link>
      <div className="mt-auto pt-2">
        {props.otherLanguages.length > 0 && (
          <p className="mb-1.5 text-sm leading-snug font-medium text-primary">
            La tienes en {props.otherLanguages.map((l) => languageLabel(l).toLowerCase()).join(", ")}
          </p>
        )}
        {props.locations.length > 0 && (
          <p className="mb-1.5 text-sm leading-snug text-muted-foreground">
            En {props.locations[0]}
            {props.locations.length > 1 && ` y ${props.locations.length - 1} más`}
          </p>
        )}
        {wish.wish && (
          <p className="mb-1.5 text-sm leading-snug font-medium text-primary">
            Deseada, prioridad {PRIORITY_LABELS[wish.wish.priority]}
            {wish.wish.maxPrice !== null && `, hasta ${formatMoney(wish.wish.maxPrice, wish.wish.currency)}`}
          </p>
        )}
        <div className="flex gap-1.5">
          <div className="min-w-0 flex-1">
            <QuantityControl quantity={quantity} label={label} onChange={change} />
          </div>
          <WishToggle wished={wish.wish !== null} label={label} onToggle={wish.toggle} />
        </div>
        {error && <ErrorText>{error}</ErrorText>}
        {wish.error && <ErrorText>{wish.error}</ErrorText>}
      </div>
    </li>
  );
}
