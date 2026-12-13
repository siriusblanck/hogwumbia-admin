import "server-only";
import { requireAdmin } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { readAll } from "./read-all";
import { z } from "zod";
import { memberName } from "./member-name";

export const profileSchema = z.object({ id: z.uuid(), first_name: z.string().nullable(), last_name: z.string().nullable(), house: z.string().nullable(), is_superadmin: z.boolean(), created_at: z.string() });
export const mediaSchema = z.object({ id: z.uuid(), author_id: z.uuid(), author_display: z.string(), house: z.string(), character_id: z.uuid(), owl_post_id: z.uuid(), owl_post_date: z.string(), caption: z.string(), image_path: z.string(), image_alt: z.string().nullable(), user_twist: z.string().nullable(), caption_prompt: z.string(), image_prompt: z.string(), caption_model: z.string(), image_model: z.string(), upvotes: z.number(), downvotes: z.number(), score: z.number(), created_at: z.string() });
export const voteSchema = z.object({ generation_id: z.uuid(), voter_id: z.uuid(), value: z.union([z.literal(1), z.literal(-1)]), created_at: z.string() });
export const writerSchema = z.object({ id: z.uuid(), name: z.string().nullable(), is_active: z.boolean() });
export type AdminProfile = z.infer<typeof profileSchema>;
export type Media = z.infer<typeof mediaSchema>;
export type Vote = z.infer<typeof voteSchema>;
export type Snapshot = { profiles: AdminProfile[]; media: Media[]; votes: Vote[]; writers: z.infer<typeof writerSchema>[] };

// Every privileged read checks authorization BEFORE constructing its client.
const ascending = (columns: string[]) => columns.map((column) => ({ column, ascending: true }));

export async function loadSnapshot(): Promise<Snapshot> {
  await requireAdmin();
  const admin = createAdminClient();
  const [profiles, media, votes, writers] = await Promise.all([
    readAll(admin, "profiles", "id,first_name,last_name,house,is_superadmin,created_at", profileSchema, ascending(["id"])),
    readAll(admin, "generations", "id,author_id,author_display,house,character_id,owl_post_id,owl_post_date,caption,image_path,image_alt,user_twist,caption_prompt,image_prompt,caption_model,image_model,upvotes,downvotes,score,created_at", mediaSchema, ascending(["id"])),
    readAll(admin, "votes", "generation_id,voter_id,value,created_at", voteSchema, ascending(["generation_id", "voter_id"])),
    readAll(admin, "characters", "id,name,is_active", writerSchema, ascending(["id"])),
  ]);
  return { profiles, media, votes, writers };
}

export async function loadMedia(id: string) {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return null;
  const { data, error } = await createAdminClient().from("generations").select("*").eq("id", id).maybeSingle();
  if (error) throw new Error("This post could not be loaded.");
  return data ? mediaSchema.parse(data) : null;
}
const voterSchema = z.object({ id: z.uuid(), first_name: z.string().nullable(), last_name: z.string().nullable(), house: z.string().nullable() });
export type MediaVoter = { voterId: string; name: string; house: string | null; value: 1 | -1; createdAt: string; removed: boolean };

/** One post's votes, newest first, with each voter's name and house; only the voters' profiles are read. */
export async function loadMediaVotes(id: string): Promise<MediaVoter[]> {
  await requireAdmin();
  if (!z.uuid().safeParse(id).success) return [];
  const admin = createAdminClient();
  const votes = (await readAll(admin, "votes", "generation_id,voter_id,value,created_at", voteSchema, [{ column: "created_at", ascending: false }], { column: "generation_id", value: id }))
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (!votes.length) return [];
  const { data, error } = await admin.from("profiles").select("id,first_name,last_name,house").in("id", votes.map((v) => v.voter_id));
  if (error) {
    console.error("Admin voter read failed", { table: "profiles", code: error.code });
    throw new Error("The votes could not be loaded.");
  }
  const people = new Map(z.array(voterSchema).parse(data).map((p) => [p.id, p]));
  return votes.map((v) => {
    const person = people.get(v.voter_id);
    return { voterId: v.voter_id, name: person ? memberName(person) : "Removed member", house: person?.house ?? null, value: v.value, createdAt: v.created_at, removed: !person };
  });
}
export function mediaUrl(path: string) {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/generations/${path.split("/").map(encodeURIComponent).join("/")}`;
}
