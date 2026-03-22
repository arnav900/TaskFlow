import React, { useEffect, useRef, useState } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import styles from "../styles/issueModal.module.css";

interface IssueEntity {
  id: number;
  title: string;
  description?: string | null;
  priority?: string;
  type: string;
  dueDate?: string | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  resolvedAt?: string | null;
  closedAt?: string | null;
  assigneeId?: number | string | null;
  assignee?: { id?: number; name?: string; username?: string } | null;
  [key: string]: unknown;
}

interface IssueUpdatePayload {
  title: string;
  description: string;
  priority: string;
  type: string;
  assigneeId: number | string | null;
  dueDate: string | null;
  [key: string]: unknown;
}

interface IssueModalProps {
  issue: IssueEntity;
  members: Member[];
  canManageTasks: boolean;
  onClose: () => void;
  onSave: (issueId: number | null, updatedData: IssueUpdatePayload) => void;
  onDelete: () => void;
}

interface ActivityTimelineEvent {
  id: string;
  action: string;
  user: { id: number; name: string; username?: string };
  createdAt: string;
  details: {
    oldValue?: string;
    newValue?: string;
  };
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
  parentCommentId?: number | null;
};

interface ApiError {
  message?: string;
}

interface CommentPayload {
  id: number;
  rawText: string;
  richText?: string;
  authorId?: number;
  author?: { id: number; name: string };
  parentCommentId?: number | null;
}

interface CommentsResponse {
  comments: CommentItem[];
}

interface CommentMutationResponse {
  comment: CommentPayload;
}

