import { useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";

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
    if(editColumnNameId===null)return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/projects/${projectId}/boards/${boardId}/columns/${editColumnNameId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name:editColumnName,
          }),
        });
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to edit column name");
      }
      console.log("Column name editted successfully");
      setColumns(columns.map((column: any) => {
        if(column.id===editColumnNameId){
          const newCol = {... column};
          newCol.name = editColumnName;
          return newCol;}
        else{return column}}));
      setEditColumnNameId(null);
    } catch (error: any) {
      setDisplayMessage(error.message || "Connection error: failed to change name");
    }
  }
  
  const handleEditWip = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if(editWipId===null)return;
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
        if(column.id===editWipId){
          const newCol = {... column};
          newCol.wipLimit = editWip;
          return newCol;}
        else{return column}}));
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
              key={column.id}
              draggable={true}
              onDragStart={() => handleDragStart(index)}
              onDragOver={handleDragEnd}
              onDrop={() => handleDrop(index)}
              style={{
                minWidth: "250px",
                backgroundColor: "#222",
                border: "1px solid #444",
                padding: "15px",
                borderRadius: "8px",
                cursor: "pointer",
                textAlign: "center",
                opacity: dragIndex === index ? 0.5 : 1,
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
                    style={{ marginRight: "10px" }}
                  />
                  <button type="submit">Save</button>
                </form>
              ) : editWipId === column.id ? (
                <form onSubmit={handleEditWip}>
                  <input
                    type="number"
                    placeholder="WIP limit"
                    required
                    value={editWip}
                    onChange={(e) => setEditWip(Number(e.target.value))}
                    style={{ marginRight: "10px", width: "70px" }}
                  />
                  <button type="submit">Save</button>
                </form>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <h3 style={{ margin: "0" }}>{column.name}</h3>
                    <button
                      onClick={() => {
                        setEditColumnNameId(column.id);
                        setEditColumnName(column.name);
                      }}
                      style={{ fontSize: "0.7rem", cursor: "pointer" }}
                    >
                      Edit Name
                    </button>
                  </div>

                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <p style={{ margin: "0", fontSize: "0.8rem", color: "#aaa" }}>
                      WIP: {column.wipLimit || "∞"}
                    </p>
                    <button
                      onClick={() => {
                        setEditWipId(column.id);
                        setEditWip(column.wipLimit || 10);
                      }}
                      style={{ fontSize: "0.7rem", cursor: "pointer" }}
                    >
                      Edit WIP
                    </button>
                  </div>
                </div>
              )}
              <p style={{ fontSize: "0.8rem", color: "#888" }}>Add tasks</p>
            </div>
          ))
        )}
      </div>
    </div>
  )
}