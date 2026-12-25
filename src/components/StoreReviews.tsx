'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

type StoreReview = {
  id: string;
  rating: number;
  comment: string | null;
  customer_name: string | null;
  created_at: string;
};

export default function StoreReviews() {
  const [reviews, setReviews] = useState<StoreReview[]>([]);

  useEffect(() => {
    const load = async () => {
      const { data, error } = await createClient()
        .from('product_reviews')
        .select('id, rating, comment, customer_name, created_at')
        .is('product_id', null)
        .eq('status', 'approved')
        .order('created_at', { ascending: false });
      if (error) console.error('Chargement des avis boutique :', error);
      setReviews((data as StoreReview[]) || []);
    };
    load();
  }, []);

  if (reviews.length === 0) return null;

  return (
    <section className="max-w-3xl mx-auto px-4 py-16">
      <h2
        className="text-2xl md:text-3xl mb-10 text-center"
        style={{ fontFamily: 'var(--font-heading)', color: 'var(--brand-blue)' }}
      >
        Les avis sur la boutique
      </h2>
      <div className="space-y-8">
        {reviews.map((r) => (
          <article key={r.id} className="pb-8 border-b border-black/10 last:border-b-0">
            <div className="flex items-center justify-between mb-2">
              <span aria-label={`${r.rating} sur 5`} style={{ color: 'var(--brand-blue)' }}>
                {'★'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}
              </span>
              <span className="text-[11px] opacity-50">
                {new Date(r.created_at).toLocaleDateString('fr-FR')}
              </span>
            </div>
            <p className="text-[15px] leading-relaxed opacity-85 whitespace-pre-line">{r.comment}</p>
            {r.customer_name && <p className="text-xs mt-3 opacity-60 italic">— {r.customer_name}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
