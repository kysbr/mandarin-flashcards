// Pronunciation through the browser's built-in text-to-speech.

export const canSpeak = typeof window !== "undefined" && "speechSynthesis" in window;

function chineseVoice(): SpeechSynthesisVoice | undefined {
  const voices = speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang === "zh-CN") ??
    voices.find((v) => v.lang.toLowerCase().startsWith("zh")) ??
    undefined
  );
}

export function speak(text: string) {
  if (!canSpeak) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = 0.8;
  const voice = chineseVoice();
  if (voice) u.voice = voice;
  speechSynthesis.speak(u);
}
