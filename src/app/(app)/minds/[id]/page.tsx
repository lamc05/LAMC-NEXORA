import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { z } from 'zod';
import { BadgeCheck, CheckCircle2, Clock, MessagesSquare } from 'lucide-react';
import { requireProfile } from '@/lib/auth';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { canManageContent } from '@/lib/permissions';
import { DISCUSSION_CATEGORY_TONES } from '@/lib/labels';
import { formatDate, formatRelative } from '@/lib/utils';
import {
  AcceptButton,
  DeleteDiscussionButton,
  DeleteReplyButton,
  ReplyForm,
  VoteButton,
} from '@/components/minds/discussion-parts';
import type { DiscussionWithRelations } from '@/types';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'MINDS · Discussion' };

export default async function DiscussionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.string().uuid().safeParse(id).success) notFound();

  const { supabase, user, profile } = await requireProfile();
  const { data } = await supabase
    .from('discussions')
    .select(
      'id, author_id, title, body, category, tags, accepted_reply_id, created_at, updated_at, author:profiles!discussions_author_id_fkey(id, username, display_name, avatar_url, role), discussion_replies(id, discussion_id, author_id, body, created_at, author:profiles!discussion_replies_author_id_fkey(id, username, display_name, avatar_url, role)), discussion_votes(user_id)',
    )
    .eq('id', id)
    .maybeSingle();
  if (!data) notFound();

  const discussion = data as unknown as DiscussionWithRelations;
  const actor = { id: user.id, role: profile.role };
  const canManage = canManageContent(actor, discussion.author_id);
  const voted = discussion.discussion_votes.some((vote) => vote.user_id === user.id);
  const replies = [...(discussion.discussion_replies ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at));
  const acceptedFirst = [...replies].sort((a, b) => {
    const aAccepted = a.id === discussion.accepted_reply_id ? 0 : 1;
    const bAccepted = b.id === discussion.accepted_reply_id ? 0 : 1;
    return aAccepted - bAccepted;
  });

  return (
    <div className="animate-fade-up">
      <div className="mb-4">
        <Link href="/minds" className="text-sm text-slate-400 transition hover:text-white">
          ← Back to MINDS
        </Link>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="min-w-0 space-y-5">
          <article className="surface p-5 sm:p-6">
            <div className="flex gap-4">
              <div className="hidden sm:block">
                <VoteButton
                  discussionId={discussion.id}
                  initialVoted={voted}
                  initialCount={discussion.discussion_votes.length}
                />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={DISCUSSION_CATEGORY_TONES[discussion.category] ?? 'neutral'}>
                    {discussion.category}
                  </Badge>
                  {discussion.accepted_reply_id ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3 w-3" aria-hidden />
                      Answered
                    </Badge>
                  ) : null}
                </div>

                <h1 className="mt-3 text-xl font-semibold leading-snug tracking-tight text-white sm:text-2xl">
                  {discussion.title}
                </h1>

                <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-slate-500">
                  {discussion.author ? (
                    <Link href={`/u/${discussion.author.username}`} className="inline-flex items-center gap-2 text-slate-300 hover:text-white">
                      <Avatar src={discussion.author.avatar_url} name={discussion.author.display_name} size="xs" />
                      {discussion.author.display_name}
                    </Link>
                  ) : null}
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-3.5 w-3.5" aria-hidden />
                    {formatRelative(discussion.created_at)}
                  </span>
                </div>

                <p className="mt-4 whitespace-pre-line break-words text-sm leading-relaxed text-slate-200 sm:text-[15px]">
                  {discussion.body}
                </p>

                {discussion.tags?.length ? (
                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {discussion.tags.map((tag) => (
                      <span key={tag} className="chip">
                        #{tag}
                      </span>
                    ))}
                  </div>
                ) : null}

                <div className="mt-4 flex items-center gap-4 border-t border-white/[0.06] pt-4 sm:hidden">
                  <VoteButton
                    discussionId={discussion.id}
                    initialVoted={voted}
                    initialCount={discussion.discussion_votes.length}
                  />
                  <p className="text-xs text-slate-500">
                    {(discussion.discussion_votes.length === 1 ? '1 upvote' : `${discussion.discussion_votes.length} upvotes`)}
                  </p>
                </div>
              </div>
            </div>
          </article>

          <section className="surface p-5 sm:p-6" aria-labelledby="replies-heading">
            <div className="mb-4 flex items-center justify-between">
              <h2 id="replies-heading" className="flex items-center gap-2 text-sm font-semibold text-white">
                <MessagesSquare className="h-4 w-4 text-amber-300" aria-hidden />
                {replies.length} repl{replies.length === 1 ? 'y' : 'ies'}
              </h2>
              {canManage ? <DeleteDiscussionButton discussionId={discussion.id} /> : null}
            </div>

            {replies.length === 0 ? (
              <p className="mb-5 text-sm text-slate-500">No replies yet. Share the first helpful answer.</p>
            ) : (
              <ul className="mb-6 space-y-4">
                {acceptedFirst.map((reply) => {
                  const isAccepted = reply.id === discussion.accepted_reply_id;
                  const canDeleteReply =
                    canManageContent(actor, reply.author_id) || discussion.author_id === user.id;
                  const canAccept = canManage;
                  return (
                    <li
                      key={reply.id}
                      id={`reply-${reply.id}`}
                      className={
                        isAccepted
                          ? 'scroll-mt-24 rounded-2xl border border-emerald-400/25 bg-emerald-500/[0.05] p-4'
                          : 'scroll-mt-24 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4'
                      }
                    >
                      <div className="flex items-start gap-3">
                        <Avatar src={reply.author?.avatar_url} name={reply.author?.display_name ?? 'Member'} size="sm" />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <Link
                              href={`/u/${reply.author?.username ?? ''}`}
                              className="text-sm font-medium text-slate-200 hover:underline"
                            >
                              {reply.author?.display_name ?? 'Member'}
                            </Link>
                            {reply.author_id === discussion.author_id ? (
                              <span className="chip border-brand-400/25 bg-brand-500/10 text-brand-200">Author</span>
                            ) : null}
                            <span className="text-xs text-slate-500">{formatRelative(reply.created_at)}</span>
                          </div>
                          <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-slate-200">
                            {reply.body}
                          </p>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <AcceptButton
                              discussionId={discussion.id}
                              replyId={reply.id}
                              accepted={isAccepted}
                              canAccept={canAccept}
                            />
                            {canDeleteReply ? (
                              <span className="ml-auto">
                                <DeleteReplyButton replyId={reply.id} />
                              </span>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="border-t border-white/[0.06] pt-5">
              <h3 className="mb-3 text-sm font-semibold text-white">Your reply</h3>
              <ReplyForm discussionId={discussion.id} />
            </div>
          </section>
        </div>

        <aside className="space-y-4">
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">About this post</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Author</dt>
                <dd className="mt-1">
                  {discussion.author ? (
                    <Link href={`/u/${discussion.author.username}`} className="inline-flex items-center gap-2 text-slate-200 hover:text-white">
                      <Avatar src={discussion.author.avatar_url} name={discussion.author.display_name} size="xs" />
                      {discussion.author.display_name}
                    </Link>
                  ) : (
                    <span className="text-slate-400">Member</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Posted</dt>
                <dd className="mt-0.5 text-slate-200">{formatDate(discussion.created_at)}</dd>
              </div>
              <div>
                <dt className="text-xs uppercase tracking-wider text-slate-500">Status</dt>
                <dd className="mt-1">
                  {discussion.accepted_reply_id ? (
                    <Badge tone="success">
                      <BadgeCheck className="h-3 w-3" aria-hidden />
                      Answered
                    </Badge>
                  ) : (
                    <Badge tone="neutral">Open</Badge>
                  )}
                </dd>
              </div>
            </dl>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-semibold text-white">Share knowledge</h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              Good replies help the whole community. The author can mark one reply as the accepted answer.
            </p>
            <Link href="/minds/new" className="link mt-3 inline-block text-sm">
              Start your own discussion →
            </Link>
          </Card>
        </aside>
      </div>
    </div>
  );
}
