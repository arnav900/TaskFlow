import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { Column } from "./column";
import { IssueModal } from "./issueModal";
import { EditBoardModal } from "./editBoardModal";
import styles from "../styles/boardDetail.module.css";

interface Issue {
  id: number;
  title: string;
  type: string;
  columnId: number;
  status?: string;
  isResolved?: boolean;
  isClosed?: boolean;
  parentStoryId?: number | null;
  orderIndex?: number;
  description?: string | null;
  priority?: string;
  assigneeId?: number | string | null;
  dueDate?: string | null;
  [key: string]: unknown;
}

interface BoardColumn {
  id: number;
  name: string;
  wipLimit: number | null;
  issues: Issue[];
  [key: string]: unknown;
}

interface BoardData {
  id: number;
  name: string;
  description?: string | null;
  columns: BoardColumn[];
  [key: string]: unknown;
  resolvedStatus?: string | null;
  closedStatus?: string | null;
}

interface ProjectMember {
  id: number;
  name: string;
  username: string;
}

interface ApiError {
  message?: string;
}

interface IssueUpdateData {
  title?: string;
  description?: string;
  priority?: string;
  type?: string;
  dueDate?: string | null;
  assigneeId?: number | string | null;
  [key: string]: unknown;
}

interface BoardResponse {
  board: BoardData;
  role: string;
  globalRole?: string;
}

interface MembersResponse {
  members?: Array<{
    user: {
      id: number;
      name: string;
      username: string;
    };
  }>;
}

const getErrorMessage = (error: unknown, fallback: string) => {
  if (error instanceof Error) {
    return error.message;
  }
  return fallback;
};

