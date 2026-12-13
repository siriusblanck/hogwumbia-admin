import type { AdminProfile, Media, Snapshot, Vote } from "./data";

export type ProfileActivity = { profile: AdminProfile; posts: Media[]; votes: (Vote & { post: Media | null })[] };

/** A member's posts and votes, newest first; null when the profile doesn't exist. */
export function profileActivity(data: Snapshot, id: string): ProfileActivity | null {
  const profile = data.profiles.find((p) => p.id === id);
  if (!profile) return null;
  const media = new Map(data.media.map((m) => [m.id, m]));
  const newest = (a: { created_at: string }, b: { created_at: string }) => b.created_at.localeCompare(a.created_at);
  return {
    profile,
    posts: data.media.filter((m) => m.author_id === id).sort(newest),
    votes: data.votes.filter((v) => v.voter_id === id).sort(newest).map((v) => ({ ...v, post: media.get(v.generation_id) ?? null })),
  };
}
