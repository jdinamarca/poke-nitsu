"use client";

import Image from "next/image";
import { useState } from "react";
import { languageLabel } from "@/catalog/labels";
import type { CardImageSource } from "@/images/candidates";

type Props = {
  /** En orden de preferencia: si una no carga, se prueba la siguiente. */
  images: CardImageSource[];
  /** Idioma que se espera ver; si la imagen es de otro, se avisa. */
  language?: string;
  name: string;
  setName: string;
  number: string;
  quality?: "low" | "high";
  /** La carta falta en la colección: se ve apagada. */
  missing?: boolean;
};

/** Imagen de la carta o, si ninguna fuente la tiene, un marcador con sus datos. */
export function CardImage({
  images,
  language,
  name,
  setName,
  number,
  quality = "low",
  missing = false,
}: Props) {
  const [failed, setFailed] = useState<string[]>([]);
  const image = images.find(({ url }) => !failed.includes(url));
  if (!image) {
    return (
      <div className="flex aspect-[63/88] w-full flex-col justify-between rounded-[4.5%/3.2%] border-2 border-dashed border-input bg-card p-[8%]">
        <span className="font-heading text-base leading-tight font-semibold">{name}</span>
        <span className="text-sm leading-snug">
          {setName}
          <br />
          N.º {number}
        </span>
      </div>
    );
  }
  const { url } = image;
  return (
    <div className="relative">
      <div className="pocket" data-owned={!missing}>
        <Image
          key={url}
          // Las propias son un archivo; TCGdex espera además la calidad.
          src={url.startsWith("/") ? url : `${url}/${quality}.webp`}
          alt={`${name}, ${setName} ${number}`}
          width={quality === "low" ? 245 : 600}
          height={quality === "low" ? 337 : 825}
          // TCGdex ya entrega el tamaño pedido y las propias se leen de este equipo.
          unoptimized
          loading={quality === "low" ? "lazy" : "eager"}
          onError={() => setFailed((urls) => [...urls, url])}
          className="aspect-[63/88] w-full rounded-[4.5%/3.2%] bg-muted object-cover"
        />
      </div>
      {language && image.language !== language && (
        <span className="absolute inset-x-[6%] bottom-[5%] rounded-md bg-card px-2 py-1 text-center text-xs leading-snug font-medium text-card-foreground">
          Imagen en {languageLabel(image.language).toLowerCase()}
        </span>
      )}
    </div>
  );
}
