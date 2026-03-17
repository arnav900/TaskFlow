import React, { useState } from "react";

interface IssueModalProps {
  issue: any;
  members: any[];
  onClose: () => void;
  onSave: (issueId: number, updatedData: any) => void;
}

export const IssueModal: React.FC<IssueModalProps> = ({ issue, members, onClose, onSave }) => {
  const [title, setTitle] = useState(issue?.title || "");
  const [description, setDescription] = useState(issue?.description || "");
  const [priority, setPriority] = useState(issue?.priority || "MEDIUM");
  const [type, setType] = useState(issue?.type || "STORY");
  const [assigneeId, setAssigneeId] = useState(issue?.assigneeId || issue?.assignee?.id || "");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave(issue.id, { title, description, priority, type, assigneeId });
  };

  return (
    <div style={{
      position: "fixed",
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: "rgba(0, 0, 0, 0.7)",
      display: "flex",
      justifyContent: "center",
      alignItems: "center",
      zIndex: 1000,
    }}>
      <div style={{
        backgroundColor: "#2b2d31",
        padding: "24px",
        borderRadius: "8px",
        width: "500px",
        maxWidth: "90%",
        color: "#e3e5e8",
        boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
        border: "1px solid #383a40"
      }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "20px" }}>
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Edit Task</h2>
          <button
            onClick={onClose}
            style={{ background: "none", border: "none", color: "#aaa", cursor: "pointer", fontSize: "1.2rem" }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <div>
            <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "#aaa", fontWeight: "bold" }}>Title</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{ width: "100%", padding: "10px", boxSizing: "border-box", backgroundColor: "#1e1f22", border: "1px solid #383a40", color: "white", borderRadius: "4px" }}
            />
          </div>

          <div>
            <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "#aaa", fontWeight: "bold" }}>Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              style={{ width: "100%", padding: "10px", boxSizing: "border-box", backgroundColor: "#1e1f22", border: "1px solid #383a40", color: "white", borderRadius: "4px", resize: "vertical" }}
            />
          </div>

          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "#aaa", fontWeight: "bold" }}>Priority</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{ width: "100%", padding: "10px", backgroundColor: "#1e1f22", border: "1px solid #383a40", color: "white", borderRadius: "4px", cursor: "pointer" }}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="URGENT">Urgent</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "#aaa", fontWeight: "bold" }}>Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{ width: "100%", padding: "10px", backgroundColor: "#1e1f22", border: "1px solid #383a40", color: "white", borderRadius: "4px", cursor: "pointer" }}
              >
                <option value="STORY">Story</option>
                <option value="BUG">Bug</option>
                <option value="TASK">Task</option>
              </select>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <label style={{ display: "block", marginBottom: "6px", fontSize: "0.85rem", color: "#aaa", fontWeight: "bold" }}>Assignee</label>
            <select
              value={assigneeId}
              onChange={(e) => setAssigneeId(e.target.value ? Number(e.target.value) : "")}
              style={{ width: "100%", padding: "10px", backgroundColor: "#1e1f22", border: "1px solid #383a40", color: "white", borderRadius: "4px", cursor: "pointer" }}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "12px", marginTop: "16px" }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: "8px 16px", backgroundColor: "transparent", border: "none", color: "#aaa", borderRadius: "4px", cursor: "pointer" }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{ padding: "8px 24px", backgroundColor: "#5865f2", border: "none", color: "white", borderRadius: "4px", cursor: "pointer", fontWeight: "bold" }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};