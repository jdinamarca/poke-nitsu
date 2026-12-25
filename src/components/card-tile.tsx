"use client";

import Link from "next/link";
import { languageLabel } from "@/catalog/labels";
import type { CardImageSource } from "@/images/candidates";
import { CardImage } from "./card-image";
import { ErrorText, QuantityControl, useQuantity } from "./quantity-control";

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
  /** Idiomas, distintos del mostrado, en los que ya la tengo. */
  otherLanguages: string[];
};

export function CardTile(props: CardTileProps) {
  const { quantity, change, error } = useQuantity(props.printingId, props.quantity);
  const language = languageLabel(props.language);
  const owned = quantity > 0 || props.otherLanguages.length > 0;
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
        <QuantityControl
          quantity={quantity}
          label={`${props.name} ${props.number} de ${props.setName}, ${props.title}, ${language}`}
          onChange={change}
        />
        {error && <ErrorText>{error}</ErrorText>}
      </div>
    </li>
  );
}
