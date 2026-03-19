import React, { useEffect, useRef, useState } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";

interface IssueModalProps {
  issue: any;
  members: any[];
  onClose: () => void;
  onSave: (issueId: number, updatedData: any) => void;
}

type Member = {
  id: number;
  name: string;
  username: string;
};

type CommentItem = {
  id: number;
  rawText: string;
  richText?: string;
  author?: { id: number; name: string };
};

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function buildRichTextFromRaw(rawText: string): string {
  let formatted = escapeHtml(rawText.replace(/\r\n/g, "\n"));

  // Keep parser intentionally simple: only bold, italics and underline.
  formatted = formatted.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  formatted = formatted.replace(/\*(.+?)\*/g, "<em>$1</em>");
  formatted = formatted.replace(/__(.+?)__/g, "<u>$1</u>");

  return formatted.replace(/\n/g, "<br />");
}

export const IssueModal: React.FC<IssueModalProps> = ({
  issue,
  members,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState(issue?.title || "");
  const [description, setDescription] = useState(issue?.description || "");
  const [priority, setPriority] = useState(issue?.priority || "MEDIUM");
  const [type, setType] = useState(issue?.type || "STORY");
  const [assigneeId, setAssigneeId] = useState(
    issue?.assigneeId || issue?.assignee?.id || "",
  );
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [newCommentText, setNewCommentText] = useState<string>("");
  const [editCommentText, setEditCommentText] = useState<string>("");
  const [editCommentId, setEditCommentId] = useState<number | null>(null);
  const [newMentionQuery, setNewMentionQuery] = useState<string | null>(null);
  const [editMentionQuery, setEditMentionQuery] = useState<string | null>(null);
  const newCommentRef = useRef<HTMLTextAreaElement | null>(null);
  const editCommentRef = useRef<HTMLTextAreaElement | null>(null);

  const typedMembers = members as Member[];

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave(issue.id, { title, description, priority, type, assigneeId });
  };

  const handleEditComment = async (commentId: number) => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments/${commentId}`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            rawText: editCommentText,
            richText: buildRichTextFromRaw(editCommentText),
          }),
        },
      );

      if (!res.ok) throw new Error("Failed to edit comment");

      const jsonRes = await res.json();

      setComments(
        comments.map((c) =>
          c.id === commentId ? { ...c, ...jsonRes.comment } : c,
        ),
      );
      setEditCommentId(null);
      setEditCommentText("");
      setEditMentionQuery(null);
    } catch (error) {
      console.error("Edit failed:", error);
    }
  };

  const handleDeleteComment = async (commentId: any) => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments/${commentId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        },
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to delete comment");
      }
      setComments(comments.filter((col) => col.id !== commentId));
    } catch (error) {
      console.error("failed to delete comment:", error);
    }
  };

  const handleAddComment = async () => {
    if (newCommentText.trim() === "") return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            richText: buildRichTextFromRaw(newCommentText),
            rawText: newCommentText,
          }),
        },
      );

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to add comment");
      }

      const jsonRes = await res.json();

      const newComment = {
        ...jsonRes.comment,
        author: { id: jsonRes.comment.authorId, name: "You" },
      };

      setComments([...comments, newComment]);
      setNewCommentText("");
      setNewMentionQuery(null);
    } catch (error) {
      console.error("failed to add a new comment:", error);
    }
  };

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await fetchWithAuth(
          `http://localhost:5000/api/issues/${issue.id}/comments`,
        );
        if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to fetch comments");
        }
        const jsonRes = await res.json();

        setComments(jsonRes.comments);
      } catch (error) {
        console.error("Error fetching comments:", error);
      }
    };
    fetchComments();
  }, [issue.id]);

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        backgroundColor: "rgba(0, 0, 0, 0.7)",
        display: "flex",
        justifyContent: "center",
        alignItems: "center",
        zIndex: 1000,
      }}
    >
      <div
        style={{
          backgroundColor: "#2b2d31",
          padding: "24px",
          borderRadius: "8px",
          width: "500px",
          maxWidth: "90%",
          color: "#e3e5e8",
          boxShadow: "0 8px 24px rgba(0,0,0,0.5)",
          border: "1px solid #383a40",
          maxHeight: "90vh",
          overflowY: "auto",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            marginBottom: "20px",
          }}
        >
          <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Edit Task</h2>
          <button
            type="button"
            onClick={onClose}
            style={{
              background: "none",
              border: "none",
              color: "#aaa",
              cursor: "pointer",
              fontSize: "1.2rem",
            }}
          >
            ✕
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "16px" }}
        >
          <div>
            <label
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "0.85rem",
                color: "#aaa",
                fontWeight: "bold",
              }}
            >
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              style={{
                width: "100%",
                padding: "10px",
                boxSizing: "border-box",
                backgroundColor: "#1e1f22",
                border: "1px solid #383a40",
                color: "white",
                borderRadius: "4px",
              }}
            />
          </div>

          <div>
            <label
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "0.85rem",
                color: "#aaa",
                fontWeight: "bold",
              }}
            >
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              style={{
                width: "100%",
                padding: "10px",
                boxSizing: "border-box",
                backgroundColor: "#1e1f22",
                border: "1px solid #383a40",
                color: "white",
                borderRadius: "4px",
                resize: "vertical",
              }}
            />
          </div>

          <div style={{ display: "flex", gap: "16px" }}>
            <div style={{ flex: 1 }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontSize: "0.85rem",
                  color: "#aaa",
                  fontWeight: "bold",
                }}
              >
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  backgroundColor: "#1e1f22",
                  border: "1px solid #383a40",
                  color: "white",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div style={{ flex: 1 }}>
              <label
                style={{
                  display: "block",
                  marginBottom: "6px",
                  fontSize: "0.85rem",
                  color: "#aaa",
                  fontWeight: "bold",
                }}
              >
                Type
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value)}
                style={{
                  width: "100%",
                  padding: "10px",
                  backgroundColor: "#1e1f22",
                  border: "1px solid #383a40",
                  color: "white",
                  borderRadius: "4px",
                  cursor: "pointer",
                }}
              >
                <option value="STORY">Story</option>
                <option value="BUG">Bug</option>
                <option value="TASK">Task</option>
              </select>
            </div>
          </div>

          <div style={{ flex: 1 }}>
            <label
              style={{
                display: "block",
                marginBottom: "6px",
                fontSize: "0.85rem",
                color: "#aaa",
                fontWeight: "bold",
              }}
            >
              Assignee
            </label>
            <select
              value={assigneeId}
              onChange={(e) =>
                setAssigneeId(e.target.value ? Number(e.target.value) : "")
              }
              style={{
                width: "100%",
                padding: "10px",
                backgroundColor: "#1e1f22",
                border: "1px solid #383a40",
                color: "white",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              <option value="">Unassigned</option>
              {typedMembers.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.username})
                </option>
              ))}
            </select>
          </div>

          <div
            style={{
              marginTop: "24px",
              borderTop: "1px solid rgba(255,255,255,0.1)",
              paddingTop: "16px",
            }}
          >
            <h3
              style={{ fontSize: "1rem", color: "#fff", marginBottom: "12px" }}
            >
              Comments
            </h3>

            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "12px",
                marginBottom: "16px",
              }}
            >
              {comments.length === 0 ? (
                <p
                  style={{
                    color: "#666",
                    fontSize: "0.85rem",
                    fontStyle: "italic",
                  }}
                >
                  No comments yet.
                </p>
              ) : (
                comments.map((comment) => (
                  <div
                    key={comment.id}
                    style={{
                      backgroundColor: "#1e1f22",
                      padding: "10px 14px",
                      borderRadius: "6px",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        marginBottom: "6px",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 600,
                          fontSize: "0.85rem",
                          color: "#ccc",
                        }}
                      >
                        {comment.author?.name || "Unknown User"}
                      </span>

                      {
                        <div style={{ display: "flex", gap: "10px" }}>
                          <button
                            type="button"
                            onClick={() => {
                              setEditCommentId(comment.id);
                              setEditCommentText(comment.rawText);
                              setEditMentionQuery(null);
                            }}
                            style={{
                              background: "none",
                              border: "none",
                              color: "#888",
                              cursor: "pointer",
                              fontSize: "0.75rem",
                              padding: 0,
                            }}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteComment(comment.id)}
                            style={{
                              background: "none",
                              border: "none",
                              color: "#cc4444",
                              cursor: "pointer",
                              fontSize: "0.75rem",
                              padding: 0,
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      }
                    </div>

                    {editCommentId === comment.id ? (
                      <div
                        style={{
                          display: "flex",
                          flexDirection: "column",
                          gap: "8px",
                        }}
                      >
                        <textarea
                          ref={editCommentRef}
                          value={editCommentText}
                          onChange={(e) => {
                            const text = e.target.value;
                            setEditCommentText(text);
                          }}
                          style={{
                            width: "100%",
                            backgroundColor: "#111216",
                            color: "white",
                            padding: "8px",
                            borderRadius: "4px",
                          }}
                        />
                        <div
                          style={{
                            display: "flex",
                            gap: "8px",
                            justifyContent: "flex-end",
                          }}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditCommentId(null);
                              setEditMentionQuery(null);
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={() => handleEditComment(comment.id)}
                          >
                            Save
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div
                        style={{ margin: 0, fontSize: "0.9rem", color: "#eee" }}
                        dangerouslySetInnerHTML={{
                          __html:
                            comment.richText ||
                            buildRichTextFromRaw(comment.rawText),
                        }}
                      />
                    )}
                  </div>
                ))
              )}
            </div>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "8px" }}
            >
              <textarea
                ref={newCommentRef}
                value={newCommentText}
                onChange={(e) => {
                  const text = e.target.value;
                  setNewCommentText(text);
                }}
                placeholder="Add a comment... (use @ to mention someone)"
                style={{
                  width: "100%",
                  padding: "10px",
                  borderRadius: "6px",
                  backgroundColor: "#111216",
                  border: "1px solid rgba(255,255,255,0.2)",
                  color: "#fff",
                  resize: "vertical",
                  minHeight: "60px",
                  boxSizing: "border-box",
                  fontFamily: "inherit",
                }}
              />
              <button
                type="button"
                onClick={handleAddComment}
                disabled={!newCommentText.trim()}
                style={{
                  alignSelf: "flex-end",
                  padding: "6px 14px",
                  backgroundColor: newCommentText.trim() ? "#6366f1" : "#444",
                  color: newCommentText.trim() ? "#fff" : "#888",
                  border: "none",
                  borderRadius: "5px",
                  cursor: newCommentText.trim() ? "pointer" : "not-allowed",
                  fontWeight: 500,
                }}
              >
                Post Comment
              </button>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: "12px",
              marginTop: "16px",
            }}
          >
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: "8px 16px",
                backgroundColor: "transparent",
                border: "none",
                color: "#aaa",
                borderRadius: "4px",
                cursor: "pointer",
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              style={{
                padding: "8px 24px",
                backgroundColor: "#5865f2",
                border: "none",
                color: "white",
                borderRadius: "4px",
                cursor: "pointer",
                fontWeight: "bold",
              }}
            >
              Save Changes
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
