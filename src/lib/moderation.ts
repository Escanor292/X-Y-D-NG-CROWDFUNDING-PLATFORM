import { prisma } from '@/lib/prisma';

function normalize(value: string) {
  return value.toLowerCase().replace(/\s+/g, ' ').trim();
}

export const DEFAULT_BANNED_WORDS: Array<{ value: string; reason: string }> = [
  { value: 'pussy', reason: 'Profanity' },
  { value: 'dick', reason: 'Profanity' },
  { value: 'dick', reason: 'Profanity' },
  { value: 'whore', reason: 'Profanity' },
  { value: 'prostitute', reason: 'Profanity' },
  { value: 'fuck', reason: 'Profanity' },
  { value: 'fuck', reason: 'Profanity' },
  { value: 'fuck', reason: 'Profanity' },
  { value: 'motherfucker', reason: 'Profanity' },
  { value: 'motherfucker', reason: 'Profanity' },
  { value: 'vcl', reason: 'Profanity' },
  { value: 'clgt', reason: 'Profanity' },
  { value: 'cmm', reason: 'Profanity' },
  { value: 'dmm', reason: 'Profanity' },
  { value: 'fuck', reason: 'Profanity' },
  { value: 'shit', reason: 'Profanity' },
  { value: 'bitch', reason: 'Profanity' },
  { value: 'asshole', reason: 'Profanity' },
  { value: 'pussy', reason: 'Profanity' },
  { value: 'dick', reason: 'Profanity' },
  { value: 'whore', reason: 'Profanity' },
  { value: 'slut', reason: 'Profanity' },
  { value: 'porn', reason: 'Pornographic content' },
  { value: 'xxx', reason: 'Pornographic content' },
  { value: 'sex tape', reason: 'Pornographic content' },
  { value: 'pornography', reason: 'Pornographic content' },
  { value: 'sextoy', reason: 'Pornographic content' },
  { value: 'escort', reason: 'Pornographic content' },
  { value: 'prostitution', reason: 'Pornographic content' },
  { value: 'gambling', reason: 'Gambling / betting' },
  { value: 'betting', reason: 'Gambling / betting' },
  { value: 'gambling', reason: 'Gambling / betting' },
  { value: 'casino', reason: 'Gambling / betting' },
  { value: 'illegal lottery', reason: 'Gambling / betting' },
  { value: 'drugs', reason: 'Banned substances' },
  { value: 'drugs', reason: 'Banned substances' },
  { value: 'heroin', reason: 'Banned substances' },
  { value: 'cocaine', reason: 'Banned substances' },
  { value: 'cannabis', reason: 'Banned substances' },
  { value: 'ecstasy', reason: 'Banned substances' },
  { value: 'guns and ammunition', reason: 'Weapons' },
  { value: 'weapons', reason: 'Weapons' },
  { value: 'multi-level marketing', reason: 'Scam / pyramid scheme' },
  { value: 'ponzi', reason: 'Scam / pyramid scheme' },
  { value: 'scam', reason: 'Scam' },
  { value: 'loan sharking', reason: 'Predatory lending' },
  { value: 'predatory interest', reason: 'Predatory lending' },
  { value: 'money laundering', reason: 'Financial crime' },
];

export async function ensureDefaultBannedWords(addedBy?: string) {
  for (const word of DEFAULT_BANNED_WORDS) {
    const existing = await prisma.blacklist.findFirst({
      where: { type: 'WORD' as any, value: word.value },
      select: { id: true },
    });
    if (!existing) {
      await prisma.blacklist.create({
        data: {
          id: crypto.randomUUID(),
          type: 'WORD' as any,
          value: word.value,
          reason: word.reason,
          addedBy: addedBy || null,
          isActive: true,
          updatedAt: new Date(),
        },
      });
    }
  }
}

export async function findBannedWord(texts: Array<string | null | undefined>) {
  const haystack = normalize(texts.filter(Boolean).join('\n'));
  if (!haystack) return null;

  let words = await prisma.blacklist.findMany({
    where: { type: 'WORD' as any, isActive: true },
    select: { value: true },
  });
  if (words.length === 0) {
    await ensureDefaultBannedWords();
    words = await prisma.blacklist.findMany({
      where: { type: 'WORD' as any, isActive: true },
      select: { value: true },
    });
  }

  return words.find((entry) => {
    const word = normalize(entry.value);
    return word.length > 0 && haystack.includes(word);
  })?.value ?? null;
}

export async function assertCleanContent(texts: Array<string | null | undefined>) {
  const hit = await findBannedWord(texts);
  if (!hit) return;
  const error = new Error(`Content contains a banned word: “${hit}”`);
  (error as Error & { status?: number }).status = 400;
  throw error;
}
