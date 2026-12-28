// *Stage directions* sit between single asterisks, but the AI sometimes also uses *one word* for emphasis
// mid-sentence ("sit down and actually *do* any work", Raad's test 28 Dec). A single word straight after
// a word or comma (not after a full stop or at the start) is emphasis: keep it as a plain spoken word.
export const unemphasise = (text) => String(text).replace(/([\p{L}\p{N},'’]) \*([\p{L}\p{N}'’-]+)\*(?=[\s.,!?;:…'"’”)]|$)/gu, '$1 $2')

// Spoken text: no markdown, no *stage directions*, no bullet dashes.
export function speakable(text) {
  return unemphasise(text)
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/\*[^*]+\*/g, ' ')
    .replace(/^\s*[-•]\s+/gm, '')
    .replace(/\s+/g, ' ')
    .trim()
}
