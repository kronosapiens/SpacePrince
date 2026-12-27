import { CREDITS } from "@/copy/interface";
import { CITATIONS } from "@/data/chorus";

export function Credits() {
  return (
    <article className="about credits">
      <h2>{CREDITS.title}</h2>
      <p>{CREDITS.intro}</p>
      {CITATIONS.map(({ author, works }) => (
        <section key={author}>
          <h3>{author}</h3>
          <ul>
            {works.map((work) => (
              <li key={`${work.source}|${work.translation}`}>
                <a href={work.source_url} target="_blank" rel="noopener noreferrer">{work.source}</a>
                {work.translation && <span>{CREDITS.translatedBy(work.translation)}</span>}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </article>
  );
}
