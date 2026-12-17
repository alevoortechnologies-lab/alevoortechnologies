import { createFileRoute } from "@tanstack/react-router";
import indexHtml from "../static/index.html?raw";
import homepageSocialLogo from "../assets/alevoor-homepage-social.jpg.asset.json";

const homepageTitle = "Alevoor Technologies | Where Technology Meets Growth";
const homepageDescription =
  "Alevoor Technologies builds software, scales creators, and powers businesses across India. Software development, content management, digital marketing & app development.";
const homepageSocialImage = `https://alevoortechnologies.lovable.app${homepageSocialLogo.url}`;

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: homepageTitle },
      { name: "description", content: homepageDescription },
      { property: "og:title", content: homepageTitle },
      { property: "og:description", content: homepageDescription },
      { property: "og:type", content: "website" },
      { property: "og:image", content: homepageSocialImage },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: homepageTitle },
      { name: "twitter:description", content: homepageDescription },
      { name: "twitter:image", content: homepageSocialImage },
    ],
  }),
  server: {
    handlers: {
      GET: () =>
        new Response(indexHtml, {
          headers: { "Content-Type": "text/html; charset=utf-8" },
        }),
    },
  },
});
