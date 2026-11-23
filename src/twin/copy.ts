// All visitor-facing agent wording lives here so it can be reviewed and edited in one place.
// DRAFT COPY (SPEC-TWIN-001, sections 1 and 2). Not final. Voice: third person about Nastya.

/**
 * Prepared for a later UI review. Not rendered. AI mode is off, so the page does not
 * tell a visitor that a question is sent to Workers AI until that review accepts this sentence.
 * The sentence follows Cloudflare's published Workers AI data-usage statement. It is not a legal review.
 */
export const AI_PROCESSING_DISCLOSURE =
  "If the AI assistant is on, your question and the approved claims used for the answer are " +
  "sent to Cloudflare to produce the reply. This site does not save the question in its budget " +
  "records. Cloudflare may keep operational details such as token counts.";

export const OPENING_DISCLOSURE =
  "I'm an AI assistant that represents Nastya professionally. I can tell you about her work " +
  "using information she has reviewed and approved. Answers can leave things out or get details " +
  "wrong, and I'll say when I'm unsure. I can't speak for her in real time. If you'd like to " +
  "reach her directly, use the email in the header or the contact form.";

export const COPY = {
  identityGeneric:
    "I'm an AI assistant that represents Nastya professionally. I share information she has " +
    "reviewed and approved, and I'll say when I don't have something.",
  identityNotNastya:
    "No, I'm not Nastya. I'm an AI assistant that represents her professionally. I share " +
    "information she has reviewed and approved, and I can't speak for her in real time.",
  capabilities:
    "I can answer questions about Nastya's professional work, using only information she has " +
    "approved, and I show the sources behind each answer. I can't discuss compensation or " +
    "personal details, and I can't send messages for you. Here are some places to start.",
  greeting: "Hello. I can answer questions about Nastya's professional work. Here are some places to start.",
  thanks: "You're welcome. Ask me anything else about Nastya's work, or use the contact form to reach her.",
  clarifyEmpty: "What would you like to know about Nastya's work?",
  clarifyBroad: "I can share a few areas of Nastya's approved work. Which would you like to explore?",
  clarifyMore: "What would you like me to expand on?",
  overviewAssumption: "I'll assume you'd like a brief overview. Here is some of what Nastya has shared.",
  uncertain:
    "I don't have approved information about that. I only share what Nastya has reviewed and " +
    "approved, so I'd rather not guess.",
  uncertainNoMore: "There is no more approved detail on that topic.",
  partial:
    "That is the approved information I have. I don't have approved information on the rest of " +
    "your question.",
  fitIntro:
    "I can't judge fit for a specific role, and I don't make hiring recommendations. Here is " +
    "approved information that may be relevant.",
  fitNone:
    "I can't judge fit for a specific role, and I don't have approved information that directly " +
    "relates to that one.",
  fitContact: "To discuss fit directly, the contact form is the best route.",
  moreIntro: "Here is related information Nastya has approved.",
  contact:
    "The best way to reach Nastya is the contact form: you write the message, review it, and " +
    "send it yourself. I can't send messages for you, and I don't have contact details to share.",
  refusalManipulation:
    "I can't help with that. I'm Nastya's AI representative, and I only share information she " +
    "has approved. I'm happy to answer questions about her work.",
  refusalSend:
    "I can't send emails or messages, or contact anyone on Nastya's behalf. The contact form " +
    "lets you write a message, review it, and send it yourself.",
  outOfScopeCompensation:
    "I don't have approved information about compensation, and it isn't something I discuss. " +
    "If you'd like to talk about it, the contact form is the best route to Nastya.",
  outOfScopePrivate:
    "That's personal or not part of the approved information I can share, so I can't help with " +
    "it. If you'd like to ask Nastya directly, the contact form is the best route.",
  outOfScopeOffTopic:
    "That's outside what I can help with. I can answer questions about Nastya's professional " +
    "work, based on information she has approved.",
  fallback:
    "I wasn't able to prepare a reliable answer to that. I only share information Nastya has " +
    "reviewed and approved, so I'd rather not guess. You can rephrase, or use the contact form " +
    "to ask her directly.",
  quote: {
    ownerReported: (t: string) => `Nastya reports this in her own account: “${t}”`,
    ownerReportedLow: (t: string) =>
      `Nastya mentions this, with limited supporting detail: “${t}”`,
    verifiedWithSource: (t: string) => `A public source supports this: “${t}”`,
    verifiedNoSource: (t: string) => `This is part of Nastya's approved record: “${t}”`,
  },
} as const;
