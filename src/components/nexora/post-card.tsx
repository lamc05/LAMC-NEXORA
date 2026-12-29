'use client';

import { useMemo, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Heart, MessageCircle, Send, Trash2 } from 'lucide-react';
import { Avatar } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { apiRequest, errorMessage } from '@/lib/client-api';
import { canManageContent } from '@/lib/permissions';
import { cn, formatRelative } from '@/lib/utils';
import type { PostWithRelations } from '@/types';

interface CommentItem {
  id: string;
  author_id: string;
  body: string;
  created_at: string;
  author: {
    id: string;
    username: string;
    display_name: string;
    avatar_url: string | null;
    role?: string;
  } | null;
}

export function PostCard({
  post,
  currentUser,
}: {
  post: PostWithRelations;
  currentUser: { id: string; role: string };
}) {
  const router = useRouter();
  const initialComments = useMemo(
    () =>
      [...(post.post_comments ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at)) as unknown as CommentItem[],
    [post.post_comments],
  );
  const [liked, setLiked] = useState((post.post_likes ?? []).some((like) => like.user_id === currentUser.id));
  const [likeCount, setLikeCount] = useState((post.post_likes ?? []).length);
  const [comments, setComments] = useState<CommentItem[]>(initialComments);
  const [showComments, setShowComments] = useState(false);
  const [commentBody, setCommentBody] = useState('');
  const [busy, setBusy] = useState<'like' | 'comment' | 'delete' | 'delete-comment' | null>(null);
  const [error, setError] = useState<string | null>(null);

  const actor = { id: currentUser.id, role: currentUser.role };
  const canDeletePost = canManageContent(actor, post.author_id);

  function canDeleteComment(comment: CommentItem): boolean {
    return canManageContent(actor, comment.author_id) || post.author_id === currentUser.id;
  }

  async function toggleLike() {
    if (busy) return;
    setBusy('like');
    setError(null);
    try {
      const result = await apiRequest<{ liked: boolean }>(`/api/posts/${post.id}`, {
        body: { action: 'like' },
      });
      setLiked(result.liked);
      setLikeCount((count) => Math.max(0, count + (result.liked ? 1 : -1)));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function addComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!commentBody.trim() || busy) return;
    setBusy('comment');
    setError(null);
    try {
      const result = await apiRequest<{ comment: CommentItem }>(`/api/posts/${post.id}`, {
        body: { action: 'comment', body: commentBody },
      });
      setComments((prev) => [...prev, result.comment]);
      setCommentBody('');
      setShowComments(true);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function deleteComment(commentId: string) {
    if (busy) return;
    setBusy('delete-comment');
    setError(null);
    try {
      await apiRequest(`/api/comments/${commentId}`, { method: 'DELETE' });
      setComments((prev) => prev.filter((comment) => comment.id !== commentId));
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusy(null);
    }
  }

  async function deletePost() {
    if (busy) return;
    if (!window.confirm('Delete this post? Comments and likes on it will be removed too.')) return;
    setBusy('delete');
    setError(null);
    try {
      await apiRequest(`/api/posts/${post.id}`, { method: 'DELETE' });
      router.refresh();
    } catch (err) {
      setError(errorMessage(err));
      setBusy(null);
    }
  }

  return (
    <article id={`post-${post.id}`} className="surface p-4 transition scroll-mt-24 sm:p-5">
      <header className="flex items-start gap-3">
        <Link href={`/u/${post.author?.username ?? ''}`} aria-label={`View ${post.author?.display_name ?? 'member'} profile`}>
          <Avatar src={post.author?.avatar_url} name={post.author?.display_name ?? 'Member'} size="md" />
        </Link>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <Link
              href={`/u/${post.author?.username ?? ''}`}
              className="text-sm font-medium text-white hover:underline"
            >
              {post.author?.display_name ?? 'Member'}
            </Link>
            <span className="text-xs text-slate-500">
              @{post.author?.username ?? 'member'} · {formatRelative(post.created_at)}
            </span>
          </div>
          {post.community ? (
            <Link
              href={`/nexora/communities/${post.community.slug}`}
              className="chip mt-1.5 transition hover:border-white/25 hover:text-white"
            >
              {post.community.name}
            </Link>
          ) : null}
        </div>
        {canDeletePost ? (
          <button
            type="button"
            onClick={() => void deletePost()}
            disabled={busy === 'delete'}
            className="rounded-lg p-1.5 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
            aria-label="Delete post"
          >
            <Trash2 className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </header>

      <p className="mt-3 whitespace-pre-line break-words text-sm leading-relaxed text-slate-200">{post.body}</p>

      {post.tags && post.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {post.tags.map((tag) => (
            <span key={tag} className="chip">
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      {error ? (
        <p className="mt-2 text-xs text-rose-300" role="alert">
          {error}
        </p>
      ) : null}

      <div className="mt-4 flex items-center gap-1 border-t border-white/[0.06] pt-3">
        <button
          type="button"
          onClick={() => void toggleLike()}
          disabled={busy === 'like'}
          aria-pressed={liked}
          className={cn(
            'inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs transition disabled:opacity-60',
            liked ? 'text-rose-300 hover:bg-rose-500/10' : 'text-slate-400 hover:bg-white/[0.06] hover:text-white',
          )}
        >
          <Heart className={cn('h-4 w-4', liked ? 'fill-rose-400 text-rose-400' : '')} aria-hidden />
          {likeCount}
          <span className="sr-only">likes</span>
        </button>
        <button
          type="button"
          onClick={() => setShowComments((value) => !value)}
          aria-expanded={showComments}
          className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-white/[0.06] hover:text-white"
        >
          <MessageCircle className="h-4 w-4" aria-hidden />
          {comments.length}
          <span className="sr-only">comments</span>
        </button>
      </div>

      {showComments ? (
        <div className="mt-3 space-y-3">
          {comments.length === 0 ? (
            <p className="text-xs text-slate-500">No comments yet. Start the conversation.</p>
          ) : (
            comments.map((comment) => (
              <div key={comment.id} className="flex items-start gap-2.5">
                <Avatar src={comment.author?.avatar_url} name={comment.author?.display_name ?? 'Member'} size="xs" />
                <div className="min-w-0 flex-1 rounded-xl bg-white/[0.04] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/u/${comment.author?.username ?? ''}`}
                      className="text-xs font-medium text-slate-200 hover:underline"
                    >
                      {comment.author?.display_name ?? 'Member'}
                    </Link>
                    <span className="text-[11px] text-slate-500">{formatRelative(comment.created_at)}</span>
                    {canDeleteComment(comment) ? (
                      <button
                        type="button"
                        onClick={() => void deleteComment(comment.id)}
                        disabled={busy === 'delete-comment'}
                        className="ml-auto rounded p-1 text-slate-500 transition hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                        aria-label="Delete comment"
                      >
                        <Trash2 className="h-3 w-3" aria-hidden />
                      </button>
                    ) : null}
                  </div>
                  <p className="mt-0.5 whitespace-pre-line break-words text-sm text-slate-300">{comment.body}</p>
                </div>
              </div>
            ))
          )}

          <form onSubmit={addComment} className="flex items-center gap-2">
            <input
              value={commentBody}
              onChange={(e) => setCommentBody(e.target.value)}
              maxLength={1500}
              placeholder="Write a comment..."
              aria-label="Write a comment"
              className="input-base h-10 flex-1"
            />
            <Button
              type="submit"
              size="sm"
              loading={busy === 'comment'}
              disabled={!commentBody.trim()}
              className="h-10 px-3"
              aria-label="Send comment"
            >
              {busy !== 'comment' ? <Send className="h-4 w-4" aria-hidden /> : null}
            </Button>
          </form>
        </div>
      ) : null}
    </article>
  );
}
