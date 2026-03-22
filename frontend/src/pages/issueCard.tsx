import React from "react";
import styles from "../styles/issueCard.module.css";

interface IssueUserRef {
    name?: string;
    username?: string;
    email?: string;
}

interface IssueCardEntity {
  id: number;
  title: string;
  type?: string;      
  priority?: string;
    isResolved?: boolean;
    isClosed?: boolean;
  assignee?: IssueUserRef | string | null;
  reporter?: { username?: string } | null;
  [key: string]: unknown;
}

interface IssueCardProps {
    issue: IssueCardEntity;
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

const PRIORITY_CONFIG: Record<
    string,
    { label: string; color: string; bg: string }
> = {
    HIGH: { label: "High", color: "#e57373", bg: "rgba(226,75,74,0.15)" },
    MEDIUM: { label: "Med", color: "#f5a623", bg: "rgba(245,166,35,0.15)" },
    LOW: { label: "Low", color: "#81c784", bg: "rgba(76,175,80,0.15)" },
    CRITICAL: {
        label: "Critical",
        color: "#fc6d6d",
        bg: "rgba(173, 58, 58, 0.51)",
    },
};

function getAssigneeDisplay(
    assignee: IssueUserRef | string | null | undefined,
): { initials: string; color: string } | null {
    if (!assignee) return null;
    const name: string =
        typeof assignee === "string"
            ? assignee
            : assignee.name || assignee.username || assignee.email || "";

    if (!name) return null;

    const parts = name.trim().split(/\s+/);
    const initials =
        parts.length >= 2
            ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
            : name.slice(0, 2).toUpperCase();

    const AVATAR_COLORS = [
        "#6366f1",
        "#f5a623",
        "#22c55e",
        "#3b82f6",
        "#ec4899",
        "#14b8a6",
    ];
    const colorIndex = name.charCodeAt(0) % AVATAR_COLORS.length;

    return { initials, color: AVATAR_COLORS[colorIndex] };
}

export const IssueCard: React.FC<IssueCardProps> = ({
    issue,
    index,
    columnId,
    dragIssueId,
    dragColumnId,
    setSelectedIssueId,
    setSelectedColumnId,
    setDragIssueId,
    setDragColumnId,
    handleMoveIssue,
}) => {
    const priority = issue.priority ? String(issue.priority).toUpperCase() : null;
    const priorityCfg = priority ? PRIORITY_CONFIG[priority] : null;
    const assignee = getAssigneeDisplay(issue.assignee);
    const showResolved = Boolean(issue.isResolved);
    const showClosed = Boolean(issue.isClosed);
    const assigneeTitle =
        typeof issue.assignee === "string"
            ? issue.assignee
            : issue.assignee?.name || issue.assignee?.username || "";
    const isDragging = dragIssueId === issue.id;
    console.log(`Task: ${issue.title} | Full Issue Object:`, issue);
    return (
        <div
            className={styles.card}
            style={{ opacity: isDragging ? 0.4 : 1 }}
            onClick={(e) => {
                e.stopPropagation();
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
                if (dragIssueId !== null && dragColumnId !== null)
                    handleMoveIssue(columnId, index);
            }}
        >
            <p className={styles.title}>{issue.title}</p>

            {issue.reporter?.username && (
                <p className={styles.reporter}>by {issue.reporter.username}</p>
            )}

            {(priorityCfg || assignee || showResolved || showClosed) && (
                <div className={styles.meta}>
                    <div style={{ display: "flex", gap: "6px", alignItems: "center" }}>
                        {issue.type && issue.type !== "STORY" && (
                            <span className={styles.badge} style={{
                                color: issue.type === "BUG" ? "#ec4899" : "#3b82f6",
                                backgroundColor: issue.type === "BUG" ? "rgba(236,72,153,0.15)" : "rgba(59,130,246,0.15)"
                            }}>
                                {issue.type}
                            </span>
                        )}
                        {priorityCfg && (
                            <span className={styles.badge} style={{ color: priorityCfg.color, backgroundColor: priorityCfg.bg }}>
                                {priorityCfg.label}
                            </span>
                        )}
                        {(showResolved || showClosed) && (
                            <div className={styles.statusBadges}>
                                {showResolved && (
                                    <span
                                        className={`${styles.statusMark} ${styles.resolvedMark}`}
                                        title="Resolved"
                                    >
                                        R
                                    </span>
                                )}
                                {showClosed && (
                                    <span
                                        className={`${styles.statusMark} ${styles.closedMark}`}
                                        title="Closed"
                                    >
                                        C
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {assignee && (
                        <div className={styles.avatar} style={{ backgroundColor: assignee.color }} title={assigneeTitle}>
                            {assignee.initials}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
