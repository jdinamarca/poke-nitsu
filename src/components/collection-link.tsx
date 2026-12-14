"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ComponentProps } from "react";

const KEY = "coleccion";
export const rememberCollectionView = (query: string) => sessionStorage.setItem(KEY, query);

/** Vuelve a la colección con los filtros que tenía. */
export function CollectionLink(props: Omit<ComponentProps<typeof Link>, "href">) {
  const router = useRouter();
  return (
    <Link
      {...props}
      href="/"
      onNavigate={(event) => {
        const query = sessionStorage.getItem(KEY);
        if (!query || window.location.pathname === "/") return;
        event.preventDefault();
        router.push(`/${query}`);
      }}
    />
  );
}
