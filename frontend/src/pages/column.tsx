import React, { useState } from "react";
import deleteIcon from "../assets/osama_bin_laden.png";
import editIcon from "../assets/pencil.png";
import { IssueCard } from "./issueCard";

const COLUMN_COLORS = ["#6366f1", "#f5a623", "#22c55e", "#3b82f6", "#ec4899", "#14b8a6", "#f97316", "#a855f7"];

interface ColumnProps {
    column: any;
    index: number;
    dragIndex: number | null;
    dragIssueId: number | null;
    dragColumnId: number | null;
    editColumnNameId: number | null;
    editColumnName: string;
    editWipId: number | null;
    editWip: number;
    delColumnId: number | null;
    addTaskColumnId: number | null;
    taskData: string;
    selectedColumnId: number | null,
    selectedIssueId: number | null,
    userRole: string,
    setUserRole: React.Dispatch<React.SetStateAction<string>>;
    setDragIssueId: React.Dispatch<React.SetStateAction<number | null>>;
    setDragColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditColumnNameId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditColumnName: React.Dispatch<React.SetStateAction<string>>;
    setEditWipId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditWip: React.Dispatch<React.SetStateAction<number>>;
    setDelColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setAddTaskColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setTaskData: React.Dispatch<React.SetStateAction<string>>;
    setSelectedColumnId: React.Dispatch<React.SetStateAction<number | null>>,
    setSelectedIssueId: React.Dispatch<React.SetStateAction<number | null>>,
    handleDragStart: (index: number) => void;
    handleDragEnd: (e: React.DragEvent) => void;
    handleDrop: (targetIndex: number) => void;
    handleMoveIssue: (targetColumnId: number, targetIndex?: number) => void;
    handleEditColumnName: (e: React.FormEvent<HTMLFormElement>) => void;
    handleEditWip: (e: React.FormEvent<HTMLFormElement>) => void;
    handleDeleteColumn: () => void;
    handleAddTask: (e: React.FormEvent<HTMLFormElement>) => void;
}