export const BoardDetail = () => {
  const { projectId, boardId } = useParams();
  const [userRole, setUserRole] = useState<string>("");
  const [globalRole, setGlobalRole] = useState<string>("");
  const [boardData, setBoardData] = useState<BoardData | null>(null);
  const [displayMessage, setDisplayMessage] = useState<string>("");
  const [newColumnName, setNewColumnName] = useState<string>("");
  const [columns, setColumns] = useState<BoardColumn[]>([]);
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
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const [selectedStoryId, setSelectedStoryId] = useState<number | null>(null);
  const [newStoryTitle, setNewStoryTitle] = useState("");
  const [showAddStoryForm, setShowAddStoryForm] = useState(false);
  const [isEditBoardOpen, setIsEditBoardOpen] = useState(false);
  const allStories =
    columns?.flatMap((col: BoardColumn) =>
      col.issues?.filter((issue: Issue) => issue.type === "STORY"),
    ) || [];

  const handleDeleteIssue = async (issueToDelete: Issue) => {
    if (issueToDelete.type === "STORY") {
      const hasChildIssues = columns.some((col: BoardColumn) =>
        col.issues?.some((i: Issue) => i.parentStoryId === issueToDelete.id),
      );
      if (hasChildIssues) {
        setDisplayMessage(
          `Cannot delete "${issueToDelete.title}". Please delete or move its tasks first.`,
        );
        return;
      }
    }
    const itemType = issueToDelete.type === "STORY" ? "story" : "task";
    if (!window.confirm(`Are you sure you want to delete this ${itemType}?`)) {
      return;
    }

    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issueToDelete.id}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        },
      );

      if (!res.ok) {
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || `Failed to delete ${itemType}`);
      }
      setColumns((prevColumns: BoardColumn[]) =>
        prevColumns.map((col: BoardColumn) => ({
          ...col,
          issues: col.issues.filter((i: Issue) => i.id !== issueToDelete.id),
        })),
      );
      setSelectedIssueId(null);
      if (
        issueToDelete.type === "STORY" &&
        selectedStoryId === issueToDelete.id
      ) {
        setSelectedStoryId(null);
      }
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(
          error,
          `Connection error: failed to delete ${itemType}`,
        ),
      );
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
        const newStory = (await res.json()) as Issue;
        setColumns((prevColumns: BoardColumn[]) => {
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
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to add story"),
      );
    }
  };

  const handleEditIssue = async (
    issueId: number | null,
    updatedData: IssueUpdateData,
  ) => {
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to edit task");
      }

      if (
        assigneeId !== undefined &&
        assigneeId !== null &&
        assigneeId !== ""
      ) {
        const assignRes = await fetchWithAuth(
          `http://localhost:5000/api/issues/${issueId}/assign`,
          {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ assigneeId: Number(assigneeId) }),
          },
        );
        if (!assignRes.ok) {
          const errorData = (await assignRes.json()) as ApiError;
          throw new Error(errorData.message || "Failed to assign user");
        }
      }

      setColumns(
        columns.map((column: BoardColumn) => {
          if (column.id === selectedColumnId) {
            return {
              ...column,
              issues: column.issues?.map((issue: Issue) =>
                issue.id === issueId ? { ...issue, ...updatedData } : issue,
              ),
            };
          }
          return column;
        }),
      );
      setSelectedIssueId(null);
      setSelectedColumnId(null);
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to edit task"),
      );
    }
  };

  const handleMoveIssue = async (
    targetColumnId: number,
    targetIndex?: number,
  ) => {
    if (dragColumnId === null || dragIssueId === null) return;

    const sourceColumn = columns.find(
      (col: BoardColumn) => col.id === dragColumnId,
    );
    const targetColumn = columns.find(
      (col: BoardColumn) => col.id === targetColumnId,
    );
    const taskToMove = sourceColumn?.issues?.find(
      (issue: Issue) => issue.id === dragIssueId,
    );

    if (!taskToMove || !targetColumn) return;

    const previousColumns = [...columns];

    const targetColumnStories = (targetColumn.issues || []).filter(
      (issue: Issue) => issue.type === "STORY",
    );
    const targetColumnTasks = (targetColumn.issues || []).filter(
      (issue: Issue) => issue.type !== "STORY",
    );

    if (dragColumnId !== targetColumnId) {
      const currentTaskCount = targetColumnTasks.length;

      if (
        targetColumn.wipLimit !== null &&
        currentTaskCount >= Number(targetColumn.wipLimit)
      ) {
        setDisplayMessage(
          `Cannot move task. "${targetColumn.name}" has reached its WIP limit of ${targetColumn.wipLimit}.`,
        );
        setDragIssueId(null);
        setDragColumnId(null);
        return;
      }
    }

    const movedTask = {
      ...taskToMove,
      columnId: Number(targetColumnId),
      status: targetColumn.name,
    };

    const newTargetIssues = [...targetColumnTasks];

    if (dragColumnId === targetColumnId) {
      const currentIndex = newTargetIssues.findIndex(
        (i: Issue) => i.id === dragIssueId,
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
      columns.map((column: BoardColumn) => {
        if (column.id === dragColumnId && dragColumnId !== targetColumnId) {
          return {
            ...column,
            issues: column.issues.filter(
              (issue: Issue) => issue.id !== dragIssueId,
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
      (issue: Issue, index: number) => ({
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to move task");
      }

      const refreshRes = await fetchWithAuth(
        `http://localhost:5000/api/issues/board/${boardId}`,
      );

      if (refreshRes.ok) {
        const latestIssues = (await refreshRes.json()) as Issue[];
        setColumns((prevColumns: BoardColumn[]) =>
          prevColumns.map((column: BoardColumn) => ({
            ...column,
            issues: latestIssues
              .filter((issue: Issue) => issue.columnId === column.id)
              .sort(
                (a: Issue, b: Issue) =>
                  (a.orderIndex || 0) - (b.orderIndex || 0),
              ),
          })),
        );
      }

      setDragColumnId(null);
      setDragIssueId(null);
      setDisplayMessage("");
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to move task"),
      );
      setColumns(previousColumns);
    }
  };
  const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (addTaskColumnId === null || taskData === "") return;
    const targetCol = columns.find(
      (c: BoardColumn) => c.id === addTaskColumnId,
    );
    const targetTaskCount = (targetCol?.issues || []).filter(
      (issue: Issue) => issue.type !== "STORY",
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to add task");
      }
      const newIssue = (await res.json()) as Issue;
      setColumns(
        columns.map((column: BoardColumn) => {
          if (column.id === addTaskColumnId) {
            return { ...column, issues: [...(column.issues || []), newIssue] };
          } else return column;
        }),
      );
      setAddTaskColumnId(null);
      setTaskData("");
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to add task"),
      );
    }
  };

  const handleReorderColumns = async (updatedCols: BoardColumn[]) => {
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to sync reorder");
      }
      console.log("Order synced with backend successfully");
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to save order"),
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to edit column name");
      }
      setColumns(
        columns.map((column: BoardColumn) => {
          if (column.id === editColumnNameId) {
            return { ...column, name: editColumnName };
          }
          return column;
        }),
      );
      setEditColumnNameId(null);
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to change name"),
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to edit WIP limit");
      }
      setColumns(
        columns.map((column: BoardColumn) => {
          if (column.id === editWipId) {
            return { ...column, wipLimit: editWip };
          }
          return column;
        }),
      );
      setEditWipId(null);
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to change WIP limit"),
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
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to add column"),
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
        const errorData = (await res.json()) as ApiError;
        throw new Error(errorData.message || "Failed to delete column");
      }
      setColumns(columns.filter((col) => col.id !== delColumnId));
      setDisplayMessage("");
    } catch (error: unknown) {
      setDisplayMessage(
        getErrorMessage(error, "Connection error: failed to delete column"),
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
        const jsonRes = (await response.json()) as BoardResponse;
        setBoardData(jsonRes.board);
        setColumns(jsonRes.board.columns || []);
        setUserRole(jsonRes.role || "");
        setGlobalRole(jsonRes.globalRole || "");

        const membersResponse = await fetchWithAuth(
          `http://localhost:5000/api/projects/${projectId}/members`,
        );
        const membersJson = (await membersResponse.json()) as MembersResponse;

        if (membersJson.members) {
          const formattedMembers = membersJson.members.map((m) => ({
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
      (column: BoardColumn) => column.id === selectedColumnId,
    );
    curSelectedIssue = curSelectedColumn?.issues?.find(
      (issue: Issue) => issue.id === selectedIssueId,
    );
  }

  if (!curSelectedIssue) {
    for (const col of columns) {
      const found = col.issues?.find((i: Issue) => i.id === selectedIssueId);
      if (found) {
        curSelectedIssue = found;
        break;
      }
    }
  }

  const isGlobalAdmin = globalRole === "ADMIN";
  const isProjectAdmin = userRole === "ADMIN";
  const isProjectMember = userRole === "MEMBER";
  const canManageBoard = isGlobalAdmin || isProjectAdmin;
  const canManageTasks = canManageBoard || isProjectMember;

  return (
    <div className={styles.container}>
      <div className={styles.sidebar}>
        <div className={styles.sidebarHeader}>
          <h2 className={styles.sidebarTitle}>Project Stories</h2>
        </div>

        <div className={styles.storiesContainer}>
          <button
            onClick={() => setSelectedStoryId(null)}
            className={`${styles.showAllTasksBtn} ${
              selectedStoryId === null ? styles.active : ""
            }`}
          >
            Show All Tasks
          </button>

          <h3 className={styles.storiesHeading}>Stories</h3>

          {/* List of Stories */}
          <div className={styles.storiesList}>
            {allStories.map((story: Issue) => (
              <div
                key={story.id}
                onClick={() => setSelectedStoryId(story.id)}
                className={`${styles.storyItem} ${
                  selectedStoryId === story.id ? styles.selected : ""
                }`}
              >
                {/* Story Info Container (Title + Status) */}
                <div className={styles.storyInfo}>
                  <h4 className={styles.storyTitle}>{story.title}</h4>

                  {/* --- NEW STATUS BADGE --- */}
                  <span className={styles.statusBadge}>
                    {story.status || "Unknown Status"}
                  </span>
                </div>

                {/* Action Icons Container */}
                {canManageBoard && (
                  <div className={styles.actionIcons}>
                    {/* Edit Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation(); // Prevents clicking the story row
                        setSelectedIssueId(story.id);
                        setSelectedColumnId(story.columnId || null);
                      }}
                      className={`${styles.iconBtn} ${styles.editBtn}`}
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
                      className={`${styles.iconBtn} ${styles.deleteBtn}`}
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
        <div className={styles.sidebarFooter}>
          {showAddStoryForm ? (
            <form onSubmit={handleAddStory} className={styles.addStoryForm}>
              <input
                type="text"
                value={newStoryTitle}
                onChange={(e) => setNewStoryTitle(e.target.value)}
                placeholder="Story title..."
                autoFocus
                required
                className={styles.storyInput}
              />
              <div className={styles.formButtonsContainer}>
                <button
                  type="button"
                  onClick={() => setShowAddStoryForm(false)}
                  className={styles.formCancelBtn}
                >
                  Cancel
                </button>
                <button type="submit" className={styles.formSaveBtn}>
                  Save
                </button>
              </div>
            </form>
          ) : (
            canManageBoard && (
              <button
                onClick={() => setShowAddStoryForm(true)}
                className={styles.createStoryBtn}
              >
                + Create Story
              </button>
            )
          )}
        </div>
      </div>
      <div className={styles.page}>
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
                ? `Tasks for: ${allStories.find((s: Issue) => s.id === selectedStoryId)?.title}`
                : boardData.name}
            </h1>
            {boardData.description && !selectedStoryId && (
              <p className={styles.boardDesc}>{boardData.description}</p>
            )}
          </div>

          {!selectedStoryId && canManageBoard && (
            <button
              onClick={() => setIsEditBoardOpen(true)}
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 16px",
                backgroundColor: "#2b2d31",
                border: "1px solid #383a40",
                borderRadius: "6px",
                color: "#e3e5e8",
                cursor: "pointer",
                fontSize: "0.9rem",
                transition: "background-color 0.2s",
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.backgroundColor = "#383a40")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.backgroundColor = "#2b2d31")
              }
            >
              Edit Board
            </button>
          )}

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
              canManageBoard && (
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
            columns.map((column: BoardColumn, index: number) => {
              const displayIssues =
                column.issues?.filter((issue: Issue) => {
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
                  globalRole={globalRole}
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
                  canManageTasks={canManageTasks}
                />
              );
            })
          )}
        </div>

        {curSelectedIssue && (
          <IssueModal
            members={projectMembers}
            issue={curSelectedIssue}
            canManageTasks={canManageTasks}
            onClose={() => {
              setSelectedIssueId(null);
              setSelectedColumnId(null);
            }}
            onSave={handleEditIssue}
            onDelete={() => handleDeleteIssue(curSelectedIssue)}
          />
        )}
      </div>
      {isEditBoardOpen && boardData && (
        <EditBoardModal
          boardId={boardData.id}
          initialName={boardData.name}
          columns={columns}
          initialResolvedStatus={
            boardData.resolvedStatus ? boardData.resolvedStatus : null
          }
          initialClosedStatus={
            boardData.closedStatus ? boardData.closedStatus : null
          }
          onClose={() => setIsEditBoardOpen(false)}
          onSave={async (payload) => {
            try {
              const res = await fetchWithAuth(
                `http://localhost:5000/api/projects/${projectId}/boards/${boardId}`,
                {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(payload),
                },
              );

              if (res.ok) {
                setIsEditBoardOpen(false);
                setDisplayMessage("Board settings saved successfully!");
                try {
                  const json = await res.json();
                  if (json && json.board) {
                    setBoardData(json.board);
                  }
                } catch (jsonError) {
                  console.warn(
                    "Backend saved the data, but didn't return valid JSON:",
                    jsonError,
                  );
                }
              } else {
                setDisplayMessage(
                  `Failed to save: Server returned ${res.status}`,
                );
              }
            } catch (error) {
              console.error("Error saving board settings:", error);
              setDisplayMessage("Connection error: failed to save settings");
            }
          }}
        />
      )}
    </div>
  );
};
