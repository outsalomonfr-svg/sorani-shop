import type { Metadata } from 'next';
import { createPublicClient } from '@/lib/supabase/admin';
import StoreReviewForm from './StoreReviewForm';

export const metadata: Metadata = {
  title: 'Laisser un avis | SORANI',
  description: 'Partagez votre expérience après votre visite dans notre boutique.',
};

export default async function StoreReviewPage() {
  const supabase = createPublicClient();
  const { data: products } = await supabase
    .from('products')
    .select('id, name')
    .eq('is_active', true)
    .order('name');

  return (
    <div className="min-h-screen bg-[#FAF8F4] px-4 py-10 sm:px-6 sm:py-16">
      <div className="mx-auto max-w-xl">
        <header className="mb-8 text-center sm:mb-10">
          <p className="mb-3 text-[11px] uppercase tracking-[0.32em] opacity-60">SORANI · Boutique</p>
          <h1
            className="text-3xl leading-tight sm:text-4xl"
            style={{ fontFamily: 'var(--font-heading)', color: 'var(--brand-blue)' }}
          >
            Votre avis compte
          </h1>
          <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed opacity-70">
            Vous avez acheté un bijou dans notre boutique physique&nbsp;? Partagez votre expérience avec nous.
          </p>
        </header>
        <StoreReviewForm products={products ?? []} />
      </div>
    </div>
  );
}
