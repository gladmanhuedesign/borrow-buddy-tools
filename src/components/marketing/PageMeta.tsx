import { Helmet } from "react-helmet-async";

const SITE = "https://borrow-buddy-tools.lovable.app";

interface PageMetaProps {
  /** Under 60 characters. */
  title: string;
  /** Under 160 characters. */
  description: string;
  /** The page's own path, e.g. "/how-it-works". */
  path: string;
}

/** Each public page's own title, description and canonical link. */
export const PageMeta = ({ title, description, path }: PageMetaProps) => (
  <Helmet>
    <title>{title}</title>
    <meta name="description" content={description} />
    <link rel="canonical" href={`${SITE}${path}`} />
    <meta property="og:title" content={title} />
    <meta property="og:description" content={description} />
    <meta property="og:url" content={`${SITE}${path}`} />
    <meta name="twitter:title" content={title} />
    <meta name="twitter:description" content={description} />
  </Helmet>
);
