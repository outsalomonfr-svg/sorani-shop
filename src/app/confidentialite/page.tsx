import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = {
  title: 'Politique de confidentialité | SORANI',
  description: 'Informations sur l’usage des données transmises avec un avis client.',
};

export default function PrivacyPolicyPage() {
  return (
    <article className="mx-auto max-w-3xl px-4 py-12 sm:px-6 md:py-20">
      <p className="mb-3 text-[11px] uppercase tracking-[0.32em] opacity-60">SORANI</p>
      <h1 className="mb-8 text-3xl sm:text-4xl" style={{ color: 'var(--brand-blue)' }}>
        Politique de confidentialité
      </h1>
      <div className="space-y-6 text-sm leading-relaxed opacity-80">
        <section>
          <h2 className="mb-2 text-lg font-medium">Avis déposés en boutique</h2>
          <p>
            Lorsque vous déposez un avis sur la page /avis, nous recueillons votre prénom, votre note et votre commentaire.
            Vous pouvez également indiquer le bijou acheté. Aucune adresse e-mail, aucun compte ni numéro de commande ne
            sont demandés pour ce formulaire.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-medium">Utilisation de vos informations</h2>
          <p>
            Ces informations sont utilisées pour examiner votre avis et, après modération, l’afficher sur le site.
            Le prénom et le contenu de l’avis peuvent donc être visibles publiquement une fois l’avis approuvé.
          </p>
        </section>
        <section>
          <h2 className="mb-2 text-lg font-medium">Questions ou demande concernant vos données</h2>
          <p>
            Pour toute question ou demande relative à votre avis ou à vos données, contactez-nous via la{' '}
            <Link href="/contact" className="underline underline-offset-2">page contact</Link>.
          </p>
        </section>
      </div>
    </article>
  );
}
