import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Locava",
    short_name: "Locava",
    description: "Fresh location updates from people nearby.",
    start_url: "/",
    display: "standalone",
    background_color: "#f7faf8",
    theme_color: "#157b5a",
  };
}
