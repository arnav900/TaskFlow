import React from "react";
import deleteIcon from "../assets/osama_bin_laden.png";
import editIcon from "../assets/pencil.png";
import { IssueCard } from "./issueCard";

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
    setDragIssueId: React.Dispatch<React.SetStateAction<number | null>>;
    setDragColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditColumnNameId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditColumnName: React.Dispatch<React.SetStateAction<string>>;
    setEditWipId: React.Dispatch<React.SetStateAction<number | null>>;
    setEditWip: React.Dispatch<React.SetStateAction<number>>;
    setDelColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setAddTaskColumnId: React.Dispatch<React.SetStateAction<number | null>>;
    setTaskData: React.Dispatch<React.SetStateAction<string>>;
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
    setDragIssueId,
    setDragColumnId,
    setEditColumnNameId,
    setEditColumnName,
    setEditWipId,
    setEditWip,
    setDelColumnId,
    setAddTaskColumnId,
    setTaskData,
    handleDragStart,
    handleDragEnd,
    handleDrop,
    handleMoveIssue,
    handleEditColumnName,
    handleEditWip,
    handleDeleteColumn,
    handleAddTask,
}) => {
    return (
        <div
            draggable={true}
            style={{
                backgroundColor: "#1e1f22", // A very dark, subtle grey "tray"
                minWidth: "300px",
                maxWidth: "300px",
                padding: "12px",
                borderRadius: "8px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
                flexShrink: 0,
            }}
        >
            <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    if (dragIssueId !== null && dragColumnId !== null) {
                        handleMoveIssue(column.id, 0); 
                    }
                }}
            >
                {editColumnNameId === column.id ? (
                    <form onSubmit={handleEditColumnName}>
                        <input
                            type="text"
                            placeholder="Column Name"
                            required
                            value={editColumnName}
                            onChange={(e) => setEditColumnName(e.target.value)}
                            style={{ width: "100%", marginBottom: "5px", padding: "4px", boxSizing: "border-box" }}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={{ flex: 1 }}>Save</button>
                            <button type="button" onClick={() => setEditColumnNameId(null)} style={{ flex: 1 }}>Cancel</button>
                        </div>
                    </form>
                ) : editWipId === column.id ? (
                    <form onSubmit={handleEditWip}>
                        <input
                            type="number"
                            placeholder="WIP limit"
                            required
                            value={editWip}
                            onChange={(e) => setEditWip(Number(e.target.value))}
                            style={{ width: "100%", marginBottom: "5px", padding: "4px", boxSizing: "border-box" }}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={{ flex: 1 }}>Save</button>
                            <button type="button" onClick={() => setEditWipId(null)} style={{ flex: 1 }}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                            <h3 style={{ margin: "0", paddingRight: "10px", wordBreak: "break-word" }}>
                                {column.name}
                            </h3>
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
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: "5px" }}>
                            <p style={{ margin: "0", fontSize: "0.8rem", color: "#aaa" }}>
                                WIP: {column.wipLimit || "∞"}
                            </p>
                            <button
                                onClick={() => {
                                    setEditWipId(column.id);
                                    setEditWip(column.wipLimit || 10);
                                }}
                                style={{ fontSize: "0.7rem", cursor: "pointer", padding: "2px 6px" }}
                            >
                                Edit WIP
                            </button>
                        </div>

                        {delColumnId === column.id && (
                            <div style={{ marginTop: "10px", padding: "10px", backgroundColor: "#3a1c1c", borderRadius: "4px" }}>
                                <p style={{ margin: "0 0 8px 0", fontSize: "0.8rem", color: "#ff8888", textAlign: "center" }}>
                                    Are you sure?
                                </p>
                                <div style={{ display: "flex", gap: "5px" }}>
                                    <button onClick={handleDeleteColumn} style={{ flex: 1, backgroundColor: "#cc0000", color: "white", border: "none", padding: "5px", cursor: "pointer", borderRadius: "4px" }}>
                                        Yes
                                    </button>
                                    <button onClick={() => setDelColumnId(null)} style={{ flex: 1, backgroundColor: "#555", color: "white", border: "none", padding: "5px", cursor: "pointer", borderRadius: "4px" }}>
                                        No
                                    </button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {column.issues?.map((issue: any, i: number) => (
                <IssueCard
                    key={issue.id}
                    issue={issue}
                    index={i}
                    columnId={column.id}
                    dragIssueId={dragIssueId}
                    dragColumnId={dragColumnId}
                    setDragIssueId={setDragIssueId}
                    setDragColumnId={setDragColumnId}
                    handleMoveIssue={handleMoveIssue}
                />
            ))}

            <div
                style={{ flexGrow: 1, minHeight: "50px" }}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dragIssueId !== null && dragColumnId !== null) {
                    handleMoveIssue(column.id); 
                }
                }}
            />

            <div style={{ marginTop: "15px" }}>
                {addTaskColumnId === column.id ? (
                    <form onSubmit={handleAddTask}>
                        <input
                            type="text"
                            placeholder="What needs to be done?"
                            required
                            value={taskData}
                            onChange={(e) => setTaskData(e.target.value)}
                            style={{ width: "100%", padding: "6px", marginBottom: "5px", boxSizing: "border-box" }}
                        />
                        <div style={{ display: "flex", gap: "5px" }}>
                            <button type="submit" style={{ flex: 1, cursor: "pointer" }}>Save Task</button>
                            <button
                                type="button"
                                onClick={() => { setAddTaskColumnId(null); setTaskData(""); }}
                                style={{ flex: 1, cursor: "pointer" }}
                            >
                                Cancel
                            </button>
                        </div>
                    </form>
                ) : (
                    <button
                        onClick={() => setAddTaskColumnId(column.id)}
                        style={{
                            width: "100%",
                            padding: "8px",
                            backgroundColor: "transparent",
                            border: "none",
                            color: "#a3a6aa",
                            borderRadius: "6px",
                            cursor: "pointer",
                            textAlign: "left",
                            fontWeight: "500",
                            transition: "background-color 0.2s",
                        }}
                        onMouseOver={(e) => (e.currentTarget.style.backgroundColor = "#2b2d31")}
                        onMouseOut={(e) => (e.currentTarget.style.backgroundColor = "transparent")}
                    >
                        + Add a task
                    </button>
                )}
            </div>
        </div>
    );
};