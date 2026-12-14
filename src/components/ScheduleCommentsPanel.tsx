import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  Play,
  Send,
  Share2,
  Trash2,
} from 'lucide-react';
import { api } from '../lib/api';
import type { PostItem, PostStatus, UserWorkspace } from '../types';

interface ScheduleCommentsPanelProps {
  posts: PostItem[];
  onRefresh: () => Promise<void>;
  onPostUpdated: (updated: PostItem) => void;
  onPostDeleted: (id: string) => void;
  onUserUpdated: (user: UserWorkspace) => void;
  onOpenBilling: () => void;
  onGoToStudio: () => void;
}

export const ScheduleCommentsPanel: React.FC<ScheduleCommentsPanelProps> = ({
  posts,
  onRefresh,
  onPostUpdated,
  onPostDeleted,
  onUserUpdated,
  onOpenBilling,
  onGoToStudio,
}) => {
  const [filter, setFilter] = useState<'all' | PostStatus>('all');
  const [expandedCommentsId, setExpandedCommentsId] = useState<string | null>(
    posts[0]?.id ?? null
  );
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [runningCron, setRunningCron] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    if (filter === 'all') return posts;
    return posts.filter((p) => p.status === filter);
  }, [posts, filter]);

  const handleRunScheduler = async () => {
    setRunningCron(true);
    setFeedback(null);
    try {
      const res = await api.runSchedulerNow();
      if (res.user) onUserUpdated(res.user);
      await onRefresh();
      setFeedback(
        `Scheduler checked due tasks: ${res.publishedCount} published, ${res.dailyGeneratedCount} daily auto-posts created.`
      );
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Scheduler check failed.');
    } finally {
      setRunningCron(false);
    }
  };

  const handlePublishNow = async (id: string) => {
    setBusyId(id);
    setFeedback(null);
    try {
      const res = await api.publishPostNow(id);
      onPostUpdated(res.post);
      onUserUpdated(res.user);
    } catch (err) {
      const typed = err as Error & { upgradeRequired?: boolean };
      if (typed.upgradeRequired) onOpenBilling();
      setFeedback(typed.message || 'Publish failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      await api.deletePost(id);
      onPostDeleted(id);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Delete failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAddComment = async (postId: string) => {
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    setBusyId(postId);
    try {
      const res = await api.addComment(postId, text);
      onPostUpdated(res.post);
      setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'Failed to post comment.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyForProfile = async (post: PostItem) => {
    const fullText = `${post.caption}${post.ctaValue ? `\n\n${post.ctaLabel}: ${post.ctaValue}` : ''}${post.hashtags.length ? `\n\n${post.hashtags.join(' ')}` : ''}`;
    try {
      await navigator.clipboard.writeText(fullText);
      setCopiedId(post.id);
      setTimeout(() => setCopiedId(null), 2500);
    } catch {
      setFeedback('Could not copy to clipboard.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900">
            Schedule Queue &amp; Facebook Comments
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Manage scheduled daily posts, publish to Facebook Pages or Profiles, and reply to
            comments.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            disabled={runningCron}
            onClick={() => void handleRunScheduler()}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5 text-[#1877F2]" />
            <span>{runningCron ? 'Checking...' : 'Run Due Tasks Now'}</span>
          </button>

          <button
            type="button"
            onClick={onGoToStudio}
            className="min-h-[40px] px-4 py-2 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap"
          >
            New Post
          </button>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg overflow-x-auto max-w-full">
        {(
          [
            { id: 'all', label: 'All Posts' },
            { id: 'scheduled', label: 'Scheduled' },
            { id: 'published', label: 'Published' },
            { id: 'draft', label: 'Drafts' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
              filter === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-sm text-blue-900">
          {feedback}
        </div>
      )}

      {filteredPosts.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
          <p className="text-base font-semibold text-slate-900">No posts in this view yet</p>
          <p className="mt-1 text-sm text-slate-500">
            Create an AI-generated post with a promotional graphic and WhatsApp button in the Post
            Studio.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-5 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
          >
            Create First Post
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredPosts.map((post) => {
            const commentsOpen = expandedCommentsId === post.id;
            const timeText = post.publishedAt
              ? `Published ${new Date(post.publishedAt).toLocaleString()}`
              : post.scheduledAt
                ? `Scheduled ${new Date(post.scheduledAt).toLocaleString()}`
                : `Created ${new Date(post.createdAt).toLocaleDateString()}`;

            return (
              <article
                key={post.id}
                className="bg-white border border-slate-200 rounded-xl overflow-hidden"
              >
                <div className="p-5 flex flex-col md:flex-row gap-5">
                  {post.imageDataUrl && (
                    <img
                      src={post.imageDataUrl}
                      alt={post.headline}
                      className="w-full md:w-36 h-44 md:h-36 rounded-lg object-cover border border-slate-200 shrink-0"
                    />
                  )}

                  <div className="flex-1 min-w-0 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span
                          className={`font-semibold ${
                            post.status === 'published'
                              ? 'text-emerald-700'
                              : post.status === 'scheduled'
                                ? 'text-blue-700'
                                : post.status === 'failed'
                                  ? 'text-red-700'
                                  : 'text-slate-600'
                          }`}
                        >
                          {post.status.charAt(0).toUpperCase() + post.status.slice(1)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.pageName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{timeText}</span>
                        {post.isDailyAuto && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Daily Auto</span>
                          </>
                        )}
                      </div>

                      <h3 className="mt-1.5 text-base font-semibold text-slate-900">
                        {post.headline || 'Facebook Post'}
                      </h3>
                      <p className="mt-1 text-sm text-slate-700 leading-relaxed line-clamp-3">
                        {post.caption}
                      </p>

                      {post.errorMessage && (
                        <p className="mt-2 text-xs text-red-700 font-medium">{post.errorMessage}</p>
                      )}

                      {post.ctaType !== 'none' && post.ctaValue && (
                        <div className="mt-2.5 flex items-center gap-2 text-xs text-slate-600">
                          <MessageCircle className="w-3.5 h-3.5 text-[#16A34A] shrink-0" />
                          <span className="font-semibold text-slate-800">{post.ctaLabel}:</span>
                          <a
                            href={post.ctaValue}
                            target="_blank"
                            rel="noreferrer"
                            className="text-blue-700 hover:underline truncate"
                          >
                            {post.ctaValue}
                          </a>
                        </div>
                      )}
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                      {post.status !== 'published' && (
                        <button
                          type="button"
                          disabled={busyId === post.id}
                          onClick={() => void handlePublishNow(post.id)}
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#1877F2] text-white text-xs font-semibold hover:bg-blue-700 transition-colors disabled:opacity-60 whitespace-nowrap"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Publish Now</span>
                        </button>
                      )}

                      {post.targetType === 'profile' && (
                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(post.ctaValue || window.location.origin)}&quote=${encodeURIComponent(post.caption)}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share to Profile</span>
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() => void handleCopyForProfile(post)}
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
                      >
                        {copiedId === post.id ? (
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        <span>{copiedId === post.id ? 'Copied' : 'Copy Text'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setExpandedCommentsId(commentsOpen ? null : post.id)
                        }
                        className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span className="font-mono tabular-nums">
                          Comments ({post.comments.length})
                        </span>
                      </button>

                      {post.permalinkUrl && (
                        <a
                          href={post.permalinkUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 text-xs font-semibold text-blue-700 hover:underline whitespace-nowrap"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                          <span>Facebook</span>
                        </a>
                      )}

                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => void handleDelete(post.id)}
                        className="ml-auto inline-flex items-center justify-center min-h-[38px] min-w-[38px] rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                        aria-label="Delete post"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Expandable Facebook Comments Section */}
                {commentsOpen && (
                  <div className="bg-slate-50 border-t border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-semibold text-slate-700">
                        Facebook Post Comments
                      </h4>
                      <span className="text-xs text-slate-500">
                        Posting as {post.pageName}
                      </span>
                    </div>

                    {post.comments.length === 0 ? (
                      <p className="text-xs text-slate-500">
                        No comments yet. Write a pinned welcome comment or WhatsApp link reply below.
                      </p>
                    ) : (
                      <div className="space-y-2.5">
                        {post.comments.map((cmt) => (
                          <div
                            key={cmt.id}
                            className="p-3 rounded-lg bg-white border border-slate-200 text-sm"
                          >
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="font-semibold text-slate-900">
                                {cmt.authorName}
                                {cmt.isPageReply ? ' · Page Reply' : ''}
                              </span>
                              <span className="font-mono tabular-nums">
                                {new Date(cmt.createdAt).toLocaleString()}
                              </span>
                            </div>
                            <p className="mt-1 text-slate-700">{cmt.message}</p>
                          </div>
                        ))}
                      </div>
                    )}

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={commentInputs[post.id] || ''}
                        onChange={(e) =>
                          setCommentInputs((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            void handleAddComment(post.id);
                          }
                        }}
                        placeholder="Write a comment or customer reply..."
                        className="flex-1 min-h-[44px] px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                      <button
                        type="button"
                        disabled={busyId === post.id}
                        onClick={() => void handleAddComment(post.id)}
                        className="min-h-[44px] px-4 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
                      >
                        Post Comment
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
