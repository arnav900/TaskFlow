import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import { Column } from "./column";
import { IssueModal } from "./issueModal";
import styles from "../styles/boardDetail.module.css";

export const BoardDetail = () => {
  const { projectId, boardId } = useParams();
  const [userRole,setUserRole] = useState<string>("");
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

  const handleEditIssue = async (issueId: number | null, updatedData: any) => {
    if (issueId === null) return;
    try {
      const { assigneeId, ...issueData } = updatedData;
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issueId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updatedData)
        }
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
            body: JSON.stringify({ assigneeId: Number(assigneeId) })
          }
        );
        if (!assignRes.ok) {
          const errorData = await assignRes.json();
          throw new Error(errorData.message || "Failed to assign user");
        }
      }

      setColumns(columns.map((column: any) => {
        if (column.id === selectedColumnId) {
          return {
            ...column,
            issues: column.issues?.map((issue: any) =>
              issue.id === issueId ? { ...issue, ...updatedData } : issue
            )
          };
        }
        return column;
      }));
      setSelectedIssueId(null);
      setSelectedColumnId(null);
    }
    catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to edit task");
    }
  }

  const handleMoveIssue = async (targetColumnId: any, targetIndex?: number) => {
    if (dragColumnId === null || dragIssueId === null) return;

    const sourceColumn = columns.find((col: any) => col.id === dragColumnId);
    const targetColumn = columns.find((col: any) => col.id === targetColumnId);
    const taskToMove = sourceColumn?.issues?.find((issue: any) => issue.id === dragIssueId);

    if (!taskToMove || !targetColumn) return;

    const previousColumns = [...columns];

    if (dragColumnId !== targetColumnId) {
      const currentTaskCount = targetColumn.issues ? targetColumn.issues.length : 0;

      if (targetColumn.wipLimit !== null && currentTaskCount >= Number(targetColumn.wipLimit)) {
        setDisplayMessage(`Cannot move task. "${targetColumn.name}" has reached its WIP limit of ${targetColumn.wipLimit}.`);
        setDragIssueId(null);
        setDragColumnId(null);
        return;
      }
    }

    let newTargetIssues = [...(targetColumn.issues || [])];

    if (dragColumnId === targetColumnId) {
      const currentIndex = newTargetIssues.findIndex((i: any) => i.id === dragIssueId);
      newTargetIssues.splice(currentIndex, 1);

      if (targetIndex !== undefined) {
        const adjustedIndex = targetIndex > currentIndex ? targetIndex - 1 : targetIndex;
        newTargetIssues.splice(adjustedIndex, 0, taskToMove);
      } else {
        newTargetIssues.push(taskToMove);
      }
    }
    else {
      if (targetIndex !== undefined) {
        newTargetIssues.splice(targetIndex, 0, taskToMove);
      } else {
        newTargetIssues.push(taskToMove);
      }
    }

    setColumns(columns.map((column: any) => {
      if (column.id === dragColumnId && dragColumnId !== targetColumnId) {
        return { ...column, issues: column.issues.filter((issue: any) => issue.id !== dragIssueId) };
      }
      if (column.id === targetColumnId) {
        return { ...column, issues: newTargetIssues };
      }
      return column;
    }));

    const formattedIssues = newTargetIssues.map((issue: any, index: number) => ({
      issueId: issue.id,
      newOrderIndex: index,
    }));

    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/boards/${boardId}/columns/${targetColumnId}/reorder`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ issues: formattedIssues })
        }
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to move task");
      }
      setDragColumnId(null);
      setDragIssueId(null);
      setDisplayMessage("");
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to move task");
      setColumns(previousColumns);
    }
  };
  const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (addTaskColumnId === null || taskData === "") return;
    const targetCol = columns.find((c: any) => c.id === addTaskColumnId);
    if (targetCol && targetCol.wipLimit !== null && targetCol.issues?.length >= targetCol.wipLimit) {
      setDisplayMessage(`Cannot add task. "${targetCol.name}" has reached its WIP limit of ${targetCol.wipLimit}.`);
      setAddTaskColumnId(null);
      setTaskData("");
      return;
    }
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/issues`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: taskData,
            columnId: addTaskColumnId,
            boardId: Number(boardId),
            type: "STORY",
            description: "",
            priority: "MEDIUM",
            parentStoryId: null
          })
        }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add task");
      }
      const newIssue = await res.json();
      setColumns(columns.map((column: any) => {
        if (column.id === addTaskColumnId) {
          return { ...column, issues: [...(column.issues || []), newIssue] };
        }
        else return column;
      }))
      setAddTaskColumnId(null);
      setTaskData("");
    }
    catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to add task");
    }
  };

  const handleReorderColumns = async (updatedCols: any[]) => {
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/reorderColumns`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            columns: updatedCols.map((col, index) => ({
              columnId: col.id,
              orderIndex: index,
            })),
          }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to sync reorder");
      }
      console.log("Order synced with backend successfully");
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to save order");
    }
  };

  const handleEditColumnName = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editColumnNameId === null) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editColumnNameId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name: editColumnName }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit column name");
      }
      setColumns(columns.map((column: any) => {
        if (column.id === editColumnNameId) {
          return { ...column, name: editColumnName };
        }
        return column;
      }));
      setEditColumnNameId(null);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to change name");
    }
  };

  const handleEditWip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editWipId === null) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editWipId}/wipLimit`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ wiplimit: editWip }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit WIP limit");
      }
      setColumns(columns.map((column: any) => {
        if (column.id === editWipId) {
          return { ...column, wipLimit: editWip };
        }
        return column;
      }));
      setEditWipId(null);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to change WIP limit");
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
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/addColumn`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: newColumnName,
            boardId: boardId,
            wiplimit: 10,
          }),
        }
      );
      const newColumn = await res.json();
      if (!res.ok) throw new Error(newColumn.message || "Failed to create board");
      setColumns([...columns, newColumn]);
      setNewColumnName("");
      setShowAddColumn(false);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to add column");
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
            columnId: delColumnId
          }),
        }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to delete column");
      }
      setColumns(columns.filter((col) => col.id !== delColumnId));
      setDisplayMessage("");
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to delete column");
    }
    setDelColumnId(null);
  };

  useEffect(() => {
    const fetch = async () => {
      try{
        const response = await fetchWithAuth(
          `http://localhost:5000/api/projects/${projectId}/boards/${boardId}`,
        );
        const jsonRes = await response.json();
        setBoardData(jsonRes.board)
        setColumns(jsonRes.board.columns || []);
        setUserRole(jsonRes.role);

        const membersResponse = await fetchWithAuth(
          `http://localhost:5000/api/projects/${projectId}/members`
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
     }catch(error){
        console.error("Failed to fetch board or members:", error);
      }
    };
    fetch();
  }, [projectId, boardId]);

  if (!boardData) return <div>Loading board...</div>;

  let curSelectedIssue = null;
  if (selectedIssueId !== null) {
    const curSelectedColumn = columns.find((column: any) => column.id === selectedColumnId);
    curSelectedIssue = curSelectedColumn?.issues?.find((issue: any) => issue.id === selectedIssueId);
  }
  
  const isEditor = userRole !== "VIEWER" && userRole !== "MEMBER";
  
  return (
    <div className={styles.page}>
 
      {/* ── Toast ── */}
      {displayMessage && (
        <div className={styles.toast}>
          {displayMessage}
          <button className={styles.toastClose} onClick={() => setDisplayMessage("")}>✕</button>
        </div>
      )}
 
      {/* ── Top bar ── */}
      <div className={styles.topBar}>
        <div>
          <h1 className={styles.boardTitle}>{boardData.name}</h1>
          {boardData.description && (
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
              <button className={styles.btnAdd} type="submit">Add</button>
              <button
                className={styles.btnCancel}
                type="button"
                onClick={() => { setShowAddColumn(false); setNewColumnName(""); }}
              >
                Cancel
              </button>
            </form>
          ) : (
            isEditor && (
              <button className={styles.btnAddCol} onClick={() => setShowAddColumn(true)}>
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
          columns.map((column: any, index: number) => (
            <Column
              key={column.id}
              column={column}
              index={index}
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
          ))
        )}
      </div>
 
      {curSelectedIssue && (
        <IssueModal
          members={projectMembers}
          issue={curSelectedIssue}
          onClose={() => { setSelectedIssueId(null); setSelectedColumnId(null); }}
          onSave={handleEditIssue}
        />
      )}
    </div>
  );
};