import {
  countQuotedPosts,
  findVoiceOfPerson,
  listPosts,
  listPostsByIds,
  listPostTitles,
  listQuotedPosts,
  listVoiceProgress,
  type Post,
  type Voice,
} from "@/domain/voices/voices";
import { guestsOf, hostsOf, listPeople, listPostsWith } from "@/domain/voices/people";
import { listTitles } from "@/domain/catalog/media";
import { listPostQuotes } from "@/domain/voices/quotes";
import { libraryStatuses } from "@/domain/tracking/library-entries";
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

const signedOutStatuses: StatusLookup = async () => new Map();

const statusesFor = (userId: string | null): StatusLookup =>
  userId ? (mediaIds) => libraryStatuses(userId, mediaIds) : signedOutStatuses;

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
async function withTitles(voice: Voice, pagePosts: Post[], statusesOf: StatusLookup) {
  const postIds = pagePosts.map((post) => post.id);
  const [titles, people] = await Promise.all([
    quotedTitles(postIds, statusesOf),
    listPeople(voice, postIds),
  ]);
  const listed = titles.map(({ quotes, ...title }) => ({
    ...title,
    quote: quotes.length > 0 ? mainText(quotes[0].lines) : null,
  }));
  return pagePosts.map((post) => ({
    ...post,
    people: people.get(post.id) ?? [],
    titles: listed.filter((title) => title.postId === post.id),
  }));
}

export type ListedPost = Awaited<ReturnType<typeof withTitles>>[number];

/** One post with its titles, and who was there. */
export async function loadPostPage(voice: Voice, post: Post, userId: string | null) {
  const [titles, people] = await Promise.all([
    quotedTitles([post.id], statusesFor(userId)),
    listPeople(voice, [post.id]),
  ]);
  const talkSeconds = secondsOnEach(
    titles.map((title) => title.startsAtSeconds),
    post.durationSeconds,
  );
  return {
    people: people.get(post.id) ?? [],
    titles: titles.map((title, index) => ({ ...title, talkSeconds: talkSeconds[index] })),
  };
}

/** The films and shows the people of a voice made, in the order of its file. */
async function loadMade(voice: Voice, statusesOf: StatusLookup) {
  const [titles, statuses] = await Promise.all([listTitles(voice.made), statusesOf(voice.made)]);
  const byId = new Map(titles.map((title) => [title.id, title]));
  return voice.made.flatMap((id) => {
    const title = byId.get(id);
    return title ? { ...title, status: statuses.get(id) ?? null } : [];
  });
}

const pageCountOf = (postCount: number) => Math.max(1, Math.ceil(postCount / POSTS_PER_PAGE));

type Viewer = { userId: string | null; filter: PostFilter; page: number };

/** The voice behind a person's page, with the episodes of someone who came as a guest. */
export async function loadPersonVoice(personTmdbId: number, userId: string | null) {
  const found = await findVoiceOfPerson(personTmdbId);
  if (!found) return null;

  const { voice, role } = found;
  const guestPosts = role === "guest" ? await listPostsWith(voice.slug, personTmdbId) : [];
  return {
    slug: voice.slug,
    name: voice.name,
    titleCount: voice.titleCount,
    role,
    episodes: await withTitles(voice, guestPosts, statusesFor(userId)),
  };
}

/** Someone who is not a member has no progress, so for them `ready` lists every post. */
export async function loadVoicePage(voice: Voice, viewer: Viewer) {
  const [member, quotedCount] = await Promise.all([
    viewer.userId ? listVoiceProgress(voice.slug, viewer.userId).then(memberProgress) : null,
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

  const statusesOf = statusesFor(viewer.userId);
  const [pagePosts, made] = await Promise.all([
    load().then((found) => withTitles(voice, found, statusesOf)),
    loadMade(voice, statusesOf),
  ]);

  return {
    hosts: hostsOf(voice),
    guests: guestsOf(voice),
    made,
    posts: pagePosts,
    pageCount: pageCountOf(count),
    filter,
    quotedCount,
    progress: member && { seenCount: member.seenIds.size, readyCount: readyPostIds.length },
  };
}
