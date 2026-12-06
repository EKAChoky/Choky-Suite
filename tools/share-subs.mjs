// v4.7: cambios de la EDICIÓN PARA COMPARTIR (npm run share): nombre, @ y enlaces de Choky → ejemplos neutros.
// Los usan build.mjs (el programa) y tools/package-share.mjs (las guías que van en el .zip).
export const SHARE_FORBIDDEN_BINARY = /iChokyTV|ELChoky|EKAChoky|\b(?:ChokyPlay|ChokyVlogs|CosasdeOtrosGames)(?=\b|_)/i;
const streamPath = /\bD:([\\/]+)ChokyStream(?![\w.-])/gi;
export const SHARE_SUBS = [
  [/@iChokyTV\b/g, '@tucanal'], [/\biChokyTV\b/g, 'TuCanal'], [/\bichokytv_clips\b/gi, 'tucanal_clips'], [new RegExp(SHARE_FORBIDDEN_BINARY, 'gi'), 'tucanal'],
  [/¡holaaa Choky!/g, '¡holaaa!'], [/¡Vamos Choky!/g, '¡Vamos!'], [/Choky, ¿cuándo/g, '¿Cuándo'], [/— Choky/g, '— TuCanal'],
  [/(['"])Choky\1/g, '$1TuCanal$1'], [/discord\.gg\/(?!tucanal)[A-Za-z0-9]+/g, 'discord.gg/tucanal'],
  [streamPath, 'D:$1MiStream']];
// lo que NUNCA puede quedar en la edición para compartir
export const SHARE_FORBIDDEN = new RegExp([
  SHARE_FORBIDDEN_BINARY.source,
  streamPath.source,
  /\b[A-Z]:[\\/]+Users(?![\w.-])/.source,
  /(?<![\w./:%-])(?:file:\/\/)?\/home\//.source,
  /JMsqCVeQXm|perrita_cuerpo|"body":"data:image|@gmail\.com|NO ACCEDAS/.source,
].join('|'), 'i');
export const shareText = s => SHARE_SUBS.reduce((a, [re, to]) => a.replace(re, to), s);
