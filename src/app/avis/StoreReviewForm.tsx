'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Star, Check } from 'lucide-react';
import { submitStoreReview } from '@/app/actions/reviews';

type ProductOption = { id: string; name: string };

export default function StoreReviewForm({ products }: { products: ProductOption[] }) {
  const [name, setName] = useState('');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [productId, setProductId] = useState('');
  const [startedAt] = useState(() => Date.now());
  const [status, setStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const [error, setError] = useState('');

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setStatus('sending');
    setError('');
    const formData = new FormData(event.currentTarget);
    const result = await submitStoreReview({
      customerName: name,
      rating,
      comment,
      productId: productId || undefined,
      website: String(formData.get('website') || ''),
      startedAt,
    });
    if (!result.ok) {
      setError(result.error || 'Une erreur est survenue.');
      setStatus('error');
      return;
    }
    setStatus('sent');
  };

  const inputClass =
    'w-full rounded-xl border border-black/15 bg-white px-4 py-3.5 text-base outline-none transition focus:border-[var(--brand-blue)] focus:ring-1 focus:ring-[var(--brand-blue)]';
  const labelClass = 'mb-2 block text-xs font-medium';

  if (status === 'sent') {
    return (
      <div className="rounded-2xl border border-black/10 bg-white px-6 py-12 text-center shadow-sm">
        <Check size={30} className="mx-auto mb-4" style={{ color: 'var(--brand-blue)' }} />
        <h2 className="mb-2 text-xl" style={{ fontFamily: 'var(--font-heading)' }}>Merci pour votre avis&nbsp;!</h2>
        <p className="text-sm leading-relaxed opacity-70">
          Il a bien été envoyé et apparaîtra après vérification par notre équipe.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="space-y-6 rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-8">
      <div>
        <label htmlFor="review-name" className={labelClass}>Votre prénom</label>
        <input
          id="review-name"
          name="customerName"
          autoComplete="given-name"
          required
          maxLength={80}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
          placeholder="Camille"
        />
      </div>

      <fieldset>
        <legend className={`${labelClass} mb-1`}>Votre note</legend>
        <p className="mb-2 text-xs opacity-60">Sélectionnez de 1 à 5 étoiles</p>
        <div className="flex gap-1" role="radiogroup" aria-label="Votre note sur 5">
          {[1, 2, 3, 4, 5].map((value) => (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={rating === value}
              aria-label={`${value} étoile${value > 1 ? 's' : ''}`}
              onClick={() => setRating(value)}
              className="flex min-h-11 min-w-11 items-center justify-center rounded-lg transition hover:bg-[#FAF6EF] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              <Star
                size={26}
                strokeWidth={1.7}
                fill={value <= rating ? 'currentColor' : 'none'}
                style={{ color: value <= rating ? 'var(--brand-blue)' : '#9CA3AF' }}
              />
            </button>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="review-comment" className={labelClass}>Votre commentaire</label>
        <textarea
          id="review-comment"
          name="comment"
          required
          maxLength={2_000}
          rows={5}
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          className={`${inputClass} min-h-32 resize-y`}
          placeholder="Racontez-nous ce que vous avez pensé de votre bijou…"
        />
        <p className="mt-1 text-right text-xs opacity-50">{comment.length}/2 000</p>
      </div>

      <div>
        <label htmlFor="review-product" className={labelClass}>Quel bijou avez-vous acheté&nbsp;? <span className="font-normal opacity-60">(facultatif)</span></label>
        <select
          id="review-product"
          name="productId"
          value={productId}
          onChange={(event) => setProductId(event.target.value)}
          className={inputClass}
        >
          <option value="">Je préfère ne pas préciser</option>
          {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
        </select>
      </div>

      <div className="absolute -left-[10000px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="review-website">Site web</label>
        <input id="review-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>

      {status === 'error' && (
        <p role="alert" className="rounded-xl border border-red-100 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={status === 'sending'}
        className="w-full rounded-full py-4 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-50"
        style={{ background: 'var(--brand-blue)' }}
      >
        {status === 'sending' ? 'Envoi en cours…' : 'Envoyer mon avis'}
      </button>

      <p className="text-center text-xs leading-relaxed opacity-60">
        Votre avis sera examiné avant publication. Les informations recueillies servent à gérer et publier votre avis.
        {' '}<Link href="/confidentialite" className="underline underline-offset-2">En savoir plus sur l’usage de vos données</Link>.
      </p>
    </form>
  );
}
