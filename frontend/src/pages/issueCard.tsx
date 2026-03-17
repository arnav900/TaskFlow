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
            {issue.title}
        </div>
    );
};