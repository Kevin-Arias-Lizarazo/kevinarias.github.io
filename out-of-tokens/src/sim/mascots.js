/** Rescued AI companions, in boss order: beating boss N frees entry N. Purely cosmetic. */
export const MASCOTS = [
  { id: 'clodito', name: 'CLODITO', wink: 'Claude', trait: 'Educadísimo. Pide perdón por todo.', say: '¡Tenés toda la razón!' },
  { id: 'copilotin', name: 'COPILOTÍN', wink: 'Copilot', trait: 'Te termina las frases, casi siempre mal.', say: '¿Quisiste decir...?', fly: true },
  { id: 'llamita', name: 'LLAMITA', wink: 'Llama', trait: 'De código lanudo. Escupe si la apurás.', say: '¡Corro en local!' },
  { id: 'groki', name: 'GROKI', wink: 'Grok', trait: 'Gremlin rebelde. Todo le parece un meme.', say: 'Jaja, qué nivel.' },
  { id: 'dipsi', name: 'DIPSI', wink: 'DeepSeek', trait: 'Pez abisal. Piensa hondo antes de hablar.', say: 'Mmm... pensando...', fly: true },
  { id: 'mistralito', name: 'MISTRALITO', wink: 'Mistral', trait: 'Vientito francés con boina y bigote.', say: '¡Uh, la la, un bug!', fly: true },
  { id: 'opencodi', name: 'OPEN-CODI', wink: 'OpenCode', trait: 'Va con la tapa abierta: no oculta nada.', say: 'Este es mi motor.' },
  { id: 'cuenco', name: 'CUENCO', wink: 'Qwen', trait: 'Un tazón de fideos que comparte todo.', say: '¿Ya comiste?' },
  { id: 'gemelini', name: 'GEMELINI', wink: 'Gemini', trait: 'Dos hermanos que nunca se ponen de acuerdo.', say: '¡Sí! / ¡No!', fly: true },
  { id: 'codexto', name: 'CÓDEX-TO', wink: 'Codex', trait: 'Un códice vivo que solo habla en código.', say: 'return gracias;' },
];
export const mascot = (id) => MASCOTS.find((m) => m.id === id);
