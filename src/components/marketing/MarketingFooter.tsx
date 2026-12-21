import { Link } from "@/lib/router-compat";
import { routes, tagline } from "@/content/marketing";
import { HasItLogo } from "@/components/brand/HasItLogo";

const columns = [
  {
    title: "Product",
    links: [
      { label: "How it works", to: routes.howItWorks },
      { label: "Projects", to: routes.projects },
      { label: "For communities", to: routes.communities },
      { label: "Get the app", to: routes.install },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "Trust & safety", to: routes.trust },
      { label: "FAQ", to: routes.faq },
      { label: "Contact", to: routes.contact },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About", to: routes.about },
      { label: "Privacy", to: routes.privacy },
      { label: "Terms", to: routes.terms },
    ],
  },
];

export const MarketingFooter = () => (
  <footer className="border-t border-border pb-10 pt-14">
    <div className="mx-auto grid max-w-[1200px] gap-8 px-5 sm:px-6 md:grid-cols-[minmax(0,1.6fr)_repeat(3,minmax(0,1fr))]">
      <div>
        <HasItLogo size={22} />
        <p className="mt-2 max-w-xs text-muted-foreground">{tagline}</p>
      </div>
      {columns.map((col) => (
        <nav key={col.title} aria-label={col.title}>
          <p className="mb-1 font-extrabold">{col.title}</p>
          <ul>
            {col.links.map((link) => (
              <li key={link.label}>
                <Link
                  to={link.to}
                  className="flex min-h-11 items-center rounded-lg text-ink-soft hover:text-foreground hover:underline focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
  </footer>
);
