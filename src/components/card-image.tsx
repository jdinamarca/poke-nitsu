import Image from "next/image";

type Props = {
  imageUrl: string | null;
  name: string;
  setName: string;
  number: string;
  quality?: "low" | "high";
};

/** Imagen de la carta o, si ninguna fuente la tiene, un marcador con sus datos. */
export function CardImage({ imageUrl, name, setName, number, quality = "low" }: Props) {
  if (!imageUrl) {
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
  return (
    <Image
      // Las propias son un archivo; TCGdex espera además la calidad.
      src={imageUrl.startsWith("/") ? imageUrl : `${imageUrl}/${quality}.webp`}
      alt={`${name}, ${setName} ${number}`}
      width={quality === "low" ? 245 : 600}
      height={quality === "low" ? 337 : 825}
      // TCGdex ya entrega el tamaño pedido y las propias se leen de este equipo.
      unoptimized
      loading={quality === "low" ? "lazy" : "eager"}
      className="aspect-[63/88] w-full rounded-[4.5%/3.2%] bg-muted object-cover"
    />
  );
}
