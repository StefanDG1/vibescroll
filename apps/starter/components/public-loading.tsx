import { PublicIntro, PublicPage } from "./site";

export function PublicLoading({
  title,
  description,
  back,
  reader = false,
}: {
  title: string;
  description?: string;
  back?: { href: string; label: string };
  reader?: boolean;
}) {
  return (
    <PublicPage layout={reader ? "reader" : "standard"}>
      <PublicIntro title={title} back={back}>
        {description && <p>{description}</p>}
      </PublicIntro>
      <output className="sr-only">
        {reader ? "Loading the reader" : "Loading results"}
      </output>
      <div className="public-loading" aria-busy="true" aria-hidden="true">
        <div className={reader ? "public-loading-reader" : "public-card-grid"}>
          {["first", "second", "third"].map((key) => (
            <div key={key} className="public-list-card">
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      </div>
    </PublicPage>
  );
}