interface ActivityResponse {
  timeline: ActivityTimelineEvent[];
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function buildRichTextFromRaw(rawText: string): string {
  if (!rawText) return "";

  let formatted = escapeHtml(rawText.replace(/\r\n/g, "\n"));
  const codeBlocks: string[] = [];

  // MULTI-LINE CODE BLOCKS
  formatted = formatted.replace(/```([\s\S]+?)```/g, (_match, code) => {
    codeBlocks.push(`<pre class="code-block"><code>${code}</code></pre>`);
    return `@@@CODE_${codeBlocks.length - 1}@@@`; // <-- Changed placeholder
  });

  // INLINE CODE
  formatted = formatted.replace(/`([^`]+)`/g, (_match, code) => {
    codeBlocks.push(`<code class="inline-code">${code}</code>`);
    return `@@@CODE_${codeBlocks.length - 1}@@@`; // <-- Changed placeholder
  });

  // LINKS
  formatted = formatted.replace(
    /\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, 
    '<a href="$2" target="_blank" rel="noopener noreferrer" class="text-link">$1</a>'
  );

  // UNORDERED LISTS
  formatted = formatted.replace(/(?:^|\n)([-*]\s+.*(?:\n[-*]\s+.*)*)/g, (match) => {
    const listItems = match.trim().split('\n').map(line => `<li>${line.replace(/^[-*]\s+/, '')}</li>`).join('');
    return `\n<ul>${listItems}</ul>\n`;
  });

  // ORDERED LISTS
  formatted = formatted.replace(/(?:^|\n)(\d+\.\s+.*(?:\n\d+\.\s+.*)*)/g, (match) => {
    const listItems = match.trim().split('\n').map(line => `<li>${line.replace(/^\d+\.\s+/, '')}</li>`).join('');
    return `\n<ol>${listItems}</ol>\n`;
  });

  // BASIC FORMATTING
  formatted = formatted.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  formatted = formatted.replace(/\*([^\n*]+?)\*/g, "<em>$1</em>");
  formatted = formatted.replace(/__(.+?)__/g, "<u>$1</u>");

  // NEWLINES
  formatted = formatted.replace(/\n/g, "<br />");

  // CLEANUP
  formatted = formatted.replace(/<br \/><ul>/g, "<ul>");
  formatted = formatted.replace(/<\/ul><br \/>/g, "</ul>");
  formatted = formatted.replace(/<br \/><ol>/g, "<ol>");
  formatted = formatted.replace(/<\/ol><br \/>/g, "</ol>");

  // RESTORE CODE BLOCKS
  formatted = formatted.replace(/@@@CODE_(\d+)@@@/g, (_match, index) => { 
    return codeBlocks[Number(index)] || "";
  });

  return formatted;
}

function formatTimestamp(timestamp?: string | null): string {
  if (!timestamp) return "Not set";
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Not set";
  return date.toLocaleString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export const IssueModal: React.FC<IssueModalProps> = ({
  issue,
  members,
  canManageTasks,
  onClose,
  onSave,
  onDelete,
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
  const newCommentRef = useRef<HTMLTextAreaElement | null>(null);
  const editCommentRef = useRef<HTMLTextAreaElement | null>(null);
  const [dueDate, setDueDate] = useState<string>(
    issue?.dueDate ? new Date(issue.dueDate).toISOString().split("T")[0] : "",
  );
  const [activeTab, setActiveTab] = useState<"comments" | "history">(
    "comments",
  );
  const [timelineEvents, setTimelineEvents] = useState<ActivityTimelineEvent[]>(
    [],
  );
  const [isLoadingTimeline, setIsLoadingTimeline] = useState<boolean>(false);
  const [parentCommentId, setParentCommentId] = useState<number | null>(null);
  const [newReplyText, setNewReplyText] = useState<string>("");

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canManageTasks) return;
    onSave(issue.id, {
      title,
      description,
      priority,
      type,
      assigneeId: assigneeId === "" ? null : assigneeId,
      dueDate: dueDate ? new Date(dueDate).toISOString() : null,
    });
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
      const jsonRes = (await res.json()) as CommentMutationResponse;
      setComments(
        comments.map((c) =>
          c.id === commentId ? { ...c, ...jsonRes.comment } : c,
        ),
      );
      setEditCommentId(null);
      setEditCommentText("");
    } catch (error) {
      console.error("Edit failed:", error);
    }
  };

  const handleDeleteComment = async (commentId: number) => {
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments/${commentId}`,
        {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
        },
      );
      if (!res.ok) {
        const e = (await res.json()) as ApiError;
        throw new Error(e.message || "Failed to delete comment");
      }
      setComments(comments.filter((c) => c.id !== commentId));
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
        const e = (await res.json()) as ApiError;
        throw new Error(e.message || "Failed to add comment");
      }
      const jsonRes = (await res.json()) as CommentMutationResponse;
      setComments([
        ...comments,
        {
          ...jsonRes.comment,
          author: { id: jsonRes.comment.authorId ?? 0, name: "You" },
        },
      ]);
      setNewCommentText("");
    } catch (error) {
      console.error("failed to add a new comment:", error);
    }
  };

  const handleAddReply = async () => {
    if (newReplyText.trim() === "") return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            richText: buildRichTextFromRaw(newReplyText),
            rawText: newReplyText,
            parentCommentId: parentCommentId,
          }),
        },
      );
      if (!res.ok) {
        const e = (await res.json()) as ApiError;
        throw new Error(e.message || "Failed to reply to comment");
      }
      const jsonRes = (await res.json()) as CommentMutationResponse;
      setComments([
        ...comments,
        {
          ...jsonRes.comment,
          author: { id: jsonRes.comment.authorId ?? 0, name: "You" },
        },
      ]);
      setNewReplyText("");
      setParentCommentId(null);
    } catch (error) {
      console.error("failed to add reply:", error);
    }
  };

  useEffect(() => {
    const fetchComments = async () => {
      try {
        const res = await fetchWithAuth(
          `http://localhost:5000/api/issues/${issue.id}/comments`,
        );
        if (!res.ok) {
          const e = (await res.json()) as ApiError;
          throw new Error(e.message || "Failed to fetch comments");
        }
        const jsonRes = (await res.json()) as CommentsResponse;
        setComments(jsonRes.comments);
      } catch (error) {
        console.error("Error fetching comments:", error);
      }
    };
    fetchComments();
  }, [issue.id]);

  useEffect(() => {
    if (activeTab === "history" && timelineEvents.length === 0) {
      const fetchTimeline = async () => {
        setIsLoadingTimeline(true);
        try {
          const res = await fetchWithAuth(
            `http://localhost:5000/api/issues/${issue.id}/activity`,
          );
          const data = (await res.json()) as ActivityResponse;
          if (res.ok) {
            setTimelineEvents(data.timeline);
          }
        } catch (error) {
          console.log("Error fetching timeline:", error);
        } finally {
          setIsLoadingTimeline(false);
        }
      };

      fetchTimeline();
    }
  }, [activeTab, issue.id, timelineEvents.length]);

  const renderComments = (
    parentId: number | null = null,
    depth: number = 0,
  ) => {
    const threadComments = comments.filter((c) =>
      parentId === null ? !c.parentCommentId : c.parentCommentId === parentId,
    );

    const visualDepth = Math.min(depth, 3);

    return threadComments.map((comment) => (
      <div
        key={comment.id}
        style={{
          marginLeft: visualDepth > 0 ? "24px" : "0",
          paddingLeft: visualDepth > 0 ? "16px" : "0",
          borderLeft: visualDepth > 0 ? "2px solid #383a40" : "none",
          marginTop: visualDepth > 0 ? "12px" : "0",
        }}
      >
        <div className={styles.comment}>
          <div className={styles.commentHeader}>
            <span className={styles.commentAuthor}>
              {comment.author?.name || "Unknown User"}
            </span>
            <div className={styles.commentActions}>
              {canManageTasks && (
                <>
                  <button
                    type="button"
                    className={styles.commentEditBtn}
                    onClick={() => {
                      setParentCommentId(comment.id);
                      setNewReplyText("");
                    }}
                  >
                    Reply
                  </button>
                  <button
                    type="button"
                    className={styles.commentEditBtn}
                    onClick={() => {
                      setEditCommentId(comment.id);
                      setEditCommentText(comment.rawText);
                    }}
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    className={styles.commentDeleteBtn}
                    onClick={() => handleDeleteComment(comment.id)}
                  >
                    Delete
                  </button>
                </>
              )}
            </div>
          </div>

          {editCommentId === comment.id ? (
            <div className={styles.editCommentForm}>
              <textarea
                ref={editCommentRef}
                className={styles.editCommentTextarea}
                value={editCommentText}
                onChange={(e) => setEditCommentText(e.target.value)}
              />
              <div className={styles.editCommentActions}>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => setEditCommentId(null)}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  className={styles.btnPrimary}
                  onClick={() => handleEditComment(comment.id)}
                >
                  Save
                </button>
              </div>
            </div>
          ) : (
            <div
              className={styles.commentText}
              dangerouslySetInnerHTML={{
                __html:
                  comment.richText || buildRichTextFromRaw(comment.rawText),
              }}
            />
          )}

          {canManageTasks && parentCommentId === comment.id && (
            <div style={{ marginTop: "12px" }}>
              <textarea
                className={styles.newCommentTextarea}
                value={newReplyText}
                onChange={(e) => setNewReplyText(e.target.value)}
                placeholder={`Reply to ${comment.author?.name || "user"}...`}
                autoFocus
                style={{ minHeight: "60px" }}
              />
              <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                <button
                  type="button"
                  className={styles.postCommentBtn}
                  onClick={handleAddReply}
                  disabled={!newReplyText.trim()}
                  style={{
                    backgroundColor: newReplyText.trim() ? "#6366f1" : "#444",
                    color: newReplyText.trim() ? "#fff" : "#888",
                    cursor: newReplyText.trim() ? "pointer" : "not-allowed",
                    padding: "6px 12px",
                  }}
                >
                  Post Reply
                </button>
                <button
                  type="button"
                  className={styles.btnGhost}
                  onClick={() => {
                    setParentCommentId(null);
                    setNewReplyText("");
                  }}
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
        {renderComments(comment.id, depth + 1)}
      </div>
    ));
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal}>
        {/* Header */}
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>
            {canManageTasks ? "Edit Task" : "Task Details"}
          </h2>
          <button className={styles.closeBtn} type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className={styles.form}>
          {/* Title */}
          <div className={styles.field}>
            <label className={styles.label}>Title</label>
            <input
              className={styles.input}
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              disabled={!canManageTasks}
            />
          </div>

          {/* Description */}
          <div className={styles.field}>
            <label className={styles.label}>Description</label>
            <textarea
              className={`${styles.input} ${styles.textarea}`}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={4}
              disabled={!canManageTasks}
            />
          </div>

          {/* Priority + Type */}
          <div className={styles.row}>
            <div className={styles.field}>
              <label className={styles.label}>Priority</label>
              <select
                className={styles.select}
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
                disabled={!canManageTasks}
              >
                <option value="LOW">Low</option>
                <option value="MEDIUM">Medium</option>
                <option value="HIGH">High</option>
                <option value="CRITICAL">Critical</option>
              </select>
            </div>
            <div className={styles.field}>
              <label className={styles.label}>Type</label>
              <select
                className={styles.select}
                value={type}
                onChange={(e) => setType(e.target.value)}
                disabled={!canManageTasks}
              >
                {issue.type === "STORY" ? (
                  <option value="STORY">Story</option>
                ) : (
                  <>
                    <option value="TASK">Task</option>
                    <option value="BUG">Bug</option>
                  </>
                )}
              </select>
            </div>
          </div>

          {/* Assignee */}
          <div className={styles.field}>
            <label className={styles.label}>Assignee</label>
            <select
              className={styles.select}
              value={assigneeId}
              onChange={(e) =>
                setAssigneeId(e.target.value ? Number(e.target.value) : "")
              }
              disabled={!canManageTasks}
            >
              <option value="">Unassigned</option>
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name} ({member.username})
                </option>
              ))}
            </select>
          </div>

          {/* Due date */}
          <div className={styles.field}>
            <label className={styles.label}>Due Date</label>
            <input
              className={styles.input}
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              disabled={!canManageTasks}
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Timestamps</h3>
            <div className={styles.timestampsGrid}>
              <div className={styles.timestampItem}>
                <span className={styles.timestampLabel}>Created</span>
                <span className={styles.timestampValue}>
                  {formatTimestamp(issue.createdAt)}
                </span>
              </div>
              <div className={styles.timestampItem}>
                <span className={styles.timestampLabel}>Updated</span>
                <span className={styles.timestampValue}>
                  {formatTimestamp(issue.updatedAt)}
                </span>
              </div>
              <div className={styles.timestampItem}>
                <span className={styles.timestampLabel}>Resolved</span>
                <span className={styles.timestampValue}>
                  {formatTimestamp(issue.resolvedAt)}
                </span>
              </div>
              <div className={styles.timestampItem}>
                <span className={styles.timestampLabel}>Closed</span>
                <span className={styles.timestampValue}>
                  {formatTimestamp(issue.closedAt)}
                </span>
              </div>
            </div>
          </div>

          {/* --- ACTIVITY & COMMENTS SECTION --- */}
          <div className={styles.section}>
            {/* The Tabs */}
            <div className={styles.tabsContainer}>
              <button
                onClick={() => setActiveTab("comments")}
                type="button"
                className={`${styles.tabBtn} ${activeTab === "comments" ? styles.tabBtnActive : ""}`}
              >
                Comments
              </button>
              <button
                onClick={() => setActiveTab("history")}
                type="button"
                className={`${styles.tabBtn} ${activeTab === "history" ? styles.tabBtnActive : ""}`}
              >
                History
              </button>
            </div>
            {activeTab === "comments" ? (
              <div>
                {/* Comments */}
                <div className={styles.section}>
                  <h3 className={styles.sectionTitle}>Comments</h3>
                  <div className={styles.commentList}>
                    {comments.length === 0 ? (
                      <p className={styles.emptyText}>No comments yet.</p>
                    ) : (
                      renderComments(null)
                    )}
                  </div>
                </div>

                {/* New comment */}
                {canManageTasks && (
                  <div className={styles.newComment}>
                    <textarea
                      ref={newCommentRef}
                      className={styles.newCommentTextarea}
                      value={newCommentText}
                      onChange={(e) => setNewCommentText(e.target.value)}
                      placeholder="Add a comment... (use @ to mention someone)"
                    />
                    <button
                      type="button"
                      onClick={handleAddComment}
                      disabled={!newCommentText.trim()}
                      className={styles.postCommentBtn}
                      /* dynamic bg/color/cursor — stays inline */
                      style={{
                        backgroundColor: newCommentText.trim()
                          ? "#6366f1"
                          : "#444",
                        color: newCommentText.trim() ? "#fff" : "#888",
                        cursor: newCommentText.trim()
                          ? "pointer"
                          : "not-allowed",
                      }}
                    >
                      Post Comment
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className={styles.historyContainer}>
                {isLoadingTimeline ? (
                  <div className={styles.emptyText}>Loading activity...</div>
                ) : timelineEvents.length === 0 ? (
                  <div className={styles.emptyText}>
                    No activity recorded yet.
                  </div>
                ) : (
                  timelineEvents.map((event) => (
                    <div key={event.id} className={styles.timelineEvent}>
                      {/* Timeline Avatar */}
                      <div>
                        <div
                          className={`${styles.timelineAvatar} ${styles.timelineAvatarAudit}`}
                        >
                          {event.user.name.charAt(0).toUpperCase()}
                        </div>
                      </div>

                      {/* Event Details */}
                      <div className={styles.timelineContent}>
                        <div className={styles.timelineText}>
                          <span className={styles.timelineUser}>
                            {event.user.name}
                          </span>

                          <span className={styles.timelineActionText}>
                            {/* Replaces underscores with spaces, e.g., ISSUE_MOVED -> issue moved */}
                            {event.action.replace(/_/g, " ").toLowerCase()}
                          </span>

                          {/* Only show the 'from X to Y' if there are actually values to show */}
                          {event.details.oldValue && event.details.newValue && (
                            <>
                              <span className={styles.timelineActionText}>
                                from
                              </span>
                              <span className={styles.timelineHighlight}>
                                '{event.details.oldValue}'
                              </span>
                              <span className={styles.timelineActionText}>
                                to
                              </span>
                              <span className={styles.timelineHighlight}>
                                '{event.details.newValue}'
                              </span>
                            </>
                          )}
                        </div>

                        {/* Timestamp */}
                        <div className={styles.timelineDate}>
                          {new Date(event.createdAt).toLocaleString(undefined, {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>

          {/* Footer */}
          <div
            className={styles.footer}
            style={{
              display: "flex",
              justifyContent: canManageTasks ? "space-between" : "flex-end",
              width: "100%",
            }}
          >
            {/* Left side: Delete Button */}
            {canManageTasks && (
              <button
                type="button"
                onClick={onDelete}
                style={{
                  backgroundColor: "transparent",
                  color: "#f23f42",
                  border: "1px solid rgba(242, 63, 66, 0.5)",
                  padding: "8px 16px",
                  borderRadius: "4px",
                  cursor: "pointer",
                  fontWeight: "500",
                  transition: "all 0.2s",
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor =
                    "rgba(242, 63, 66, 0.1)";
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = "transparent";
                }}
              >
                Delete Issue
              </button>
            )}

            {/* Right side: Cancel & Save */}
            <div style={{ display: "flex", gap: "8px" }}>
              <button
                type="button"
                className={styles.btnGhost}
                onClick={onClose}
              >
                {canManageTasks ? "Cancel" : "Close"}
              </button>
              {canManageTasks && (
                <button type="submit" className={styles.btnPrimary}>
                  Save Changes
                </button>
              )}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
