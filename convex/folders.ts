import { v } from "convex/values";
import { query, mutation } from "./_generated/server";
import { auth } from "./auth";

export const list = query({
  args: { vaultId: v.id("vaults") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) return [];
    return ctx.db
      .query("folders")
      .withIndex("by_vault", (q) => q.eq("vaultId", args.vaultId))
      .collect();
  },
});

export const create = mutation({
  args: {
    name: v.string(),
    vaultId: v.id("vaults"),
    parentId: v.optional(v.id("folders")),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");

    const siblings = await ctx.db
      .query("folders")
      .withIndex("by_parent", (q) =>
        q.eq("vaultId", args.vaultId).eq("parentId", args.parentId),
      )
      .collect();

    return ctx.db.insert("folders", {
      name: args.name,
      vaultId: args.vaultId,
      parentId: args.parentId,
      order: siblings.length,
    });
  },
});

export const rename = mutation({
  args: { id: v.id("folders"), name: v.string() },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await ctx.db.patch(args.id, { name: args.name });
  },
});

export const move = mutation({
  args: {
    id: v.id("folders"),
    parentId: v.optional(v.id("folders")),
  },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    await ctx.db.patch(args.id, { parentId: args.parentId });
  },
});

export const remove = mutation({
  args: { id: v.id("folders") },
  handler: async (ctx, args) => {
    const userId = await auth.getUserId(ctx);
    if (!userId) throw new Error("Not authenticated");
    const folder = await ctx.db.get(args.id);
    if (!folder) throw new Error("Not found");

    // Move child folders to parent
    const children = await ctx.db
      .query("folders")
      .withIndex("by_parent", (q) =>
        q.eq("vaultId", folder.vaultId).eq("parentId", args.id),
      )
      .collect();
    for (const child of children) {
      await ctx.db.patch(child._id, { parentId: folder.parentId });
    }

    // Move notes to parent folder
    const notes = await ctx.db
      .query("notes")
      .withIndex("by_folder", (q) =>
        q.eq("vaultId", folder.vaultId).eq("folderId", args.id),
      )
      .collect();
    for (const note of notes) {
      await ctx.db.patch(note._id, { folderId: folder.parentId });
    }

    await ctx.db.delete(args.id);
  },
});
