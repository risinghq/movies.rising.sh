import {
  countQuotedPosts,
  listPosts,
  listPostsByIds,
  listPostTitles,
  listQuotedPosts,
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

function hostsOf(voice: Voice, hostSlugs: readonly string[]) {
  return hostSlugs.flatMap((slug) => speakerOf(voice, slug) ?? []);
}

/** Posts for a list, where a title shows the text of its first quote. */
async function withTitles(voice: Voice, pagePosts: Post[], statusesOf: StatusLookup) {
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
    hosts: hostsOf(voice, post.hostSlugs),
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
    hosts: hostsOf(voice, post.hostSlugs),
    titles: titles.map((title, index) => ({ ...title, talkSeconds: talkSeconds[index] })),
  };
}

const pageCountOf = (postCount: number) => Math.max(1, Math.ceil(postCount / POSTS_PER_PAGE));

type Viewer = { userId: string | null; filter: PostFilter; page: number };

async function loadProgress(voice: Voice, userId: string) {
  const progress = memberProgress(await listVoiceProgress(voice.slug, userId));
  return { ...progress, statusesOf: memberStatuses(userId, progress.seenIds) };
}

/** A guest has no progress, so for them `ready` lists every post. */
export async function loadVoicePage(voice: Voice, viewer: Viewer) {
  const [member, quotedCount] = await Promise.all([
    viewer.userId ? loadProgress(voice, viewer.userId) : null,
    countQuotedPosts(voice.slug),
  ]);
  const readyPostIds = member?.readyPostIds ?? [];
  const filter = viewer.filter === "ready" && !member ? "all" : viewer.filter;

  const offset = (viewer.page - 1) * POSTS_PER_PAGE;
  const slice = { voiceSlug: voice.slug, limit: POSTS_PER_PAGE, offset };
  const lists: Record<PostFilter, { count: number; load: () => Promise<Post[]> }> = {
    all: { count: voice.postCount, load: () => listPosts(voice.slug, slice) },
    quoted: {
      count: quotedCount,
      load: async () => (await listQuotedPosts(slice)).map(({ post }) => post),
    },
    ready: {
      count: readyPostIds.length,
      load: () => listPostsByIds(readyPostIds.slice(offset, offset + POSTS_PER_PAGE)),
    },
  };
  const { count, load } = lists[filter];

  return {
    hosts: hostsOf(
      voice,
      voice.hosts.map((host) => host.slug),
    ),
    posts: await withTitles(voice, await load(), member?.statusesOf ?? guestStatuses),
    pageCount: pageCountOf(count),
    filter,
    quotedCount,
    progress: member && { seenCount: member.seenIds.size, readyCount: readyPostIds.length },
  };
}
