import type { MetadataRoute } from "next";

/** В поиске нужна только главная; рабочие страницы закрыты и сами. */
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: "/api/" } };
}
