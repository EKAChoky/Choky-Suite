// v4.7: cambios de la EDICIÓN PARA COMPARTIR (npm run share): nombre, @ y enlaces de Choky → ejemplos neutros.
// Los usan build.mjs (el programa) y tools/package-share.mjs (las guías que van en el .zip).
export const SHARE_SUBS = [
  [/linktr\.ee\/ELChoky/g, 'linktr.ee/tucanal'], [/@iChokyTV/g, '@tucanal'], [/iChokyTV/g, 'TuCanal'], [/ichokytv/gi, 'tucanal'],
  [/¡holaaa Choky!/g, '¡holaaa!'], [/¡Vamos Choky!/g, '¡Vamos!'], [/Choky, ¿cuándo/g, '¿Cuándo'], [/— Choky/g, '— TuCanal'],
  [/(['"])Choky\1/g, '$1TuCanal$1'], [/discord\.gg\/(?!tucanal)[A-Za-z0-9]+/g, 'discord.gg/tucanal'],
  [/D:\\\\ChokyStream/g, 'D:\\\\MiStream'], [/D:\\ChokyStream/g, 'D:\\MiStream'], [/D:\/ChokyStream/g, 'D:/MiStream']];
// lo que NUNCA puede quedar en la edición para compartir
export const SHARE_FORBIDDEN = /ichokytv|JMsqCVeQXm|ELChoky|perrita_cuerpo|"body":"data:image|@gmail.com|NO ACCEDAS|EKAChoky|D:[\\/]+ChokyStream|\/home\//gi;
export const shareText = s => SHARE_SUBS.reduce((a, [re, to]) => a.replace(re, to), s);
