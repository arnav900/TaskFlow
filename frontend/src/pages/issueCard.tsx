import React from "react";

interface IssueCardProps {
    issue: any;
    index: number;
    columnId: number;
    dragIssueId: number | null;
    dragColumnId: number | null;
    selectedIssueId: number | null;
    selectedColumnId: number | null;
    setSelectedIssueId: React.Dispatch<React.SetStateAction<number | null>>;
    setSelectedColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setDragIssueId: React.Dispatch<React.SetStateAction<number | null>>;
    setDragColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    handleMoveIssue: (targetColumnId: number, targetIndex?: number) => void;
}

const PRIORITY_CONFIG: Record<string, { label: string; color: string; bg: string }> = {
  HIGH:   { label: "High",   color: "#e57373", bg: "rgba(226,75,74,0.15)"  },
  MEDIUM: { label: "Med",    color: "#f5a623", bg: "rgba(245,166,35,0.15)" },
  LOW:    { label: "Low",    color: "#81c784", bg: "rgba(76,175,80,0.15)"  },
  CRITICAL: { label: "Critical",    color: "#fc6d6d", bg: "rgba(173, 58, 58, 0.51)"  }
};

function getAssigneeDisplay(assignee: any): { initials: string; color: string } | null {
  if (!assignee) return null;
  const name: string = assignee.name || assignee.username || assignee.email || "";
  if (!name) return null;
  const parts = name.trim().split(/\s+/);
  const initials = parts.length >= 2
    ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
    : name.slice(0, 2).toUpperCase();
  const AVATAR_COLORS = ["#6366f1", "#f5a623", "#22c55e", "#3b82f6", "#ec4899", "#14b8a6"];
  const colorIndex = name.charCodeAt(0) % AVATAR_COLORS.length;
  return { initials, color: AVATAR_COLORS[colorIndex] };
}

export const IssueCard: React.FC<IssueCardProps> = ({
    issue,
    index,
    columnId,
    dragIssueId,
    dragColumnId,
    selectedIssueId,
    selectedColumnId,
    setSelectedIssueId,
    setSelectedColumnId,
    setDragIssueId,
    setDragColumnId,
    handleMoveIssue,
}) => {
      const priority = issue.priority ? String(issue.priority).toUpperCase() : null;
    const priorityCfg = priority ? PRIORITY_CONFIG[priority] : null;
    const assignee = getAssigneeDisplay(issue.assignee);
    return (
        <div 
            onClick={(e) => {
                e.stopPropagation(); 
                console.log("1. Card Clicked! Sending Issue ID:", issue.id, "and Column ID:", columnId);
                
                setSelectedIssueId(issue.id);
                setSelectedColumnId(columnId);
            }}
            draggable={true}
            onDragStart={(e) => {
                e.stopPropagation();
                setDragIssueId(issue.id);
                setDragColumnId(columnId);
            }}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragIssueId !== null && dragColumnId !== null) {
                    e.stopPropagation();
                    handleMoveIssue(columnId, index);
                }
            }}
            style={{
                backgroundColor: "#2b2d31",
                padding: "12px",
                borderRadius: "6px",
                border: "1px solid #383a40",
                textAlign: "left",
                fontSize: "0.9rem",
                color: "#e3e5e8",
                cursor: "grab",
                opacity: dragIssueId === issue.id ? 0.4 : 1,
                boxShadow: dragIssueId === issue.id
                    ? "none"
                    : "0px 2px 4px rgba(0, 0, 0, 0.15)",
            }}
        >
            <p style={{
                margin: "0 0 8px 0",
                fontSize: "0.85rem",
                color: "rgba(255,255,255,0.85)",
                lineHeight: 1.45,
                wordBreak: "break-word",
            }}>
                {issue.title}
            </p>
        {(priorityCfg || assignee) && (
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          {priorityCfg ? (
            <span style={{
              fontSize: "0.68rem",
              fontWeight: 600,
              letterSpacing: "0.3px",
              textTransform: "uppercase",
              padding: "2px 7px",
              borderRadius: "4px",
              color: priorityCfg.color,
              backgroundColor: priorityCfg.bg,
            }}>
              {priorityCfg.label}
            </span>
          ) : <span />}

          {assignee && (
            <div
              title={issue.assignee?.name || issue.assignee?.username || ""}
              style={{
                width: "22px",
                height: "22px",
                borderRadius: "50%",
                backgroundColor: assignee.color,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "0.65rem",
                fontWeight: 600,
                color: "#fff",
                flexShrink: 0,
                cursor: "default",
              }}
            >
              {assignee.initials}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
