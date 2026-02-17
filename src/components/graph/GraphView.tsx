import { useEffect, useRef, useMemo } from "react";
import { useQuery } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { useWorkspace } from "@/store/workspace";
import * as d3 from "d3";
import type { Id } from "../../../convex/_generated/dataModel";

interface GraphNode extends d3.SimulationNodeDatum {
  id: string;
  title: string;
  linkCount: number;
}

interface GraphLink extends d3.SimulationLinkDatum<GraphNode> {
  source: string | GraphNode;
  target: string | GraphNode;
}

const wikiLinkRegex = /\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/g;

export function GraphView() {
  const { state, dispatch } = useWorkspace();
  const vaultId = state.vaultId!;
  const notes = useQuery(api.notes.list, { vaultId });
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const activePane = state.panes.find((p) => p.id === state.activePaneId);
  const activeTab = activePane?.tabs.find(
    (t) => t.id === activePane.activeTabId,
  );
  const activeNoteId = activeTab?.noteId;

  const graphData = useMemo(() => {
    if (!notes) return { nodes: [], links: [] };

    const titleToId = new Map<string, string>();
    notes.forEach((n) => titleToId.set(n.title.toLowerCase(), n._id));

    const linkCounts = new Map<string, number>();
    const links: GraphLink[] = [];
    const seenLinks = new Set<string>();

    for (const note of notes) {
      wikiLinkRegex.lastIndex = 0;
      let match;
      while ((match = wikiLinkRegex.exec(note.content)) !== null) {
        const targetTitle = match[1].trim().toLowerCase();
        const targetId = titleToId.get(targetTitle);
        if (targetId && targetId !== note._id) {
          const key = [note._id, targetId].sort().join("-");
          if (!seenLinks.has(key)) {
            seenLinks.add(key);
            links.push({ source: note._id, target: targetId });
            linkCounts.set(
              note._id,
              (linkCounts.get(note._id) ?? 0) + 1,
            );
            linkCounts.set(
              targetId,
              (linkCounts.get(targetId) ?? 0) + 1,
            );
          }
        }
      }
    }

    const nodes: GraphNode[] = notes.map((n) => ({
      id: n._id,
      title: n.title,
      linkCount: linkCounts.get(n._id) ?? 0,
    }));

    return { nodes, links };
  }, [notes]);

  useEffect(() => {
    if (!svgRef.current || !containerRef.current) return;
    if (graphData.nodes.length === 0) return;

    const container = containerRef.current;
    const width = container.clientWidth;
    const height = container.clientHeight;

    // Clear previous
    d3.select(svgRef.current).selectAll("*").remove();

    const svg = d3
      .select(svgRef.current)
      .attr("width", width)
      .attr("height", height);

    const g = svg.append("g");

    // Zoom behavior
    const zoom = d3
      .zoom<SVGSVGElement, unknown>()
      .scaleExtent([0.1, 4])
      .on("zoom", (event) => {
        g.attr("transform", event.transform);
      });
    svg.call(zoom);

    const simulation = d3
      .forceSimulation(graphData.nodes)
      .force(
        "link",
        d3
          .forceLink<GraphNode, GraphLink>(graphData.links)
          .id((d) => d.id)
          .distance(80),
      )
      .force("charge", d3.forceManyBody().strength(-200))
      .force("center", d3.forceCenter(width / 2, height / 2))
      .force("collision", d3.forceCollide().radius(20));

    // Links
    const link = g
      .append("g")
      .selectAll("line")
      .data(graphData.links)
      .join("line")
      .attr("stroke", "#3e3e3e")
      .attr("stroke-width", 1);

    // Nodes
    const node = g
      .append("g")
      .selectAll("circle")
      .data(graphData.nodes)
      .join("circle")
      .attr("r", (d) => Math.max(4, Math.min(12, 4 + d.linkCount * 2)))
      .attr("fill", (d) =>
        d.id === activeNoteId ? "#7f6df2" : "#dcddde",
      )
      .attr("stroke", (d) =>
        d.id === activeNoteId ? "#8b7cf3" : "transparent",
      )
      .attr("stroke-width", 2)
      .attr("cursor", "pointer")
      .on("click", (_event, d) => {
        dispatch({ type: "OPEN_NOTE", noteId: d.id as Id<"notes"> });
      })
      .call(
        d3
          .drag<SVGCircleElement, GraphNode>()
          .on("start", (event, d) => {
            if (!event.active)
              simulation.alphaTarget(0.3).restart();
            d.fx = d.x;
            d.fy = d.y;
          })
          .on("drag", (event, d) => {
            d.fx = event.x;
            d.fy = event.y;
          })
          .on("end", (event, d) => {
            if (!event.active)
              simulation.alphaTarget(0);
            d.fx = null;
            d.fy = null;
          }),
      );

    // Labels
    const label = g
      .append("g")
      .selectAll("text")
      .data(graphData.nodes)
      .join("text")
      .text((d) => d.title)
      .attr("font-size", 10)
      .attr("fill", "#999")
      .attr("dx", 12)
      .attr("dy", 4)
      .attr("pointer-events", "none");

    // Node tooltips
    node.append("title").text((d) => d.title);

    simulation.on("tick", () => {
      link
        .attr("x1", (d) => (d.source as GraphNode).x!)
        .attr("y1", (d) => (d.source as GraphNode).y!)
        .attr("x2", (d) => (d.target as GraphNode).x!)
        .attr("y2", (d) => (d.target as GraphNode).y!);

      node.attr("cx", (d) => d.x!).attr("cy", (d) => d.y!);

      label.attr("x", (d) => d.x!).attr("y", (d) => d.y!);
    });

    return () => {
      simulation.stop();
    };
  }, [graphData, activeNoteId, dispatch]);

  return (
    <div ref={containerRef} className="h-full w-full">
      <div className="px-3 py-2 border-b border-obsidian-border">
        <h3 className="text-xs font-semibold uppercase text-obsidian-text-muted">
          Graph View
        </h3>
      </div>
      <svg ref={svgRef} className="w-full h-[calc(100%-33px)]" />
      {graphData.nodes.length === 0 && (
        <div className="absolute inset-0 flex items-center justify-center text-obsidian-text-muted text-sm">
          No notes yet
        </div>
      )}
    </div>
  );
}
