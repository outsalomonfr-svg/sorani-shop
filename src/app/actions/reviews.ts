'use server';

import { createHash } from 'node:crypto';
import { headers } from 'next/headers';
import { createAdminClient, serviceRoleKeyStatus } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { notifyAdminNewReview, sendReviewInvite } from '@/lib/email';

const storeReviewSubmissions = new Map<string, number>();
const STORE_REVIEW_COOLDOWN_MS = 30_000;

function isRateLimited(ip: string, now: number): boolean {
  const key = createHash('sha256').update(ip).digest('hex');
  for (const [storedKey, submittedAt] of storeReviewSubmissions) {
    if (now - submittedAt >= STORE_REVIEW_COOLDOWN_MS) storeReviewSubmissions.delete(storedKey);
  }
  const lastSubmission = storeReviewSubmissions.get(key);
  if (lastSubmission && now - lastSubmission < STORE_REVIEW_COOLDOWN_MS) return true;
  if (storeReviewSubmissions.size >= 2_000) {
    const oldestKey = storeReviewSubmissions.keys().next().value;
    if (oldestKey) storeReviewSubmissions.delete(oldestKey);
  }
  storeReviewSubmissions.set(key, now);
  return false;
}

export async function submitStoreReview({
  customerName,
  rating,
  comment,
  productId,
  website,
  startedAt,
}: {
  customerName: string;
  rating: number;
  comment: string;
  productId?: string;
  website: string;
  startedAt: number;
}): Promise<{ ok: boolean; error?: string }> {
  const name = typeof customerName === 'string' ? customerName.trim() : '';
  const message = typeof comment === 'string' ? comment.trim() : '';
  const now = Date.now();

  if (
    typeof website !== 'string' ||
    website ||
    !Number.isFinite(startedAt) ||
    now - startedAt < 3_000 ||
    now - startedAt > 2 * 60 * 60 * 1_000
  ) {
    return { ok: false, error: 'Impossible d’envoyer cet avis. Réessaie.' };
  }
  if (productId && (typeof productId !== 'string' || !/^[0-9a-f-]{36}$/i.test(productId))) {
    return { ok: false, error: 'Bijou invalide.' };
  }
  if (!name || name.length > 80) return { ok: false, error: 'Indique un prénom de 80 caractères maximum.' };
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return { ok: false, error: 'Choisis une note de 1 à 5 étoiles.' };
  if (!message || message.length > 2_000) return { ok: false, error: 'Écris un commentaire de 2 000 caractères maximum.' };

  const requestHeaders = await headers();
  const clientIp =
    requestHeaders.get('x-real-ip')?.trim() ||
    requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (clientIp && isRateLimited(clientIp, now)) {
    return { ok: false, error: 'Un avis vient déjà d’être envoyé. Réessaie dans quelques instants.' };
  }

  if (serviceRoleKeyStatus() !== 'ok') {
    console.error('Store review submission failed: service role key is missing or invalid.');
    return { ok: false, error: 'L’envoi est momentanément indisponible. Réessaie plus tard.' };
  }

  const supabase = createAdminClient();
  if (productId) {
    const { data: product } = await supabase
      .from('products')
      .select('id')
      .eq('id', productId)
      .eq('is_active', true)
      .single();
    if (!product) return { ok: false, error: 'Bijou introuvable.' };
  }

  const { error } = await supabase.from('product_reviews').insert({
    product_id: productId || null,
    customer_email: null,
    customer_name: name,
    rating,
    title: 'Avis boutique',
    comment: message,
    source: 'store',
    status: 'pending',
  });

  if (error) {
    console.error('Store review submission failed:', error);
    return { ok: false, error: 'L’envoi a échoué. Réessaie dans un instant.' };
  }
  return { ok: true };
}

export async function submitReview({
  productId,
  customerEmail,
  customerName,
  rating,
  title,
  comment,
}: {
  productId: string;
  customerEmail: string;
  customerName?: string;
  rating: number;
  title?: string;
  comment?: string;
}): Promise<{ ok: boolean; error?: string }> {
  const cleanEmail = customerEmail.trim().toLowerCase();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    return { ok: false, error: 'Email invalide' };
  }
  if (rating < 1 || rating > 5) return { ok: false, error: 'Note invalide' };

  const supabase = await createClient();

  // Vérifie que le produit existe
  const { data: product } = await supabase
    .from('products')
    .select('id, name, slug')
    .eq('id', productId)
    .single();

  if (!product) return { ok: false, error: 'Produit introuvable' };

  // Insert l'avis (status pending par défaut, trigger vérifie l'achat)
  const { error: insertErr } = await supabase.from('product_reviews').insert({
    product_id: productId,
    customer_email: cleanEmail,
    customer_name: customerName?.trim() || null,
    rating,
    title: title?.trim() || null,
    comment: comment?.trim() || null,
    status: 'pending',
  });

  if (insertErr) return { ok: false, error: insertErr.message };

  // Notifie l'admin (best-effort, ne bloque pas si email échoue)
  notifyAdminNewReview({
    productName: product.name,
    productSlug: product.slug,
    rating,
    title,
    comment,
    customerName,
    customerEmail: cleanEmail,
  }).catch((e) => console.error('Notify admin failed:', e));

  return { ok: true };
}

/* Invite tous les clients d'une commande livrée à laisser un avis */
export async function inviteReviewsForOrder(orderId: string): Promise<{ ok: boolean; sent: number; error?: string }> {
  const supabase = await createClient();

  const { data: order } = await supabase
    .from('orders')
    .select('id, customer_email, customer_name, status')
    .eq('id', orderId)
    .single();

  if (!order) return { ok: false, sent: 0, error: 'Commande introuvable' };
  if (order.status !== 'delivered') {
    return { ok: false, sent: 0, error: 'La commande doit être en statut "livrée"' };
  }

  const { data: items } = await supabase
    .from('order_items')
    .select('product_id, product:products(name, slug)')
    .eq('order_id', orderId);

  if (!items || items.length === 0) return { ok: false, sent: 0, error: 'Aucun produit dans la commande' };

  let sent = 0;
  for (const it of items) {
    const product = it.product as { name?: string; slug?: string } | null;
    if (!product?.name || !product?.slug) continue;
    const res = await sendReviewInvite({
      to: order.customer_email,
      customerName: order.customer_name,
      productName: product.name,
      productSlug: product.slug,
    });
    if (res.ok) sent++;
  }

  return { ok: sent > 0, sent };
}
