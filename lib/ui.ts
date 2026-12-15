/**
 * Classes Tailwind partagées par plusieurs composants.
 * Garder ici uniquement ce qui est réellement réutilisé ; le reste s'écrit
 * directement dans le JSX.
 */

/** Concatène des classes en ignorant les valeurs vides (false, null, undefined, ''). */
export function cn(...classes: Array<string | false | null | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

const btnBase =
  'shine inline-block cursor-pointer rounded-[5px] border-none px-[25px] py-2.5 font-semibold ' +
  'transition-all duration-400 ease-[cubic-bezier(0.25,0.8,0.25,1)] ' +
  'hover:-translate-y-0.5 hover:shadow-[0_8px_20px_rgba(106,27,154,0.3)] ' +
  'disabled:cursor-not-allowed disabled:opacity-70 disabled:hover:translate-y-0';

/** Bouton plein violet. */
export const btnPrimary = `${btnBase} bg-brand bg-linear-90 from-brand to-brand-light text-snow hover:brightness-95`;

/** Bouton contour violet. */
export const btnSecondary = `${btnBase} border-2 border-solid border-brand bg-transparent text-brand hover:bg-brand hover:text-snow`;

/** Variante grande taille, à combiner avec btnPrimary ou btnSecondary. */
export const btnLarge = 'px-[35px]! py-[15px]! text-[1.1em] max-[480px]:px-[25px]! max-[480px]:py-3! max-[480px]:text-base';

/** Champ de formulaire des pages d'authentification. */
export const authInput =
  'w-full rounded-[5px] border border-solid border-[#ddd] p-3 text-base transition-all duration-300 ' +
  'focus:border-brand focus:shadow-[0_0_0_2px_rgba(106,27,154,0.1)] focus:outline-none';

/** Libellé de champ des pages d'authentification. */
export const authLabel = 'mb-2 block font-bold';

/** Fond plein écran des pages d'authentification (connexion, inscription...). */
export const authPage =
  'flex min-h-screen items-center justify-center bg-cloud bg-linear-135 from-[#f5f7fa] to-[#c3cfe2] p-5 text-[#1f1b2e] ' +
  'max-[600px]:items-start max-[600px]:p-[15px] max-[600px]:pt-10';

/** Carte blanche centrée des pages d'authentification. */
export const authCard =
  'relative mx-auto flex w-full max-w-[480px] animate-card-entrance flex-col gap-3.5 rounded-[20px] border border-solid border-[rgba(74,0,183,0.06)] ' +
  'bg-white/95 p-10 shadow-[0_14px_40px_rgba(74,0,183,0.08)] backdrop-blur-[10px] ' +
  'max-[600px]:max-w-full max-[600px]:border-[#eee] max-[600px]:px-5 max-[600px]:py-[25px] max-[600px]:shadow-none';

/** Bouton violet pleine largeur des formulaires d'authentification. */
export const authSubmit =
  'relative w-full cursor-pointer overflow-hidden rounded-[10px] border-none bg-brand bg-linear-90 from-brand to-brand-light p-3.5 text-base font-bold text-white ' +
  'transition-all duration-300 hover:brightness-95 disabled:cursor-not-allowed';
