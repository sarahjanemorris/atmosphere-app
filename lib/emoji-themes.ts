// Theme words for each status emoji, used to pick a quote that fits the mood.
// Each entry matches the start of a word, so "celebrat" matches "celebrate"
// and "celebration". Edit freely: more words means more matches.
export const EMOJI_THEMES: Record<string, string[]> = {
  "👍": ["good", "yes", "agree", "approv", "success", "progress", "positiv", "encourag", "well done"],
  "👎": ["fail", "mistake", "wrong", "disappoint", "setback", "defeat", "bad", "regret"],
  "💙": ["love", "heart", "kind", "compassion", "friend", "care", "tender"],
  "🔥": ["passion", "fire", "energy", "burn", "drive", "ambition", "bold", "desire", "power", "action"],
  "😆": ["laugh", "joy", "fun", "humor", "humour", "smil", "happ", "play", "cheer"],
  "😢": ["sad", "sorrow", "tear", "grief", "pain", "loss", "hurt", "lonel"],
  "🤔": ["think", "thought", "question", "wonder", "mind", "wisdom", "wise", "curio", "reason", "understand"],
  "😴": ["rest", "sleep", "tired", "calm", "peace", "quiet", "still", "patien", "slow", "relax"],
  "🎉": ["celebrat", "success", "achiev", "victor", "win", "triumph", "joy", "accomplish"],
  "🤩": ["amaz", "wonder", "inspir", "dream", "star", "imagin", "magic", "awe", "brilliant"],
  "😭": ["tear", "cry", "grief", "heartbreak", "pain", "suffer", "sorrow", "loss", "despair"],
  "🥳": ["celebrat", "party", "joy", "happ", "fun", "delight"],
  "😤": ["anger", "angry", "frustrat", "determin", "fight", "persist", "struggle", "overcome", "give up", "resolve"],
  "💀": ["death", "die", "dying", "mortal", "grave", "life is short", "fleeting"],
  "✨": ["magic", "shine", "light", "spark", "beaut", "wonder", "inspir", "glow"],
  "👀": ["see", "look", "watch", "observ", "notice", "vision", "attention", "eye"],
  "🙏": ["grat", "thank", "bless", "faith", "hope", "pray", "humil", "humble"],
  "📚": ["learn", "read", "book", "knowledge", "study", "educat", "wisdom", "teach"],
  "💻": ["work", "build", "creat", "technolog", "craft", "effort", "skill", "job"],
  "🍕": ["food", "eat", "share", "enjoy", "hunger", "hungry", "taste", "pleasure", "simple"],
  "🌴": ["relax", "vacation", "holiday", "travel", "journey", "freedom", "nature", "adventure", "sun", "escape"],
};

function escapeRegExp(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const patterns = new Map(
  Object.entries(EMOJI_THEMES).map(([emoji, words]) => [
    emoji,
    new RegExp(`\\b(${words.map(escapeRegExp).join("|")})`, "i"),
  ]),
);

// Whether a quote fits the emoji's theme. False for emojis without a theme.
export function matchesTheme(emoji: string, text: string): boolean {
  return patterns.get(emoji)?.test(text) ?? false;
}
