import {
  listPosts,
  listPostsByIds,
  listPostTitles,
  listVoiceProgress,
  type Post,
  type Voice,
} from "@/domain/voices/voices";
import { listPostQuotes, speakerOf } from "@/domain/voices/quotes";
import { filedStatuses } from "@/domain/tracking/library-entries";
import type { LibraryStatus } from "@/shared/library-status";
import { mainText } from "@/shared/spoken-words";
import { secondsOnEach, type PostFilter } from "@/shared/voices";

export const POSTS_PER_PAGE = 12;

type ProgressRow = Awaited<ReturnType<typeof listVoiceProgress>>[number];

/** The titles a member has seen, and the posts whose titles they have all seen. */
function memberProgress(rows: readonly ProgressRow[]) {
  const unready = new Set(rows.filter((row) => !row.seen).map((row) => row.postId));
  return {
    seenIds: new Set(rows.filter((row) => row.seen).map((row) => row.mediaId)),
    readyPostIds: [...new Set(rows.map((row) => row.postId))].filter((id) => !unready.has(id)),
  };
}

type StatusLookup = (mediaIds: string[]) => Promise<ReadonlyMap<string, LibraryStatus>>;

const guestStatuses: StatusLookup = async () => new Map();

/** What a member filed each title as. A title they played counts as completed. */
function memberStatuses(userId: string, seenIds: ReadonlySet<string>): StatusLookup {
  return async (mediaIds) => {
    const statuses = await filedStatuses(userId, mediaIds);
    for (const id of mediaIds) if (seenIds.has(id)) statuses.set(id, "completed");
    return statuses;
  };
}

/** The titles of these posts, each with what the voice says about it there. */
async function quotedTitles(postIds: readonly string[], statusesOf: StatusLookup) {
  const [titles, quotes] = await Promise.all([listPostTitles(postIds), listPostQuotes(postIds)]);
  const statuses = await statusesOf(titles.map((title) => title.mediaId));
  return titles.map((title) => ({
    ...title,
    status: statuses.get(title.mediaId) ?? null,
    quotes: quotes.filter(
      (quote) => quote.postId === title.postId && quote.mediaId === title.mediaId,
    ),
  }));
}

/** Posts for a list, where a title shows the text of its first quote. */
async function withTitles(pagePosts: Post[], statusesOf: StatusLookup) {
  const titles = await quotedTitles(
    pagePosts.map((post) => post.id),
    statusesOf,
  );
  const listed = titles.map(({ quotes, ...title }) => ({
    ...title,
    quote: quotes.length > 0 ? mainText(quotes[0].lines) : null,
  }));
  return pagePosts.map((post) => ({
    ...post,
    titles: listed.filter((title) => title.postId === post.id),
  }));
}

/** One post with its titles, and who was there. */
export async function loadPostPage(voice: Voice, post: Post, userId: string | null) {
  const statusesOf = userId
    ? memberStatuses(userId, memberProgress(await listVoiceProgress(voice.slug, userId)).seenIds)
    : guestStatuses;
  const titles = await quotedTitles([post.id], statusesOf);
  const talkSeconds = secondsOnEach(
    titles.map((title) => title.startsAtSeconds),
    post.durationSeconds,
  );
  return {
    hosts: post.hostSlugs.flatMap((slug) => speakerOf(voice, slug) ?? []),
    titles: titles.map((title, index) => ({ ...title, talkSeconds: talkSeconds[index] })),
  };
}

const pageCountOf = (postCount: number) => Math.max(1, Math.ceil(postCount / POSTS_PER_PAGE));

/** A guest sees every post and no progress, whatever filter the URL asks for. */
async function loadGuestPage(voice: Voice, offset: number) {
  const pagePosts = await listPosts(voice.slug, { limit: POSTS_PER_PAGE, offset });
  return {
    posts: await withTitles(pagePosts, guestStatuses),
    pageCount: pageCountOf(voice.postCount),
    filter: "all" as PostFilter,
    progress: null,
  };
}

async function loadMemberPage(voice: Voice, userId: string, filter: PostFilter, offset: number) {
  const { seenIds, readyPostIds } = memberProgress(await listVoiceProgress(voice.slug, userId));
  const pagePosts =
    filter === "ready"
      ? await listPostsByIds(readyPostIds.slice(offset, offset + POSTS_PER_PAGE))
      : await listPosts(voice.slug, { limit: POSTS_PER_PAGE, offset });

  return {
    posts: await withTitles(pagePosts, memberStatuses(userId, seenIds)),
    pageCount: pageCountOf(filter === "ready" ? readyPostIds.length : voice.postCount),
    filter,
    progress: { seenCount: seenIds.size, readyCount: readyPostIds.length },
  };
}

export async function loadVoicePage(
  voice: Voice,
  viewer: { userId: string | null; filter: PostFilter; page: number },
) {
  const offset = (viewer.page - 1) * POSTS_PER_PAGE;
  return viewer.userId
    ? loadMemberPage(voice, viewer.userId, viewer.filter, offset)
    : loadGuestPage(voice, offset);
}
