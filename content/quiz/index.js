import { QuestionBank } from '../../gameplay/quiz/QuestionBank.js';
import { QUESTIONS_FR } from './bank-fr.js';
import { QUESTIONS_FRANCAIS_PROGRAMME } from './francais-programme.js';
import { QUESTIONS_HISTOIRE_PROGRAMME } from './histoire-programme.js';
import { QUESTIONS_MONDE_PROGRAMME } from './monde-programme.js';
import { QUESTIONS_EN } from './bank-en.js';
import { QUESTIONS_DICTEE } from './dictee.js';
import { MATHS_GENERATOR } from './maths.js';
import { QUESTIONS_QUOTIDIEN, QUOTIDIEN_GENERATOR } from './quotidien.js';
import { QUESTIONS_PLUS } from './bank-plus.js';
import { QUESTIONS_LIEUX } from './lieux.js';
import { QUESTIONS_IMAGES, IMAGES_GENERATOR } from './images.js';
import { QUESTIONS_CLASSES } from './classes.js';
import { QUESTIONS_PROGRAMMES } from './programmes.js';
import { withExplanations } from './explications.js';

/** Banque de questions prête à l'emploi (programme français + anglais, 6 à 10 ans). */
export function frenchSchoolBank() {
  return new QuestionBank({ questions: withExplanations([...QUESTIONS_FR, ...QUESTIONS_FRANCAIS_PROGRAMME, ...QUESTIONS_HISTOIRE_PROGRAMME, ...QUESTIONS_MONDE_PROGRAMME, ...QUESTIONS_EN, ...QUESTIONS_DICTEE, ...QUESTIONS_QUOTIDIEN, ...QUESTIONS_PLUS, ...QUESTIONS_LIEUX, ...QUESTIONS_IMAGES, ...QUESTIONS_CLASSES, ...QUESTIONS_PROGRAMMES]), generators: [MATHS_GENERATOR, QUOTIDIEN_GENERATOR, IMAGES_GENERATOR] });
}
export { QUESTIONS_PROGRAMMES, QUESTIONS_CLASSES, QUESTIONS_IMAGES, IMAGES_GENERATOR, QUESTIONS_LIEUX, QUESTIONS_PLUS, QUESTIONS_FR, QUESTIONS_FRANCAIS_PROGRAMME, QUESTIONS_HISTOIRE_PROGRAMME, QUESTIONS_MONDE_PROGRAMME, QUESTIONS_EN, QUESTIONS_DICTEE, QUESTIONS_QUOTIDIEN, MATHS_GENERATOR, QUOTIDIEN_GENERATOR };
