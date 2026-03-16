import React from "react";

interface IssueCardProps {
  issue: any;
  index: number;
  columnId: number;
  dragIssueId: number | null;
  dragColumnId: number | null;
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
  setDragIssueId,
  setDragColumnId,
  handleMoveIssue,
}) => {
  return (
    <div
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
          handleMoveIssue(columnId, index);
        }
      }}
      style={{
        backgroundColor: "#333",
        padding: "10px",
        borderRadius: "6px",
        border: "1px solid #555",
        textAlign: "left",
        fontSize: "0.9rem",
        cursor: "grab",
        opacity: dragIssueId === issue.id ? 0.5 : 1,
      }}
    >
      {issue.title}
    </div>
  );
};