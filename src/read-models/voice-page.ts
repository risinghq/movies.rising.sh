import {
  listPosts,
  listPostsByIds,
  listPostTitles,
  listVoiceProgress,
  type Post,
  type Voice,
} from "@/domain/voices/voices";
import { filedStatuses } from "@/domain/tracking/library-entries";
import type { LibraryStatus } from "@/shared/library-status";
import type { PostFilter } from "@/shared/voices";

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

async function withTitles(
  pagePosts: Post[],
  statusesOf: (mediaIds: string[]) => Promise<ReadonlyMap<string, LibraryStatus>>,
) {
  const titles = await listPostTitles(pagePosts.map((post) => post.id));
  const statuses = await statusesOf(titles.map((title) => title.mediaId));
  return pagePosts.map((post) => ({
    ...post,
    titles: titles
      .filter((title) => title.postId === post.id)
      .map((title) => ({ ...title, status: statuses.get(title.mediaId) ?? null })),
  }));
}

const pageCountOf = (postCount: number) => Math.max(1, Math.ceil(postCount / POSTS_PER_PAGE));

/** A guest sees every post and no progress, whatever filter the URL asks for. */
async function loadGuestPage(voice: Voice, offset: number) {
  const pagePosts = await listPosts(voice.slug, { limit: POSTS_PER_PAGE, offset });
  return {
    posts: await withTitles(pagePosts, async () => new Map()),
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

  const statusesOf = async (mediaIds: string[]) => {
    const statuses = await filedStatuses(userId, mediaIds);
    for (const id of mediaIds) if (seenIds.has(id)) statuses.set(id, "completed");
    return statuses;
  };
  return {
    posts: await withTitles(pagePosts, statusesOf),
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
