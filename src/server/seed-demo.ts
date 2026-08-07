import "server-only";
import { db } from "@/db";
import { users, subjects, studySets, terms, questions } from "@/db/schema";
import { and, eq } from "drizzle-orm";

/**
 * Seeds demo content at most once per user. Several independent requests can
 * race to seed the same brand-new user — the JIT sync in getOrCreateUser,
 * the Clerk webhook's user.created handler, and (in practice) Next.js's own
 * automatic Link prefetch of /home firing a second/third concurrent request
 * for the same navigation. Whichever request wins the atomic false->true
 * flip on has_seeded_demo is the one that actually inserts; the others must
 * wait for it rather than rendering immediately with no data — an earlier
 * version returned instantly on loss and users could land on a page that
 * looked seed-less even though seeding was already committed a moment later.
 */
export async function seedDemoContentIfNeeded(userId: string) {
  const [claimed] = await db
    .update(users)
    .set({ hasSeededDemo: true })
    .where(and(eq(users.id, userId), eq(users.hasSeededDemo, false)))
    .returning({ id: users.id });

  if (claimed) {
    await seedDemoContent(userId);
    return;
  }

  // Lost the race — poll briefly for the winner's insert instead of
  // returning immediately with nothing to show.
  for (let attempt = 0; attempt < 15; attempt++) {
    const existing = await db.query.subjects.findFirst({ where: eq(subjects.userId, userId) });
    if (existing) return;
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
}

/**
 * Seeds one polished demo study set for a brand-new user so the app never
 * feels empty on first login. Pure DB inserts — no AI call, so it works even
 * without an API key configured. Demonstrates contextual examples grounded
 * in a fictional econometrics lecture (spec section 42).
 */
async function seedDemoContent(userId: string) {
  const [subject] = await db
    .insert(subjects)
    .values({ userId, name: "Econometrics", icon: "book", color: "violet" })
    .returning();

  const [set] = await db
    .insert(studySets)
    .values({
      userId,
      subjectId: subject.id,
      title: "Omitted Variable Bias — Demo Set",
      description: "A sample set showing how Mindloop grounds examples in your actual material. Delete anytime.",
      status: "ready",
      isDemo: true,
    })
    .returning();

  const demoTerms = [
    {
      term: "Omitted Variable Bias",
      definition:
        "Bias in an estimated regression coefficient caused by leaving out a variable that affects the dependent variable and is correlated with an included explanatory variable.",
      example:
        "If a wage regression estimates the effect of education while excluding ability, and ability both influences wages and is correlated with education, the estimated education coefficient may suffer from omitted variable bias.",
      aliases: ["OVB"],
      relatedConcepts: ["Confounding", "Endogeneity", "Multiple Regression"],
      topic: "Regression",
      difficulty: "medium",
      importance: 5,
    },
    {
      term: "Endogeneity",
      definition: "When an explanatory variable is correlated with the error term, violating a core OLS assumption.",
      example: "Ability is an unobserved factor correlated with both education and wages, making education endogenous in a simple wage regression.",
      aliases: [],
      relatedConcepts: ["Omitted Variable Bias", "Instrumental Variables"],
      topic: "Regression",
      difficulty: "medium",
      importance: 4,
    },
    {
      term: "Instrumental Variable",
      definition: "A variable used to isolate exogenous variation in an endogenous explanatory variable — it must affect the treatment but not directly affect the outcome.",
      example: "In the schooling example, distance to the nearest college could serve as an instrumental variable if it affects education but does not directly affect wages.",
      aliases: ["IV"],
      relatedConcepts: ["Endogeneity", "Two-Stage Least Squares", "Exclusion Restriction"],
      topic: "Causal Inference",
      difficulty: "hard",
      importance: 5,
    },
    {
      term: "Confounding Variable",
      definition: "A variable that influences both the independent and dependent variable, creating a spurious association if left uncontrolled.",
      example: "Ability confounds the relationship between education and wages: it drives people to pursue more education and independently makes them more productive.",
      aliases: [],
      relatedConcepts: ["Omitted Variable Bias"],
      topic: "Regression",
      difficulty: "easy",
      importance: 3,
    },
    {
      term: "Multiple Regression",
      definition: "A regression model that estimates the relationship between a dependent variable and two or more explanatory variables simultaneously.",
      example: "Adding a proxy for ability, like a standardized test score, alongside education in the wage regression helps control for the confound.",
      aliases: [],
      relatedConcepts: ["Omitted Variable Bias", "Confounding Variable"],
      topic: "Regression",
      difficulty: "easy",
      importance: 3,
    },
  ];

  await db.insert(terms).values(
    demoTerms.map((t, i) => ({
      studySetId: set.id,
      term: t.term,
      definition: t.definition,
      example: t.example,
      aliases: t.aliases,
      relatedConcepts: t.relatedConcepts,
      topic: t.topic,
      difficulty: t.difficulty,
      importance: t.importance,
      position: i,
      sourceExcerpt: null,
    }))
  );

  await db.insert(questions).values([
    {
      studySetId: set.id,
      type: "multiple_choice",
      prompt: "Omitted variable bias occurs when the omitted variable is:",
      choices: [
        "Correlated with an included regressor and affects the outcome",
        "Perfectly uncorrelated with every regressor",
        "Measured with no error",
        "A dummy variable",
      ],
      answer: "Correlated with an included regressor and affects the outcome",
      explanation: "Both conditions are required — correlation with a regressor alone, without an effect on the outcome, wouldn't bias the coefficient.",
      difficulty: "medium",
      topic: "Regression",
    },
    {
      studySetId: set.id,
      type: "true_false",
      prompt: "A valid instrumental variable can directly affect the outcome variable.",
      choices: ["True", "False"],
      answer: "False",
      explanation: "The exclusion restriction requires the instrument to affect the outcome only through the endogenous variable, not directly.",
      difficulty: "medium",
      topic: "Causal Inference",
    },
  ]);
}
