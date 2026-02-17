import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { auth } from "./auth";

export const list = query({
  args: { vaultId: v.id("vaults") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return [];
    return ctx.db
      .query("notes")
      .withIndex("by_vault", (q) => q.eq("vaultId", args.vaultId))
      .collect();
  },
});

export const get = query({
  args: { id: v.id("notes") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return null;
    return ctx.db.get(args.id);
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    vaultId: v.id("vaults"),
    folderId: v.optional(v.id("folders")),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const siblings = await ctx.db
      .query("notes")
      .withIndex("by_folder", (q) =>
        q.eq("vaultId", args.vaultId).eq("folderId", args.folderId),
      )
      .collect();

    const now = Date.now();
    return ctx.db.insert("notes", {
      title: args.title,
      content: "",
      vaultId: args.vaultId,
      folderId: args.folderId,
      order: siblings.length,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("notes"),
    content: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await ctx.db.patch(args.id, {
      content: args.content,
      updatedAt: Date.now(),
    });
  },
});

export const rename = mutation({
  args: {
    id: v.id("notes"),
    title: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const note = await ctx.db.get(args.id);
    if (!note) throw new Error("Not found");

    const oldTitle = note.title;
    await ctx.db.patch(args.id, { title: args.title, updatedAt: Date.now() });

    // Update wiki-links in other notes
    const allNotes = await ctx.db
      .query("notes")
      .withIndex("by_vault", (q) => q.eq("vaultId", note.vaultId))
      .collect();

    for (const otherNote of allNotes) {
      if (otherNote._id === args.id) continue;
      if (
        otherNote.content.includes(`[[${oldTitle}]]`) ||
        otherNote.content.includes(`[[${oldTitle}|`) ||
        otherNote.content.includes(`[[${oldTitle}#`)
      ) {
        const updated = otherNote.content
          .replaceAll(`[[${oldTitle}]]`, `[[${args.title}]]`)
          .replaceAll(`[[${oldTitle}|`, `[[${args.title}|`)
          .replaceAll(`[[${oldTitle}#`, `[[${args.title}#`);
        await ctx.db.patch(otherNote._id, {
          content: updated,
          updatedAt: Date.now(),
        });
      }
    }
  },
});

export const move = mutation({
  args: {
    id: v.id("notes"),
    folderId: v.optional(v.id("folders")),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await ctx.db.patch(args.id, {
      folderId: args.folderId,
      updatedAt: Date.now(),
    });
  },
});

export const remove = mutation({
  args: { id: v.id("notes") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await ctx.db.delete(args.id);
  },
});

export const search = query({
  args: {
    vaultId: v.id("vaults"),
    queryStr: v.string(),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return [];
    if (!args.queryStr.trim()) return [];

    const contentResults = await ctx.db
      .query("notes")
      .withSearchIndex("search_content", (q) =>
        q.search("content", args.queryStr).eq("vaultId", args.vaultId),
      )
      .take(20);

    const titleResults = await ctx.db
      .query("notes")
      .withSearchIndex("search_title", (q) =>
        q.search("title", args.queryStr).eq("vaultId", args.vaultId),
      )
      .take(20);

    const seen = new Set<string>();
    const results = [];
    for (const note of [...titleResults, ...contentResults]) {
      if (!seen.has(note._id)) {
        seen.add(note._id);
        results.push(note);
      }
    }
    return results;
  },
});

export const getBacklinks = query({
  args: { noteId: v.id("notes") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return [];

    const note = await ctx.db.get(args.noteId);
    if (!note) return [];

    const allNotes = await ctx.db
      .query("notes")
      .withIndex("by_vault", (q) => q.eq("vaultId", note.vaultId))
      .collect();

    const backlinks = [];
    for (const otherNote of allNotes) {
      if (otherNote._id === args.noteId) continue;

      if (
        otherNote.content.includes(`[[${note.title}]]`) ||
        otherNote.content.includes(`[[${note.title}|`) ||
        otherNote.content.includes(`[[${note.title}#`)
      ) {
        const content = otherNote.content;
        const idx = content.indexOf(`[[${note.title}`);
        const start = content.lastIndexOf("\n", idx - 1) + 1;
        const end = content.indexOf("\n", idx);
        const context = content.slice(start, end === -1 ? undefined : end);

        backlinks.push({
          noteId: otherNote._id,
          noteTitle: otherNote.title,
          context,
        });
      }
    }
    return backlinks;
  },
});

export const getUnlinkedMentions = query({
  args: { noteId: v.id("notes") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return [];

    const note = await ctx.db.get(args.noteId);
    if (!note) return [];

    const allNotes = await ctx.db
      .query("notes")
      .withIndex("by_vault", (q) => q.eq("vaultId", note.vaultId))
      .collect();

    const mentions = [];
    for (const otherNote of allNotes) {
      if (otherNote._id === args.noteId) continue;

      const titleLower = note.title.toLowerCase();
      const contentLower = otherNote.content.toLowerCase();

      if (!contentLower.includes(titleLower)) continue;

      // Check it's not already inside a wiki-link
      let searchFrom = 0;
      let hasUnlinked = false;
      let context = "";

      while (searchFrom < contentLower.length) {
        const idx = contentLower.indexOf(titleLower, searchFrom);
        if (idx === -1) break;

        // Check if inside [[...]]
        const beforeSlice = otherNote.content.slice(
          Math.max(0, idx - 50),
          idx,
        );
        const isInLink =
          beforeSlice.includes("[[") &&
          !beforeSlice.slice(beforeSlice.lastIndexOf("[[")).includes("]]");

        if (!isInLink) {
          hasUnlinked = true;
          const start = otherNote.content.lastIndexOf("\n", idx - 1) + 1;
          const end = otherNote.content.indexOf("\n", idx);
          context = otherNote.content.slice(
            start,
            end === -1 ? undefined : end,
          );
          break;
        }

        searchFrom = idx + 1;
      }

      if (hasUnlinked) {
        mentions.push({
          noteId: otherNote._id,
          noteTitle: otherNote.title,
          context,
        });
      }
    }
    return mentions;
  },
});
