const IMPLEMENTATION_ACTION =
  /\b(?:verbesser\w*|ander\w*|reparier\w*|implementier\w*|erstell\w*|bau\w*|schreib\w*|erganz\w*|aktualisier\w*|entfern\w*|losch\w*|fug\w*|setz\w*|mach\w*|programmier\w*|fix(?:es|ed|ing)?|improv(?:e|es|ed|ing)|chang(?:e|es|ed|ing)|updat(?:e|es|ed|ing)|implement(?:s|ed|ing)?|creat(?:e|es|ed|ing)|build(?:s|ing)?|writ(?:e|es|ing)|add(?:s|ed|ing)?|remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|refactor(?:s|ed|ing)?|rewrit(?:e|es|ing)|modif(?:y|ies|ied|ying)|generat(?:e|es|ed|ing)|mejor\w*|cambi\w*|arregl\w*|crea\w*|constru\w*|escrib\w*|anad\w*|actualiz\w*|elimin\w*|popraw\w*|zmien\w*|napraw\w*|zaimplement\w*|utworz\w*|stworz\w*|zbuduj|napisz|dodaj|usun\w*|zmodyfikuj|przerob\w*)\b/i;

const INFORMATIONAL_QUESTION =
  /^(?:was|wie|warum|wieso|wer|wann|wo|welche|welcher|welches|hast du|habt ihr|ist das|sind das|alles gemacht|was wurde|was hast|wie wurdest|wie kann ich|wie lasst sich|kannst du mir erklaren|erklar mir|what|how|why|who|when|where|which|did you|have you|is it|are they|what changed|how would|how can i|can you explain|could you explain|could you tell me|que|como|por que|quien|cuando|donde|cual|co|jak|dlaczego|kto|kiedy|gdzie|czy)\b/i;

const SHORT_APPROVAL =
  /^(?:ja|ja bitte|bitte|okay|ok|mach das|mach es|setz das um|setz es um|weiter|fang an|leg los|go ahead|do it|yes|please|sure|proceed|si|de acuerdo|adelante|hazlo|tak|prosze|zrob to|kontynuuj)[.! ]*$/i;
const IMPLEMENTATION_COMMAND =
  /^(?:(?:please|bitte)\s+)?(?:verbesser\w*|ander\w*|reparier\w*|implementier\w*|erstell\w*|bau\w*|schreib\w*|erganz\w*|aktualisier\w*|entfern\w*|losch\w*|fug\w*|setz\w*|mach\w*|programmier\w*|fix(?:es|ed|ing)?|improv(?:e|es|ed|ing)|chang(?:e|s|ed|ing)|updat(?:e|es|ed|ing)|implement(?:s|ed|ing)?|creat(?:e|s|ed|ing)|build(?:s|ing)?|writ(?:e|es|ing)|add(?:s|ed|ing)?|remov(?:e|es|ed|ing)|delet(?:e|es|ed|ing)|refactor(?:s|ed|ing)?|rewrit(?:e|es|ing)|modif(?:y|ies|ied|ying)|generat(?:e|es|ed|ing)|mejor\w*|cambi\w*|arregl\w*|crea\w*|constru\w*|escrib\w*|anad\w*|actualiz\w*|elimin\w*|popraw\w*|zmien\w*|napraw\w*|zaimplement\w*|utworz\w*|stworz\w*|zbuduj|napisz|dodaj|usun\w*|zmodyfikuj|przerob\w*)\b/i;
const ADVICE_QUESTION =
  /^(?:should|would you recommend|would you suggest|what do you think|soll ich|sollten wir|sollte ich|empfiehlst du|recomiendas|deberia|czy powinien|czy powinnam)\b/i;
const DIRECT_REQUEST =
  /^(?:kannst du|konntest du|konnten sie|bitte kannst du|can you|could you|would you|please can you|please could you|i need you to|i want you to|podrias|puedes|proszę|prosze|mozesz|czy mozesz)\b/i;

const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/**
 * Distinguishes explicit implementation requests from questions and conversation.
 * Short confirmations only count as implementation requests when they answer an
 * assistant message that explicitly offered or proposed implementation.
 */
export function isImplementationRequest(text, history = []) {
  const clean = typeof text === 'string'
    ? normalize(text.trim()).replace(/[.,!?]/g, ' ').replace(/\s+/g, ' ').trim()
    : '';
  if (!clean) return false;

  if (SHORT_APPROVAL.test(clean)) {
    const previousAssistant = [...history]
      .reverse()
      .find(message => message?.role === 'assistant' && typeof message.content === 'string')
      ?.content || '';

    return /\b(?:implement|umsetz|programmier|code schreiben|datei(?:en)? andern|datei(?:en)? erstellen|beginnen|starten|wdroz|realizac|implementac|zacznij|zaczac)\b/i.test(normalize(previousAssistant));
  }

  if (INFORMATIONAL_QUESTION.test(clean) || ADVICE_QUESTION.test(clean)) return false;
  return IMPLEMENTATION_COMMAND.test(clean) ||
    (DIRECT_REQUEST.test(clean) && IMPLEMENTATION_ACTION.test(clean));
}
