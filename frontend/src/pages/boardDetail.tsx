import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { Column } from "./column";
import { IssueModal } from "./issueModal";
import styles from "../styles/boardDetail.module.css";

export const BoardDetail = () => {
  const { projectId, boardId } = useParams();
  const [userRole, setUserRole] = useState<string>("");
  const [boardData, setBoardData] = useState<any>(null);
  const [displayMessage, setDisplayMessage] = useState<string>("");
  const [newColumnName, setNewColumnName] = useState<string>("");
  const [columns, setColumns] = useState<any[]>([]);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [editColumnNameId, setEditColumnNameId] = useState<number | null>(null);
  const [editColumnName, setEditColumnName] = useState<string>("");
  const [editWip, setEditWip] = useState<number>(10);
  const [editWipId, setEditWipId] = useState<number | null>(null);
  const [delColumnId, setDelColumnId] = useState<number | null>(null);
  const [addTaskColumnId, setAddTaskColumnId] = useState<number | null>(null);
  const [taskData, setTaskData] = useState<string>("");
  const [dragIssueId, setDragIssueId] = useState<number | null>(null);
  const [dragColumnId, setDragColumnId] = useState<number | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<number | null>(null);
  const [selectedColumnId, setSelectedColumnId] = useState<number | null>(null);
  const [showAddColumn, setShowAddColumn] = useState<boolean>(false);
  const [projectMembers, setProjectMembers] = useState<any[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<number | null>(null);
  const [newStoryTitle, setNewStoryTitle] = useState("");
  const [showAddStoryForm, setShowAddStoryForm] = useState(false);
  const allStories =
    columns?.flatMap((col: any) =>
      col.issues?.filter((issue: any) => issue.type === "STORY"),
    ) || [];

  const handleDeleteIssue = async (issueToDelete: any) => {
    if (issueToDelete.type === "STORY") {
      const hasChildIssues = columns.some((col: any) => 
        col.issues?.some((i: any) => i.parentStoryId === issueToDelete.id)
      );
      if (hasChildIssues) {
        setDisplayMessage(`Cannot delete "${issueToDelete.title}". Please delete or move its tasks first.`);
        return; 
      }
    }
    const itemType = issueToDelete.type === "STORY" ? "story" : "task";
    if (!window.confirm(`Are you sure you want to delete this ${itemType}?`)) {
      return;
    }

    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/issues/${issueToDelete.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || `Failed to delete ${itemType}`);
      }
      setColumns((prevColumns: any[]) => 
        prevColumns.map((col: any) => ({
          ...col,
          issues: col.issues.filter((i: any) => i.id !== issueToDelete.id)
        }))
      );
      setSelectedIssueId(null);
      if (issueToDelete.type === "STORY" && selectedStoryId === issueToDelete.id) {
        setSelectedStoryId(null);
      }

    } catch (error: any) {
      setDisplayMessage(error.message || `Connection error: failed to delete ${itemType}`);
    }
  };

  const handleAddStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStoryTitle.trim() || !boardData?.columns?.[0]) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/issues`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          boardId: boardData.id,
          columnId: boardData.columns[0].id,
          type: "STORY",
          title: newStoryTitle,
          priority: "MEDIUM",
        }),
      });

      if (res.ok) {
        const newStory = await res.json();
        setColumns((prevColumns: any[]) => {
          const updatedColumns = [...prevColumns];
          if (updatedColumns.length > 0) {
            updatedColumns[0] = {
              ...updatedColumns[0],
              issues: [...(updatedColumns[0].issues || []), newStory],
            };
          }
          return updatedColumns;
        });

        setNewStoryTitle("");
        setShowAddStoryForm(false);
        setSelectedStoryId(newStory.id);
      }
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to add story",
      );
    }
  };

  const handleEditIssue = async (issueId: number | null, updatedData: any) => {
    if (issueId === null) return;
    try {
      const { assigneeId } = updatedData;
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issueId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedData),
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit task");
      }

      if (assigneeId) {
        const assignRes = await fetchWithAuth(
          `http://localhost:5000/api/issues/${issueId}/assign`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assigneeId: Number(assigneeId) }),
          },
        );
        if (!assignRes.ok) {
          const errorData = await assignRes.json();
          throw new Error(errorData.message || "Failed to assign user");
        }
      }

      setColumns(
        columns.map((column: any) => {
          if (column.id === selectedColumnId) {
            return {
              ...column,
              issues: column.issues?.map((issue: any) =>
                issue.id === issueId ? { ...issue, ...updatedData } : issue,
              ),
            };
          }
          return column;
        }),
      );
      setSelectedIssueId(null);
      setSelectedColumnId(null);
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to edit task",
      );
    }
  };

  const handleMoveIssue = async (targetColumnId: any, targetIndex?: number) => {
    if (dragColumnId === null || dragIssueId === null) return;

    const sourceColumn = columns.find((col: any) => col.id === dragColumnId);
    const targetColumn = columns.find((col: any) => col.id === targetColumnId);
    const taskToMove = sourceColumn?.issues?.find(
      (issue: any) => issue.id === dragIssueId,
    );

    if (!taskToMove || !targetColumn) return;

    const previousColumns = [...columns];

    const targetColumnStories = (targetColumn.issues || []).filter(
      (issue: any) => issue.type === "STORY",
    );
    const targetColumnTasks = (targetColumn.issues || []).filter(
      (issue: any) => issue.type !== "STORY",
    );

    if (dragColumnId !== targetColumnId) {
      const currentTaskCount = targetColumnTasks.length;

      if (targetColumn.wipLimit !== null && currentTaskCount >= Number(targetColumn.wipLimit)) {
        setDisplayMessage(`Cannot move task. "${targetColumn.name}" has reached its WIP limit of ${targetColumn.wipLimit}.`,);
        setDragIssueId(null);
        setDragColumnId(null);
        return;
      }
    }

    const movedTask = {...taskToMove,columnId: Number(targetColumnId),status: targetColumn.name,};

    const newTargetIssues = [...targetColumnTasks];

    if (dragColumnId === targetColumnId) {
      const currentIndex = newTargetIssues.findIndex(
        (i: any) => i.id === dragIssueId,
      );
      newTargetIssues.splice(currentIndex, 1);

      if (targetIndex !== undefined) {
        const adjustedIndex =
          targetIndex > currentIndex ? targetIndex - 1 : targetIndex;
        newTargetIssues.splice(adjustedIndex, 0, movedTask);
      } else {
        newTargetIssues.push(movedTask);
      }
    } else {
      if (targetIndex !== undefined) {
        newTargetIssues.splice(targetIndex, 0, movedTask);
      } else {
        newTargetIssues.push(movedTask);
      }
    }

    setColumns(
      columns.map((column: any) => {
        if (column.id === dragColumnId && dragColumnId !== targetColumnId) {
          return {
            ...column,
            issues: column.issues.filter(
              (issue: any) => issue.id !== dragIssueId,
            ),
          };
        }
        if (column.id === targetColumnId) {
          return {
            ...column,
            issues: [...targetColumnStories, ...newTargetIssues],
          };
        }
        return column;
      }),
    );

    const formattedIssues = newTargetIssues.map(
      (issue: any, index: number) => ({
        issueId: issue.id,
        newOrderIndex: index,
      }),
    );

    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/boards/${boardId}/columns/${targetColumnId}/reorder`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ issues: formattedIssues }),
        },
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to move task");
      }

      const refreshRes = await fetchWithAuth(
        `http://localhost:5000/api/issues/board/${boardId}`,
      );

      if (refreshRes.ok) {
        const latestIssues = await refreshRes.json();
        setColumns((prevColumns: any[]) =>
          prevColumns.map((column: any) => ({
            ...column,
            issues: latestIssues
              .filter((issue: any) => issue.columnId === column.id)
              .sort((a: any, b: any) => a.orderIndex - b.orderIndex),
          })),
        );
      }

      setDragColumnId(null);
      setDragIssueId(null);
      setDisplayMessage("");
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to move task",
      );
      setColumns(previousColumns);
    }
  };
  const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (addTaskColumnId === null || taskData === "") return;
    const targetCol = columns.find((c: any) => c.id === addTaskColumnId);
    const targetTaskCount = (targetCol?.issues || []).filter(
      (issue: any) => issue.type !== "STORY",
    ).length;
    if (
      targetCol &&
      targetCol.wipLimit !== null &&
      targetTaskCount >= targetCol.wipLimit
    ) {
      setDisplayMessage(
        `Cannot add task. "${targetCol.name}" has reached its WIP limit of ${targetCol.wipLimit}.`,
      );
      setAddTaskColumnId(null);
      setTaskData("");
      return;
    }
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/issues`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dragColumnId,
          title: taskData,
          columnId: addTaskColumnId,
          boardId: Number(boardId),
          type: "TASK",
          description: "",
          priority: "MEDIUM",
          parentStoryId: selectedStoryId,
        }),
      });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add task");
      }
      const newIssue = await res.json();
      setColumns(
        columns.map((column: any) => {
          if (column.id === addTaskColumnId) {
            return { ...column, issues: [...(column.issues || []), newIssue] };
          } else return column;
        }),
      );
      setAddTaskColumnId(null);
      setTaskData("");
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to add task",
      );
    }
  };

  const handleReorderColumns = async (updatedCols: any[]) => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/reorderColumns`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            columns: updatedCols.map((col, index) => ({
              columnId: col.id,
              orderIndex: index,
            })),
          }),
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to sync reorder");
      }
      console.log("Order synced with backend successfully");
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to save order",
      );
    }
  };

  const handleEditColumnName = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editColumnNameId === null) return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editColumnNameId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: editColumnName }),
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit column name");
      }
      setColumns(
        columns.map((column: any) => {
          if (column.id === editColumnNameId) {
            return { ...column, name: editColumnName };
          }
          return column;
        }),
      );
      setEditColumnNameId(null);
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to change name",
      );
    }
  };

  const handleEditWip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editWipId === null) return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editWipId}/wipLimit`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wiplimit: editWip }),
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit WIP limit");
      }
      setColumns(
        columns.map((column: any) => {
          if (column.id === editWipId) {
            return { ...column, wipLimit: editWip };
          }
          return column;
        }),
      );
      setEditWipId(null);
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to change WIP limit",
      );
    }
  };

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  };

  const handleDragEnd = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) {
      return;
    }
    const columnsArr = [...columns];
    const [delColumn] = columnsArr.splice(dragIndex, 1);
    columnsArr.splice(targetIndex, 0, delColumn);
    setColumns(columnsArr);
    handleReorderColumns(columnsArr);
    setDragIndex(null);
  };

  const handleAddColumn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newColumnName.trim()) return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/${boardId}/addColumn`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newColumnName,
            boardId: boardId,
            wiplimit: 10,
          }),
        },
      );
      const newColumn = await res.json();
      if (!res.ok)
        throw new Error(newColumn.message || "Failed to create board");
      setColumns([...columns, newColumn]);
      setNewColumnName("");
      setShowAddColumn(false);
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to add column",
      );
    }
  };

  const handleDeleteColumn = async () => {
    if (delColumnId === null) return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${delColumnId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            boardId: boardId,
            columnId: delColumnId,
          }),
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to delete column");
      }
      setColumns(columns.filter((col) => col.id !== delColumnId));
      setDisplayMessage("");
    } catch (error: any) {
      setDisplayMessage(
        error.message || "Connection error: failed to delete column",
      );
    }
    setDelColumnId(null);
  };

  useEffect(() => {
    const fetch = async () => {
      try {
        const response = await fetchWithAuth(
          `http://localhost:5000/api/projects/${projectId}/boards/${boardId}`,
        );
        const jsonRes = await response.json();
        setBoardData(jsonRes.board);
        setColumns(jsonRes.board.columns || []);
        setUserRole(jsonRes.role);

        const membersResponse = await fetchWithAuth(
          `http://localhost:5000/api/projects/${projectId}/members`,
        );
        const membersJson = await membersResponse.json();

        if (membersJson.members) {
          const formattedMembers = membersJson.members.map((m: any) => ({
            id: m.user.id,
            name: m.user.name,
            username: m.user.username,
          }));
          setProjectMembers(formattedMembers);
        }
      } catch (error) {
        console.error("Failed to fetch board or members:", error);
      }
    };
    fetch();
  }, [projectId, boardId]);

  if (!boardData) return <div>Loading board...</div>;

  let curSelectedIssue = null;
  if (selectedIssueId !== null) {
    const curSelectedColumn = columns.find(
      (column: any) => column.id === selectedColumnId,
    );
    curSelectedIssue = curSelectedColumn?.issues?.find(
      (issue: any) => issue.id === selectedIssueId,
    );
  }

  if (!curSelectedIssue) {
    for (const col of columns) {
      const found = col.issues?.find((i: any) => i.id === selectedIssueId);
      if (found) {
        curSelectedIssue = found;
        break;
      }
    }
  }

  const isEditor = userRole !== "VIEWER" && userRole !== "MEMBER";

  return (
    <div
      style={{
        display: "flex",
        height: "100vh",
        overflow: "hidden",
        backgroundColor: "#313338",
      }}
    >
      <div
        style={{
          width: "280px",
          borderRight: "1px solid rgba(255,255,255,0.1)",
          display: "flex",
          flexDirection: "column",
          backgroundColor: "#2b2d31",
          color: "#e3e5e8",
        }}
      >
        <div
          style={{
            padding: "20px",
            borderBottom: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Project Stories</h2>
        </div>

        <div style={{ flex: 1, overflowY: "auto", padding: "16px" }}>
          <button
            onClick={() => setSelectedStoryId(null)}
            style={{
              width: "100%",
              padding: "10px",
              textAlign: "left",
              marginBottom: "16px",
              backgroundColor:
                selectedStoryId === null ? "#5865f2" : "transparent",
              color: selectedStoryId === null ? "white" : "#aaa",
              border: "none",
              borderRadius: "6px",
              cursor: "pointer",
              fontWeight: "bold",
            }}
          >
            Show All Tasks
          </button>

          <h3
            style={{
              fontSize: "0.85rem",
              color: "#888",
              marginBottom: "10px",
              textTransform: "uppercase",
            }}
          >
            Stories
          </h3>

          {/* List of Stories */}
          <div style={{ display: "flex", flexDirection: "column", gap: "4px" }}>
            {allStories.map((story: any) => (
              <div
                key={story.id}
                onClick={() => setSelectedStoryId(story.id)}
                style={{
                  display: "flex",
                  justifyContent: "space-between", // Pushes title left, icons right
                  alignItems: "center",
                  padding: "8px 12px",
                  cursor: "pointer",
                  backgroundColor:
                    selectedStoryId === story.id
                      ? "rgba(88, 101, 242, 0.15)"
                      : "transparent",
                  borderLeft:
                    selectedStoryId === story.id
                      ? "3px solid #5865f2"
                      : "3px solid transparent",
                  borderRadius: "0 6px 6px 0",
                  transition: "all 0.2s ease-in-out",
                }}
              >
                {/* Story Info Container (Title + Status) */}
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    flex: 1,
                    overflow: "hidden",
                    paddingRight: "8px",
                  }}
                >
                  <h4
                    style={{
                      margin: 0,
                      fontSize: "0.95rem",
                      color: selectedStoryId === story.id ? "#fff" : "#ccc",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                    }}
                  >
                    {story.title}
                  </h4>

                  {/* --- NEW STATUS BADGE --- */}
                  <span
                    style={{
                      fontSize: "0.65rem",
                      fontWeight: "bold",
                      textTransform: "uppercase",
                      letterSpacing: "0.5px",
                      marginTop: "6px",
                      padding: "3px 6px",
                      backgroundColor:
                        selectedStoryId === story.id
                          ? "rgba(255,255,255,0.1)"
                          : "rgba(0,0,0,0.2)",
                      color: selectedStoryId === story.id ? "#ddd" : "#888",
                      borderRadius: "4px",
                      width: "fit-content",
                    }}
                  >
                    {story.status || "Unknown Status"}
                  </span>
                </div>

                {/* Action Icons Container */}
                {isEditor && (
                  <div
                    style={{ display: "flex", gap: "4px", marginLeft: "8px" }}
                  >
                    {/* Edit Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation(); // Prevents clicking the story row
                        setSelectedIssueId(story.id);
                        setSelectedColumnId(story.columnId || null);
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#aaa",
                        cursor: "pointer",
                        padding: "4px 6px",
                        fontSize: "0.9rem",
                        borderRadius: "4px",
                        transition: "all 0.2s",
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.color = "#fff";
                        e.currentTarget.style.backgroundColor =
                          "rgba(255,255,255,0.1)";
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.color = "#aaa";
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                      title="Edit Story"
                    >
                      ✎
                    </button>

                    {/* Delete Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteIssue(story);
                      }}
                      style={{
                        background: "transparent",
                        border: "none",
                        color: "#f23f42",
                        cursor: "pointer",
                        padding: "4px 6px",
                        fontSize: "0.9rem",
                        borderRadius: "4px",
                        transition: "all 0.2s",
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.backgroundColor =
                          "rgba(242, 63, 66, 0.15)";
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.backgroundColor = "transparent";
                      }}
                      title="Delete Story"
                    >
                      🗑️
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Add Story Button / Form */}
        <div
          style={{
            padding: "16px",
            borderTop: "1px solid rgba(255,255,255,0.1)",
          }}
        >
          {showAddStoryForm ? (
            <form
              onSubmit={handleAddStory}
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              <input
                type="text"
                value={newStoryTitle}
                onChange={(e) => setNewStoryTitle(e.target.value)}
                placeholder="Story title..."
                autoFocus
                required
                style={{
                  padding: "8px",
                  backgroundColor: "#111216",
                  color: "white",
                  border: "1px solid #383a40",
                  borderRadius: "4px",
                }}
              />
              <div style={{ display: "flex", gap: "8px" }}>
                <button
                  type="button"
                  onClick={() => setShowAddStoryForm(false)}
                  style={{
                    flex: 1,
                    padding: "6px",
                    background: "none",
                    border: "none",
                    color: "#aaa",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  style={{
                    flex: 1,
                    padding: "6px",
                    backgroundColor: "#5865f2",
                    color: "white",
                    border: "none",
                    borderRadius: "4px",
                    cursor: "pointer",
                  }}
                >
                  Save
                </button>
              </div>
            </form>
          ) : (
            isEditor && (
              <button
                onClick={() => setShowAddStoryForm(true)}
                style={{
                  width: "100%",
                  padding: "10px",
                  backgroundColor: "transparent",
                  border: "1px dashed #383a40",
                  color: "#aaa",
                  borderRadius: "6px",
                  cursor: "pointer",
                }}
              >
                + Create Story
              </button>
            )
          )}
        </div>
      </div>
      <div
        className={styles.page}
        style={{ flex: 1, overflowY: "auto", margin: 0 }}
      >
        {displayMessage && (
          <div className={styles.toast}>
            {displayMessage}
            <button
              className={styles.toastClose}
              onClick={() => setDisplayMessage("")}
            >
              ✕
            </button>
          </div>
        )}

        {/* ── Top bar ── */}
        <div className={styles.topBar}>
          <div>
            <h1 className={styles.boardTitle}>
              {selectedStoryId
                ? `Tasks for: ${allStories.find((s: any) => s.id === selectedStoryId)?.title}`
                : boardData.name}
            </h1>
            {boardData.description && !selectedStoryId && (
              <p className={styles.boardDesc}>{boardData.description}</p>
            )}
          </div>

          <div className={styles.topBarActions}>
            {showAddColumn ? (
              <form onSubmit={handleAddColumn} className={styles.addColForm}>
                <input
                  className={styles.addColInput}
                  type="text"
                  placeholder="Column name..."
                  value={newColumnName}
                  onChange={(e) => setNewColumnName(e.target.value)}
                  autoFocus
                />
                <button className={styles.btnAdd} type="submit">
                  Add
                </button>
                <button
                  className={styles.btnCancel}
                  type="button"
                  onClick={() => {
                    setShowAddColumn(false);
                    setNewColumnName("");
                  }}
                >
                  Cancel
                </button>
              </form>
            ) : (
              isEditor && (
                <button
                  className={styles.btnAddCol}
                  onClick={() => setShowAddColumn(true)}
                >
                  + Add Column
                </button>
              )
            )}
          </div>
        </div>

        {/* ── Columns ── */}
        <div className={styles.columnsRow}>
          {columns.length === 0 ? (
            <p className={styles.empty}>No columns found.</p>
          ) : (
            columns.map((column: any, index: number) => {
              const displayIssues =
                column.issues?.filter((issue: any) => {
                  if (issue.type === "STORY") return false;
                  if (selectedStoryId !== null) {
                    return issue.parentStoryId === selectedStoryId;
                  }
                  return true;
                }) || [];

              return (
                <Column
                  key={column.id}
                  column={{ ...column, issues: displayIssues }} // <-- Pass the filtered list!
                  index={index}
                  selectedStoryId={selectedStoryId} // <-- Pass this down for Step 3!
                  dragIndex={dragIndex}
                  dragIssueId={dragIssueId}
                  dragColumnId={dragColumnId}
                  editColumnNameId={editColumnNameId}
                  editColumnName={editColumnName}
                  editWipId={editWipId}
                  editWip={editWip}
                  delColumnId={delColumnId}
                  addTaskColumnId={addTaskColumnId}
                  taskData={taskData}
                  selectedIssueId={selectedIssueId}
                  selectedColumnId={selectedColumnId}
                  userRole={userRole}
                  setUserRole={setUserRole}
                  setDragIssueId={setDragIssueId}
                  setDragColumnId={setDragColumnId}
                  setEditColumnNameId={setEditColumnNameId}
                  setEditColumnName={setEditColumnName}
                  setEditWipId={setEditWipId}
                  setEditWip={setEditWip}
                  setDelColumnId={setDelColumnId}
                  setAddTaskColumnId={setAddTaskColumnId}
                  setTaskData={setTaskData}
                  setSelectedIssueId={setSelectedIssueId}
                  setSelectedColumnId={setSelectedColumnId}
                  handleDragStart={handleDragStart}
                  handleDragEnd={handleDragEnd}
                  handleDrop={handleDrop}
                  handleMoveIssue={handleMoveIssue}
                  handleEditColumnName={handleEditColumnName}
                  handleEditWip={handleEditWip}
                  handleDeleteColumn={handleDeleteColumn}
                  handleAddTask={handleAddTask}
                />
              );
            })
          )}
        </div>

        {curSelectedIssue && (
          <IssueModal
            members={projectMembers}
            issue={curSelectedIssue}
            onClose={() => {
              setSelectedIssueId(null);
              setSelectedColumnId(null);
            }}
            onSave={handleEditIssue}
            onDelete={() => handleDeleteIssue(curSelectedIssue)}
          />
        )}
      </div>
    </div>
  );
};
