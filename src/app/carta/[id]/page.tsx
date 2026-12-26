import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { REGION_LABELS } from "@/catalog/labels";
import { loadCard } from "@/collection/load";
import { CardActions, VariantSection } from "@/components/card-editor";
import { CardImage } from "@/components/card-image";
import { CollectionLink } from "@/components/collection-link";
import { getDb } from "@/db/app";
import type { CardDetail } from "@/collection/load";

export const metadata: Metadata = { title: "Carta" };

export default function CardPage({ params }: PageProps<"/carta/[id]">) {
  return (
    <>
      <CollectionLink className="inline-flex min-h-11 items-center text-sm underline underline-offset-4">
        Volver a la colección
      </CollectionLink>
      <Suspense fallback={<p className="py-8">Buscando la carta…</p>}>
        <Detail params={params} />
      </Suspense>
    </>
  );
}

async function Detail({ params }: Pick<PageProps<"/carta/[id]">, "params">) {
  const { id } = await params;
  const card = /^\d{1,9}$/.test(id) ? await loadCard(getDb(), Number(id)) : null;
  if (!card) notFound();
  return (
    <div className="mt-2 grid gap-8 md:grid-cols-[minmax(0,20rem)_1fr]">
      <div className="mx-auto w-full max-w-64 md:max-w-none">
        <div className="md:sticky md:top-6">
          <CardImage {...card} quality="high" />
        </div>
      </div>
      <div>
        <h1 className="text-3xl font-bold">{card.name}</h1>
        <p className="mt-1">
          {card.setName}, n.º {card.number}
        </p>
        <p className="text-sm text-muted-foreground">
          {card.seriesName}, {REGION_LABELS[card.region]}
          {card.releaseDate && `, ${card.releaseDate.slice(0, 4)}`}
        </p>
        {card.illustrator && (
          <p className="text-sm text-muted-foreground">Ilustración de {card.illustrator}</p>
        )}
        {card.cameo && (
          <p className="mt-3 rounded-md bg-accent px-3 py-2 text-sm">
            <span className="font-medium">Cameo:</span> Eevee aparece en la ilustración, pero no es
            el Pokémon de la carta. Cuenta en el master set solo si eliges «Con cameos» o «Solo
            cameos».
          </p>
        )}
        <PriceLinks card={card} />
        {card.excluded && (
          <p className="mt-3 rounded-md bg-accent px-3 py-2 text-sm font-medium">
            Excluiste esta carta: no cuenta en ningún master set.
          </p>
        )}
        <div className="mt-5">
          {card.variants.map((variant) => (
            <VariantSection key={variant.id} card={card} variant={variant} />
          ))}
          <CardActions card={card} />
        </div>
      </div>
    </div>
  );
}

/** Búsquedas en tiendas: el precio cambia y no se guarda aquí. */
function PriceLinks({ card }: { card: CardDetail }) {
  const query = `${card.name} ${card.setName} ${card.number}`;
  const tcgplayer = card.region === "japan" ? "pokemon-japan" : "pokemon";
  const links = [
    ["TCGplayer", `https://www.tcgplayer.com/search/${tcgplayer}/product?q=${encodeURIComponent(query)}`],
    [
      "Cardmarket",
      `https://www.cardmarket.com/es/Pokemon/Products/Search?searchString=${encodeURIComponent(`${card.name} ${card.setName}`)}`,
    ],
  ];
  return (
    <p className="mt-2 text-sm">
      Buscar precio en{" "}
      {links.map(([name, href], index) => (
        <span key={name}>
          {index > 0 && " o "}
          <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">
            {name}
          </a>
        </span>
      ))}
    </p>
  );
}
