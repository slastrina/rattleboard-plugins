const MESSAGES = [
  "You are worth it",
  "You are enough",
  "Small steps count",
  "Give yourself some credit",
  "You make a difference",
  "You are allowed to rest",
  "You can begin again",
  "Your best can look different today",
  "Look how far you have come",
  "You handled a lot today",
  "Good things take practice",
  "You are doing something brave",
  "Take it one step at a time",
  "You can ask for help",
  "Your ideas matter",
  "Make room for what you love",
  "You deserve a little kindness",
  "You have done hard things before",
  "Let yourself be a beginner",
  "There is room for you here",
  "Take the win",
  "Rest is part of the work",
  "You can change your mind",
  "You showed up. That counts.",
  "Your effort matters",
  "There is time to grow",
  "A little progress is still progress",
  "Keep going at your own pace",
  "Celebrate what went right",
  "Take a breath. Ease your shoulders.",
  "You get to start fresh",
  "Be proud of the work you put in",
];

export default function (ctx) {
  const shown = ctx.store.get("shown") || [];
  const startingOver = shown.length === MESSAGES.length;
  // Keep the last message out of the first draw of the next round.
  const excluded = startingOver ? shown.slice(-1) : shown;
  const available = MESSAGES.map((_, index) => index).filter((index) => !excluded.includes(index));
  const next = available[Math.floor(Math.random() * available.length)];

  ctx.store.set("shown", startingOver ? [next] : [...shown, next]);
  return { text: MESSAGES[next] };
}
