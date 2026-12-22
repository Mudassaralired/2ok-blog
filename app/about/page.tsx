import type { Metadata } from "next";

const SITE_URL = "https://2ok.lol";

export const metadata: Metadata = {
  title: "About",
  description:
    "About 2ok Home — simple, warm home decor and DIY ideas for real homes and real budgets.",
  openGraph: {
    title: "About | 2ok Home",
    description:
      "About 2ok Home — simple, warm home decor and DIY ideas for real homes and real budgets.",
    url: `${SITE_URL}/about`,
  },
  alternates: { canonical: `${SITE_URL}/about` },
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-14 md:py-20">
      <p className="text-xs font-semibold uppercase tracking-[0.22em] text-clay-dark">
        About
      </p>
      <h1 className="mt-3 font-display text-4xl font-bold tracking-tight md:text-5xl">
        Hi, this is 2ok Home.
      </h1>
      <div className="article-body mt-8">
        <p>
          2ok Home is a home decor and DIY blog for people who love beautiful
          spaces but live in the real world — rentals, small rooms, tight
          budgets, and all.
        </p>
        <p>
          The idea is simple: a beautiful home isn&apos;t about how much you
          spend. It&apos;s about light, texture, and small intentional
          choices — a well-placed mirror, a thrifted vase, candles in the
          right corner. Most ideas here cost little, and every guide is
          written so a complete beginner can follow it.
        </p>
        <h2>What you&apos;ll find here</h2>
        <ul>
          <li>
            <strong>DIY wall decor</strong> — our main focus: projects with
            real costs, exact sizes, and clear steps.
          </li>
          <li>
            <strong>Small-space ideas</strong> — tricks that make compact
            rooms feel open and calm.
          </li>
          <li>
            <strong>Seasonal decor</strong> — Christmas, winter, and
            everything in between.
          </li>
          <li>
            <strong>Budget decorating</strong> — the thrifted, the
            repurposed, and the free.
          </li>
        </ul>
        <h2>How I work</h2>
        <p>
          Every article starts with research: what the best guides on the
          topic cover, what they miss, and what the materials actually cost.
          Then I write the version I wish I&apos;d found — exact
          measurements, honest weight limits, what can go wrong, and when an
          idea simply isn&apos;t worth your money. If a guide ever contains
          affiliate links, it will say so clearly in the article. See our{" "}
          <a href="/disclaimer">Disclaimer</a> for details.
        </p>
        <h2>About the author</h2>
        <p>
          2ok Home is run by{" "}
          <a href="/author/mudassar-ali">Mudassar Ali</a>, who believes
          beautiful rooms don&apos;t need big budgets — just light, texture,
          and small intentional choices, planned carefully before a single
          hole goes in the wall.
        </p>
        <p>
          Have an idea, a question, or a room you&apos;d like help with?{" "}
          <a href="/contact">Get in touch</a>.
        </p>
      </div>
    </div>
  );
}
