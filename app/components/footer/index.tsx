import { SiteFooter } from "@/vendor/site-header";
import { PUB_CONSTITUTION_URL, PUB_PROJECT_URL } from "@/constants";

export const Footer = () => (
  <SiteFooter
    siteUrl={PUB_PROJECT_URL}
    background="var(--page-ground-shade)"
    productGroup={{
      title: "Governance",
      links: [{ label: "DAO Constitution", href: PUB_CONSTITUTION_URL }],
    }}
  />
);
