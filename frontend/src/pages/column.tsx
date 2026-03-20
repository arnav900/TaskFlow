import React, { useState } from "react";
import deleteIcon from "../assets/osama_bin_laden.png";
import { IssueCard } from "./issueCard";
import styles from "../styles/column.module.css";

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
    selectedStoryId: number | null;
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
    selectedStoryId,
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

    const color = COLUMN_COLORS[index % COLUMN_COLORS.length];
    const issueCount = column.issues?.length ?? 0;
    const wipLimit = column.wipLimit ? Number(column.wipLimit) : null;

    // WIP bar calculations
    const wipFillPercent = wipLimit ? Math.min((issueCount / wipLimit) * 100, 100) : 0;
    const wipBarColor =
        wipLimit === null ? "#555"
            : wipFillPercent >= 100 ? "#e24b4a"
                : wipFillPercent >= 80 ? "#f5a623"
                    : color;
    const wipCountColor =
        wipLimit === null ? "#777"
            : wipFillPercent >= 100 ? "#e57373"
                : wipFillPercent >= 80 ? "#f5a623"
                    : "rgba(255,255,255,0.45)";

    const isEditor = userRole !== "VIEWER" && userRole !== "MEMBER";

    const getInitials = (name: string) => {
        if (!name) return "?";
        const names = name.trim().split(" ");
        if (names.length >= 2) {
            return (names[0][0] + names[1][0]).toUpperCase();
        }
        return names[0].substring(0, 2).toUpperCase();
    };

    return (
        <div
            draggable={isEditor}
            onDragStart={(e) => { e.dataTransfer.setData("text/plain", "column-drag"); handleDragStart(index); }}
            onDragEnter={(e) => e.preventDefault()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => { e.preventDefault(); e.stopPropagation(); if (dragIssueId === null) handleDrop(index); }}
            style={{ borderTop: `2.5px solid ${color}` }}   /* dynamic — stays inline */
            className={styles.column}
        >
            {/* ── Header ── */}
            <div
                className={styles.header}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    if (dragIssueId !== null && dragColumnId !== null) {
                        e.stopPropagation();
                        handleMoveIssue(column.id, 0);
                    }
                }}
            >
                {/* Edit column name form */}
                {editColumnNameId === column.id ? (
                    <form onSubmit={handleEditColumnName}>
                        <input className={styles.input} type="text" placeholder="Column name" required
                            value={editColumnName} onChange={(e) => setEditColumnName(e.target.value)} autoFocus />
                        <div className={styles.btnRow}>
                            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Save</button>
                            <button type="button" className={`${styles.btn} ${styles.btnNeutral}`} onClick={() => setEditColumnNameId(null)}>Cancel</button>
                        </div>
                    </form>

                    /* Edit WIP form */
                ) : editWipId === column.id ? (
                    <form onSubmit={handleEditWip}>
                        <label className={styles.wipLabel}>WIP limit</label>
                        <input className={styles.input} type="number" required
                            value={editWip} onChange={(e) => setEditWip(Number(e.target.value))} autoFocus />
                        <div className={styles.btnRow}>
                            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Save</button>
                            <button type="button" className={`${styles.btn} ${styles.btnNeutral}`} onClick={() => setEditWipId(null)}>Cancel</button>
                        </div>
                    </form>

                    /* Normal view */
                ) : (
                    <div className={styles.headerInner}>
                        {/* Title row */}
                        <div className={styles.titleRow}>
                            <div className={styles.titleLeft}>
                                {/* color dot — dynamic background stays inline */}
                                <div className={styles.dot} style={{ backgroundColor: color }} />
                                <h3 className={styles.colName}>{column.name}</h3>
                            </div>

                            {isEditor && (
                                <div className={styles.actionBtns}>
                                    <button className={styles.iconBtn} title="Edit name"
                                        onClick={() => { setEditColumnNameId(column.id); setEditColumnName(column.name); }}>
                                        ✎
                                    </button>
                                    <button className={styles.iconBtn} title="Delete column"
                                        onClick={() => setDelColumnId(column.id)}>
                                        <img src={deleteIcon} alt="Delete" className={styles.iconImg} />
                                    </button>
                                </div>
                            )}
                        </div>

                        {/* WIP bar */}
                        <div>
                            <div className={styles.wipRow}>
                                <span className={styles.wipText}>WIP limit</span>
                                <div className={styles.wipRight}>
                                    {/* dynamic color stays inline */}
                                    <span className={styles.wipCount} style={{ color: wipCountColor }}>
                                        {issueCount} / {wipLimit ?? "∞"}
                                        {wipFillPercent >= 80 && wipLimit !== null && " ⚠"}
                                    </span>
                                    {isEditor && (
                                        <button className={styles.wipEditBtn} title="Edit WIP limit"
                                            onClick={() => { setEditWipId(column.id); setEditWip(wipLimit ?? 0); }}>
                                            ✎
                                        </button>
                                    )}
                                </div>
                            </div>
                            {wipLimit !== null && (
                                <div className={styles.wipBarBg}>
                                    {/* dynamic width + color stays inline */}
                                    <div className={styles.wipBarFill}
                                        style={{ width: `${wipFillPercent}%`, backgroundColor: wipBarColor }} />
                                </div>
                            )}
                        </div>

                        {/* Delete confirmation */}
                        {delColumnId === column.id && (
                            <div className={styles.deleteConfirm}>
                                <p className={styles.deleteMsg}>Delete this column?</p>
                                <div className={styles.btnRow}>
                                    <button className={`${styles.btn} ${styles.btnDanger}`} onClick={handleDeleteColumn}>Yes, delete</button>
                                    <button className={`${styles.btn} ${styles.btnNeutral}`} onClick={() => setDelColumnId(null)}>Cancel</button>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* ── Cards ── */}
            <div className={styles.cardsArea}>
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

            {/* Drop zone */}
            <div
                className={styles.dropZone}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                    e.preventDefault();
                    if (dragIssueId !== null && dragColumnId !== null) {
                        e.stopPropagation();
                        handleMoveIssue(column.id);
                    }
                }}
            />

            {/* ── Add task ── */}
            <div className={styles.addTaskArea}>
                {addTaskColumnId === column.id ? (
                    <form onSubmit={handleAddTask}>
                        <input className={styles.input} type="text" placeholder="What needs to be done?"
                            required value={taskData} onChange={(e) => setTaskData(e.target.value)} autoFocus />
                        <div className={styles.btnRow}>
                            <button type="submit" className={`${styles.btn} ${styles.btnPrimary}`}>Save task</button>
                            <button type="button" className={`${styles.btn} ${styles.btnNeutral}`}
                                onClick={() => { setAddTaskColumnId(null); setTaskData(""); }}>Cancel</button>
                        </div>
                    </form>
                ) : (
                    userRole !== "VIEWER" && (
                        selectedStoryId !== null ? (
                            <button
                                onClick={() => setAddTaskColumnId(column.id)}
                                style={{
                                    width: "100%", padding: "7px", backgroundColor: "transparent",
                                    border: "none", color: "rgba(255,255,255,0.25)",
                                    borderRadius: "6px", cursor: "pointer", textAlign: "left",
                                    fontSize: "0.82rem", transition: "all 0.15s",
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
                        ) : (
                            <div style={{ 
                                width: "100%", padding: "7px", color: "rgba(255,255,255,0.15)", 
                                textAlign: "center", fontSize: "0.75rem", fontStyle: "italic" 
                            }}>
                                Select a story to add tasks
                            </div>
                        )
                    )
                )}
            </div>
        </div>
    );
};