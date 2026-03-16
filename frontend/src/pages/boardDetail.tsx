import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import deleteIcon from "../assets/osama_bin_laden.png";
import editIcon from "../assets/pencil.png";

export const BoardDetail = () => {
  const { projectId } = useParams();
  const { boardId } = useParams();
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

const handleMoveIssue = async (targetColumnId: any, targetIndex?: number) => {
  if (dragColumnId === null || dragIssueId === null) return;

  const sourceColumn = columns.find((col: any) => col.id === dragColumnId);
  const targetColumn = columns.find((col: any) => col.id === targetColumnId);
  const taskToMove = sourceColumn?.issues?.find((issue: any) => issue.id === dragIssueId);
  
  if (!taskToMove || !targetColumn) return;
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
        body: JSON.stringify({
          issues: formattedIssues
        })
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
  }
};

  const handleAddTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (addTaskColumnId === null || taskData === "") return;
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
            priority: "MEDIUM"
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
  }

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
  }

  const handleEditColumnName = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editColumnNameId === null) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editColumnNameId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name: editColumnName,
          }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit column name");
      }
      console.log("Column name editted successfully");
      setColumns(columns.map((column: any) => {
        if (column.id === editColumnNameId) {
          const newCol = { ...column };
          newCol.name = editColumnName;
          return newCol;
        }
        else { return column }
      }));
      setEditColumnNameId(null);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to change name");
    }
  }

  const handleEditWip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (editWipId === null) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editWipId}/wipLimit`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            wiplimit: editWip,
          }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit WIP limit");
      }
      console.log("WIP id editted successfully");
      setColumns(columns.map((column: any) => {
        if (column.id === editWipId) {
          const newCol = { ...column };
          newCol.wipLimit = editWip;
          return newCol;
        }
        else { return column }
      }));
      setEditWipId(null);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to change WIP limit");
    }
  }

  const handleDragStart = (index: number) => {
    setDragIndex(index);
  }

  const handleDragEnd = (e: React.DragEvent) => {
    e.preventDefault();
  }

  const handleDrop = (targetIndex: number) => {
    if (dragIndex === null || dragIndex === targetIndex) return;
    const columnsArr = [...columns];
    const [delColumn] = columnsArr.splice(dragIndex, 1);
    columnsArr.splice(targetIndex, 0, delColumn);
    setColumns(columnsArr);
    handleReorderColumns(columnsArr);
    setDragIndex(null);
  }

  const handleAddColumn = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newColumnName.trim()) return;
    const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/addColumn`,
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

    if (!res.ok) throw new Error(newColumn.message || "Failed to create board");

    setColumns([...columns, newColumn]);

    setNewColumnName("");
  }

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

      console.log("Column deleted successfully");
      setColumns(columns.filter((col) => col.id !== delColumnId));
      setDisplayMessage("");

    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to delete column");
    }
    setDelColumnId(null);
  };

  useEffect(() => {
    const fetch = async () => {
      const response = await fetchWithAuth(
        `http://localhost:5000/api/projects/${projectId}/boards/${boardId}`,
      );
      const jsonRes = await response.json();
      setBoardData(jsonRes)
      setColumns(jsonRes.columns || []);
    };
    fetch();
  }, []);
  if (!boardData) return <div>Loading board...</div>;
  return (
    <div>
      {displayMessage && (
        <div style={{ backgroundColor: "#ff4444", color: "white", padding: "10px", marginBottom: "15px", borderRadius: "4px" }}>
          {displayMessage}
          <button
            onClick={() => setDisplayMessage("")}
            style={{ marginLeft: "10px", float: "right", cursor: "pointer", background: "none", border: "none", color: "white", fontWeight: "bold" }}
          >
            X
          </button>
        </div>
      )}

      <h1>{boardData.name}</h1>
      <p>{boardData.description}</p>

      <div
        style={{
          display: "flex",
          flexDirection: "row",
          gap: "20px",
          overflowX: "auto",
          alignItems: "flex-start",
          minHeight: "200px",
        }}
      >
        <form
          onSubmit={handleAddColumn}
          style={{ minWidth: "250px", marginLeft: "20px" }}
        >
          <input
            type="text"
            placeholder="Enter column name..."
            value={newColumnName}
            onChange={(e) => setNewColumnName(e.target.value)}
            style={{ padding: "8px", width: "100%", marginBottom: "10px" }}
          />
          <button
            type="submit"
            style={{ width: "100%", padding: "8px", cursor: "pointer" }}
          >
            + Add Column
          </button>
        </form>
        {columns.length === 0 ? (
          <p>No columns found.</p>
        ) : (
          columns.map((column: any, index: number) => (
            <div 
              style={{ flexGrow: 1 }}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation(); 
                if (dragIssueId !== null && dragColumnId !== null) {
                  handleMoveIssue(column.id, 0);
                }
              }}
            >

              <div style={{ flexGrow: 1 }}>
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
              {column.issues?.map((issue: any, index: number) => (
                <div
                  key={issue.id}
                  draggable={true}
                  onDragStart={(e) => {
                    e.stopPropagation();
                    setDragIssueId(issue.id);
                    setDragColumnId(column.id);
                  }}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    e.stopPropagation(); 
                    
                    if (dragIssueId !== null && dragColumnId !== null) {
                      handleMoveIssue(column.id, index); 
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
                    opacity: dragIssueId === issue.id ? 0.5 : 1
                  }}
                >
                  {issue.title}
                </div>
              ))}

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
                      width: "100%", padding: "6px", backgroundColor: "transparent",
                      border: "1px dashed #666", color: "#aaa", borderRadius: "4px", cursor: "pointer"
                    }}
                  >
                    + Add a task
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};