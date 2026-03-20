import React, { useEffect, useState } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import styles from "../styles/issueModal.module.css";


interface IssueModalProps {
  issue: any;
  members: any[];
  onClose: () => void;
  onSave: (issueId: number, updatedData: any) => void;
}

export const IssueModal: React.FC<IssueModalProps> = ({issue,members,onClose,onSave}) => {
  const [title, setTitle] = useState(issue?.title || "");
  const [description, setDescription] = useState(issue?.description || "");
  const [priority, setPriority] = useState(issue?.priority || "MEDIUM");
  const [type, setType] = useState(issue?.type || "STORY");
  const [assigneeId, setAssigneeId] = useState(issue?.assigneeId || issue?.assignee?.id || "",);
  const [comments, setComments] = useState<any[]>([]);
  const [newCommentText, setNewCommentText] = useState<string>("");
  const [editCommentText, setEditCommentText] = useState<string>("");
  const [editCommentId, setEditCommentId] = useState<number | null>(null);
  const [showSubtaskForm, setShowSubtaskForm] = useState(false);
  const [subtaskTitle, setSubtaskTitle] = useState("");
  const [subtaskType, setSubtaskType] = useState("TASK");
  const [subtasks, setSubtasks] = useState<any[]>(issue?.subtasks || []);
  const [dueDate, setDueDate] = useState<string>(issue?.dueDate ? new Date(issue.dueDate).toISOString().split('T')[0] : "");

  const handleAddSubtask = async (e?: React.MouseEvent | React.FormEvent) => {
    if (e) e.preventDefault();
    if (!subtaskTitle.trim()) return;
    try {
      const res = await fetchWithAuth(`http://localhost:5000/api/issues`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            boardId: issue.boardId,
            columnId: issue.columnId,
            type: subtaskType,
            title: subtaskTitle,
            priority: "MEDIUM",
            parentStoryId: issue.id
          })
        }
      );
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || "Failed to create subtask");
      }
      const newSubtask = await res.json();

      setSubtasks([...subtasks, newSubtask]);
      setSubtaskTitle("");
      setShowSubtaskForm(false);
    } catch (error) {
      console.error("Failed to create subtask:", error);
      alert("Error creating subtask. Check console.");
    }
  };


  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    onSave(issue.id, { title, description, priority, type, assigneeId, dueDate: dueDate ? new Date(dueDate).toISOString() : null });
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
            richText: editCommentText,
          }),
        },
      );

      if (!res.ok) throw new Error("Failed to edit comment");

      setComments(
        comments.map((c) =>
          c.id === commentId ? { ...c, rawText: editCommentText } : c,
        ),
      );
      setEditCommentId(null);
      setEditCommentText("");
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
    if (newCommentText === "") return;
    try {
      const res = await fetchWithAuth(
        `http://localhost:5000/api/issues/${issue.id}/comments`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            richText: newCommentText,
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
        <div className={styles.overlay}>
            <div className={styles.modal}>
 
                {/* Header */}
                <div className={styles.modalHeader}>
                    <h2 className={styles.modalTitle}>Edit Task</h2>
                    <button className={styles.closeBtn} type="button" onClick={onClose}>✕</button>
                </div>
 
                <form onSubmit={handleSubmit} className={styles.form}>
 
                    {/* Title */}
                    <div className={styles.field}>
                        <label className={styles.label}>Title</label>
                        <input className={styles.input} type="text" value={title}
                            onChange={(e) => setTitle(e.target.value)} required />
                    </div>
 
                    {/* Description */}
                    <div className={styles.field}>
                        <label className={styles.label}>Description</label>
                        <textarea className={`${styles.input} ${styles.textarea}`} value={description}
                            onChange={(e) => setDescription(e.target.value)} rows={4} />
                    </div>
 
                    {/* Priority + Type */}
                    <div className={styles.row}>
                        <div className={styles.field}>
                            <label className={styles.label}>Priority</label>
                            <select className={styles.select} value={priority} onChange={(e) => setPriority(e.target.value)}>
                                <option value="LOW">Low</option>
                                <option value="MEDIUM">Medium</option>
                                <option value="HIGH">High</option>
                                <option value="CRITICAL">Critical</option>
                            </select>
                        </div>
                        <div className={styles.field}>
                            <label className={styles.label}>Type</label>
                            <select className={styles.select} value={type} onChange={(e) => setType(e.target.value)}>
                                {issue.parentStoryId ? (
                                    <><option value="TASK">Task</option><option value="BUG">Bug</option></>
                                ) : (
                                    <option value="STORY">Story</option>
                                )}
                            </select>
                        </div>
                    </div>
 
                    {/* Assignee */}
                    <div className={styles.field}>
                        <label className={styles.label}>Assignee</label>
                        <select className={styles.select} value={assigneeId}
                            onChange={(e) => setAssigneeId(e.target.value ? Number(e.target.value) : "")}>
                            <option value="">Unassigned</option>
                            {members.map((member) => (
                                <option key={member.id} value={member.id}>{member.name} ({member.username})</option>
                            ))}
                        </select>
                    </div>
 
                    {/* Due date */}
                    <div className={styles.field}>
                        <label className={styles.label}>Due Date</label>
                        <input className={styles.input} type="date" value={dueDate}
                            onChange={(e) => setDueDate(e.target.value)} />
                    </div>
 
                    {/* Subtasks */}
                    {(!issue.parentStoryId && issue.type === "STORY") && (
                        <div className={styles.section}>
                            <h3 className={styles.sectionTitle}>Subtasks</h3>
 
                            <div className={styles.subtaskList}>
                                {subtasks.length === 0 ? (
                                    <p className={styles.emptyText}>No subtasks yet.</p>
                                ) : subtasks.map((st) => (
                                    <div key={st.id} className={styles.subtaskItem}>
                                        {/* dynamic bg — stays inline */}
                                        <span className={styles.subtaskBadge}
                                            style={{ backgroundColor: st.type === "BUG" ? "#ec4899" : "#3b82f6" }}>
                                            {st.type}
                                        </span>
                                        <span className={styles.subtaskTitle}>{st.title}</span>
                                    </div>
                                ))}
                            </div>
 
                            {showSubtaskForm ? (
                                <div className={styles.subtaskForm}>
                                    <div className={styles.subtaskInputRow}>
                                        <select className={styles.subtaskTypeSelect} value={subtaskType}
                                            onChange={(e) => setSubtaskType(e.target.value)}>
                                            <option value="TASK">Task</option>
                                            <option value="BUG">Bug</option>
                                        </select>
                                        <input className={styles.subtaskInput} type="text" value={subtaskTitle}
                                            onChange={(e) => setSubtaskTitle(e.target.value)}
                                            placeholder="What needs to be done?" autoFocus required />
                                    </div>
                                    <div className={styles.subtaskActions}>
                                        <button type="button" className={styles.btnGhost}
                                            onClick={() => setShowSubtaskForm(false)}>Cancel</button>
                                        <button type="button" className={styles.btnPrimary}
                                            onClick={handleAddSubtask}>Add Subtask</button>
                                    </div>
                                </div>
                            ) : (
                                <button type="button" className={styles.addSubtaskBtn}
                                    onClick={() => setShowSubtaskForm(true)}>
                                    + Add Subtask
                                </button>
                            )}
                        </div>
                    )}
 
                    {/* Comments */}
                    <div className={styles.section}>
                        <h3 className={styles.sectionTitle}>Comments</h3>
 
                        <div className={styles.commentList}>
                            {comments.length === 0 ? (
                                <p className={styles.emptyText}>No comments yet.</p>
                            ) : comments.map((comment: any) => (
                                <div key={comment.id} className={styles.comment}>
                                    <div className={styles.commentHeader}>
                                        <span className={styles.commentAuthor}>{comment.author?.name || "Unknown User"}</span>
                                        <div className={styles.commentActions}>
                                            <button type="button" className={styles.commentEditBtn}
                                                onClick={() => { setEditCommentId(comment.id); setEditCommentText(comment.rawText); }}>
                                                Edit
                                            </button>
                                            <button type="button" className={styles.commentDeleteBtn}
                                                onClick={() => handleDeleteComment(comment.id)}>
                                                Delete
                                            </button>
                                        </div>
                                    </div>
 
                                    {editCommentId === comment.id ? (
                                        <div className={styles.editCommentForm}>
                                            <textarea className={styles.editCommentTextarea} value={editCommentText}
                                                onChange={(e) => setEditCommentText(e.target.value)} />
                                            <div className={styles.editCommentActions}>
                                                <button type="button" className={styles.btnGhost}
                                                    onClick={() => setEditCommentId(null)}>Cancel</button>
                                                <button type="button" className={styles.btnPrimary}
                                                    onClick={() => handleEditComment(comment.id)}>Save</button>
                                            </div>
                                        </div>
                                    ) : (
                                        <p className={styles.commentText}>{comment.rawText}</p>
                                    )}
                                </div>
                            ))}
                        </div>
 
                        {/* New comment */}
                        <div className={styles.newComment}>
                            <textarea className={styles.newCommentTextarea} value={newCommentText}
                                onChange={(e) => setNewCommentText(e.target.value)}
                                placeholder="Add a comment... (use @ to mention someone)" />
                            <button type="button" onClick={handleAddComment}
                                disabled={!newCommentText.trim()}
                                /* dynamic bg/color — stays inline */
                                className={styles.postCommentBtn}
                                style={{
                                    backgroundColor: newCommentText.trim() ? "#6366f1" : "#444",
                                    color: newCommentText.trim() ? "#fff" : "#888",
                                    cursor: newCommentText.trim() ? "pointer" : "not-allowed",
                                }}>
                                Post Comment
                            </button>
                        </div>
                    </div>
 
                    {/* Footer */}
                    <div className={styles.footer}>
                        <button type="button" className={styles.btnGhost} onClick={onClose}>Cancel</button>
                        <button type="submit" className={styles.btnPrimary}>Save Changes</button>
                    </div>
                </form>
            </div>
        </div>
  );
};