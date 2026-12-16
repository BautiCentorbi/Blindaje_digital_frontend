import type { MetadataRoute } from "next";

// Permite instalar la app. En iPhone es requisito para recibir avisos.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/residentes",
    name: "Blindaje Digital",
    short_name: "Blindaje",
    description: "Autorizá quién entra a tu casa.",
    lang: "es",
    start_url: "/residentes",
    scope: "/",
    display: "standalone",
    background_color: "#f4f4f6",
    theme_color: "#f4f4f6",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