export const Column: React.FC<ColumnProps> = ({
    column,
    index,
    dragIssueId,
    dragColumnId,
    editColumnNameId,
    editColumnName,
    editWipId,
    editWip,
    delColumnId,
    addTaskColumnId,
    taskData,
    selectedColumnId,
    selectedIssueId,
    userRole,
    setUserRole,
    setDragIssueId,
    setDragColumnId,
    setEditColumnNameId,
    setEditColumnName,
    setEditWipId,
    setEditWip,
    setDelColumnId,
    setAddTaskColumnId,
    setTaskData,
    setSelectedColumnId,
    setSelectedIssueId,
    handleDragStart,
    handleDragEnd,
    handleDrop,
    handleMoveIssue,
    handleEditColumnName,
    handleEditWip,
    handleDeleteColumn,
    handleAddTask,
}) => {
    const [isHeaderHovered, setIsHeaderHovered] = useState(false);

    const color = COLUMN_COLORS[index % COLUMN_COLORS.length];
    const issueCount = column.issues?.length ?? 0;
    const wipLimit = column.wipLimit ? Number(column.wipLimit) : null;

    // WIP bar calculations
    const wipFillPercent = wipLimit ? Math.min((issueCount / wipLimit) * 100, 100) : 0;
    const wipBarColor =
        wipLimit === null
            ? "#555"
            : wipFillPercent >= 100
                ? "#e24b4a"
                : wipFillPercent >= 80
                    ? "#f5a623"
                    : color;
    const wipCountColor =
        wipLimit === null
            ? "#777"
            : wipFillPercent >= 100
                ? "#e57373"
                : wipFillPercent >= 80
                    ? "#f5a623"
                    : "rgba(255,255,255,0.45)";

    return (
        <div
            onDragStart={(e) => {
                e.dataTransfer.setData("text/plain", "column-drag");
                handleDragStart(index);
            }}
            onDragEnter={(e) => e.preventDefault()} // 1. Force enter to be valid
            onDragOver={(e) => e.preventDefault()}  // 2. Force hover to be valid
            onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();

                // 3. If we aren't dragging a task, we must be dropping a column!
                if (dragIssueId === null) {
                    handleDrop(index);
                }
            }}
            draggable={(userRole !== "VIEWER" && userRole!="MEMBER")}
            style={{
                backgroundColor: "#1a1c22",
                minWidth: "300px",
                maxWidth: "300px",
                borderRadius: "10px",
                border: "0.5px solid rgba(255,255,255,0.07)",
                borderTop: `2.5px solid ${color}`,
                display: "flex",
                flexDirection: "column",
                gap: "0",
                flexShrink: 0,
                overflow: "hidden",
            }}
        >
            <div
                style={{ padding: "12px 14px 10px", borderBottom: "0.5px solid rgba(255,255,255,0.06)" }}
                onDragOver={(e) => e.preventDefault()}
                onMouseEnter={() => setIsHeaderHovered(true)}   // ← hover tracking
                onMouseLeave={() => setIsHeaderHovered(false)}

                onDrop={(e) => {
                    e.preventDefault();
                    if (dragIssueId !== null && dragColumnId !== null) {
                        e.stopPropagation(); // <-- Moved inside!
                        handleMoveIssue(column.id, 0);
                    }
                }}
            >
                {editColumnNameId === column.id ? (
                    <form onSubmit={handleEditColumnName}>
                        <input
                            type="text"
                            placeholder="Column name"
                            required
                            value={editColumnName}
                            onChange={(e) => setEditColumnName(e.target.value)}
                            autoFocus
                            style={inputStyle}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={smallBtnStyle("#6366f1")}>Save</button>
                            <button type="button" onClick={() => setEditColumnNameId(null)} style={smallBtnStyle("#333")}>Cancel</button>
                        </div>
                    </form>
                ) : editWipId === column.id ? (
                    <form onSubmit={handleEditWip}>
                        <label style={{ fontSize: "0.75rem", color: "#888", display: "block", marginBottom: "4px" }}>
                            WIP limit
                        </label>
                        <input
                            type="number"
                            required
                            value={editWip}
                            onChange={(e) => setEditWip(Number(e.target.value))}
                            autoFocus
                            style={inputStyle}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={smallBtnStyle("#6366f1")}>Save</button>
                            <button type="button" onClick={() => setEditWipId(null)} style={smallBtnStyle("#333")}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                                <div style={{
                                    width: "8px",
                                    height: "8px",
                                    borderRadius: "50%",
                                    backgroundColor: color,
                                    flexShrink: 0,
                                }} />
                                <h3 style={{ margin: 0, fontSize: "0.88rem", fontWeight: 600, color: "rgba(255,255,255,0.9)", wordBreak: "break-word" }}>
                                    {column.name}
                                </h3>
                            </div>
                            {(userRole!=="VIEWER" && userRole!=="MEMBER") && (
                            <div style={{ display: "flex", gap: "8px", marginTop: "2px" }}>
                                <button
                                    onClick={() => {
                                        setEditColumnNameId(column.id);
                                        setEditColumnName(column.name);
                                    }}
                                    title="Edit Name"
                                    style={{ backgroundColor: "transparent", border: "none", cursor: "pointer", padding: "0" }}
                                >
                                    <img src={editIcon} alt="Edit" style={{ width: "16px", height: "16px", objectFit: "contain" }} />
                                </button>
                                <button
                                    onClick={() => setDelColumnId(column.id)}
                                    title="Delete Column"
                                    style={{ backgroundColor: "transparent", border: "none", cursor: "pointer", padding: "0" }}
                                >
                                    <img src={deleteIcon} alt="Delete" style={{ width: "16px", height: "16px", objectFit: "contain" }} />
                                </button>
                            </div>)}
                        </div>

                        <div>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
                                <span style={{ fontSize: "0.7rem", color: "rgba(255,255,255,0.3)" }}>WIP limit</span>
                                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                                    <span style={{ fontSize: "0.7rem", fontWeight: 500, color: wipCountColor }}>
                                        {issueCount} / {wipLimit ?? "∞"}
                                        {wipFillPercent >= 80 && wipLimit !== null && " ⚠"}
                                    </span>
                                    {(userRole!=="VIEWER" && userRole!="MEMBER") &&(
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setEditWipId(column.id);
                                            setEditWip(wipLimit ?? 0);
                                        }}
                                        title="Edit WIP Limit"
                                        style={{
                                            backgroundColor: "transparent",
                                            border: "none",
                                            cursor: "pointer",
                                            padding: "0",
                                            display: "flex",
                                            alignItems: "center",
                                            opacity: 0.4
                                        }}
                                        onMouseOver={(e) => e.currentTarget.style.opacity = "1"}
                                        onMouseOut={(e) => e.currentTarget.style.opacity = "0.4"}
                                    >
                                        <img
                                            src={editIcon}
                                            alt="Edit WIP"
                                            style={{ width: "11px", height: "11px", objectFit: "contain" }}
                                        />
                                    </button>)}
                                </div>
                            </div>
                            {wipLimit !== null && (
                                <div style={{ height: "3px", backgroundColor: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden" }}>
                                    <div style={{
                                        height: "100%",
                                        width: `${wipFillPercent}%`,
                                        backgroundColor: wipBarColor,
                                        borderRadius: "2px",
                                        transition: "width 0.3s, background-color 0.3s",
                                    }} />
                                </div>
                            )}
                        </div>

                        {delColumnId === column.id && (
                            <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "#2a1414", borderRadius: "6px", border: "1px solid #5a2020" }}>
                                <p style={{ margin: "0 0 8px 0", fontSize: "0.8rem", color: "#ff8888", textAlign: "center" }}>
                                    Delete this column?
                                </p>
                                <div style={{ display: "flex", gap: "5px" }}>
                                    <button onClick={handleDeleteColumn} style={smallBtnStyle("#cc0000")}>Yes, delete</button>
                                    <button onClick={() => setDelColumnId(null)} style={smallBtnStyle("#444")}>Cancel</button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>
            <div style={{ padding: "8px 10px", display: "flex", flexDirection: "column", gap: "6px" }}>
                {column.issues?.map((issue: any, i: number) => (
                    <IssueCard
                        key={issue.id}
                        issue={issue}
                        index={i}
                        columnId={column.id}
                        dragIssueId={dragIssueId}
                        dragColumnId={dragColumnId}
                        selectedIssueId={selectedIssueId}
                        selectedColumnId={selectedColumnId}
                        setDragIssueId={setDragIssueId}
                        setDragColumnId={setDragColumnId}
                        setSelectedIssueId={setSelectedIssueId}
                        setSelectedColumnId={setSelectedColumnId}
                        handleMoveIssue={handleMoveIssue}
                    />
                ))}
            </div>

            <div
                style={{ flexGrow: 1, minHeight: "50px" }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    if (dragIssueId !== null && dragColumnId !== null) {
                        e.stopPropagation();
                        handleMoveIssue(column.id);
                    }
                }}
            />

            <div style={{ padding: "4px 10px 10px" }}>
                {addTaskColumnId === column.id ? (
                    <form onSubmit={handleAddTask}>
                        <input
                            type="text"
                            placeholder="What needs to be done?"
                            required
                            value={taskData}
                            onChange={(e) => setTaskData(e.target.value)}
                            style={inputStyle}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={smallBtnStyle("#6366f1")}>Save task</button>
                            <button
                                type="button"
                                onClick={() => { setAddTaskColumnId(null); setTaskData(""); }}
                                style={smallBtnStyle("#333")}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    userRole!=="VIEWER" && (
                    <button
                        onClick={() => setAddTaskColumnId(column.id)}
                        style={{
                            width: "100%",
                            padding: "7px",
                            backgroundColor: "transparent",
                            border: "none",
                            color: "rgba(255,255,255,0.25)",
                            borderRadius: "6px",
                            cursor: "pointer",
                            textAlign: "left",
                            fontSize: "0.82rem",
                            transition: "color 0.15s, background-color 0.15s",
                        }}
                        onMouseOver={(e) => {
                            e.currentTarget.style.backgroundColor = "#22242c";
                            e.currentTarget.style.color = "rgba(255,255,255,0.6)";
                        }}
                        onMouseOut={(e) => {
                            e.currentTarget.style.backgroundColor = "transparent";
                            e.currentTarget.style.color = "rgba(255,255,255,0.25)";
                        }}
                    >
                        + Add a task
                    </button>
                    )
                )}
            </div>
        </div>
    );
};

const inputStyle: React.CSSProperties = {
    width: "100%",
    marginBottom: "6px",
    padding: "5px 8px",
    boxSizing: "border-box",
    backgroundColor: "#111216",
    border: "1px solid rgba(255,255,255,0.2)",
    borderRadius: "5px",
    color: "#fff",
    fontSize: "0.85rem",
    outline: "none",
};

const smallBtnStyle = (bg: string): React.CSSProperties => ({
    flex: 1,
    padding: "5px 8px",
    backgroundColor: bg,
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "0.8rem",
    fontWeight: 500,
});