# Finding the confusion

A figure answers one question. Pick the question before anything else; a figure built around a topic ("TCP") shows everything and explains nothing, while a figure built around a confusion ("why doesn't one lost packet break the download?") has a clear moment of payoff.

## Evidence, strongest first

1. **The reader's own questions.** In a conversation, every follow-up ("wait, why does...", "but then how...") marks a place where understanding broke. Quote it, build for it.
2. **Gaps in the source.** Read the paper, docs or code for places that compress:
   - "it is easy to see", "note that", "it follows", "trivially", "without loss of generality"
   - a derivation that skips more than one algebraic step
   - a shape, type or unit that changes (L × D becomes L × L; bytes become pages)
   - an order of operations that changes, or a loop that is restructured
   - a symbol used before it is explained, or an equation dense with indices
   - a result that contradicts intuition (more arithmetic yet faster; adding a server moves only a few keys)
   - anything the authors themselves drew a figure for
3. **What others ask.** Issue trackers, Q&A sites, review comments, forum threads, and the sections other explainers spend the most words on.
4. **The two-leap test.** For each claim, ask "why?". If the answer needs two or more leaps of reasoning the source does not spell out, readers stall there.

## Writing the question

- Phrase it the way a smart outsider would ask it, in plain words: "Why is 0.1 + 0.2 not 0.3?" not "IEEE 754 rounding semantics".
- It must have a single answer that a figure can show. "How does Git work?" is a topic. "What is a branch, really?" has an answer: a movable pointer to a commit.
- Rank the questions by how much later understanding depends on them. Build the foundation first.

## Deciding with the user

When the user is present and the request is broad, send one short message: the ranked questions, one line of evidence each, and the default you will build. Proceed with the default if they do not choose. When working unattended, build the top one to three and state in the page or in your reply which evidence selected them. Never present a guess as a measured fact.

## The gist

Every page opens with the question as its title and a one or two sentence answer right under it. The answer is stated plainly before any figure: the figures show why it is true, they do not withhold the punchline.
