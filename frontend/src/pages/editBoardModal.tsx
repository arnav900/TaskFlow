import React, { useState } from "react";
import styles from "../styles/issueModal.module.css"; 

type Column = { id: number; name: string }; 

interface EditBoardModalProps {
  boardId: number;
  initialName: string;
  columns: Column[];
  initialResolvedStatus: string | null;
  initialClosedStatus: string | null;
  onClose: () => void;
  onSave: (payload: { name: string; resolvedStatus: string | null; closedStatus: string | null }) => void;
}

export const EditBoardModal: React.FC<EditBoardModalProps> = ({
  initialName,
  columns,
  initialResolvedStatus,
  initialClosedStatus,
  onClose,
  onSave,
}) => {
  const [name, setName] = useState(initialName);
  const [resolvedStatus, setResolvedStatus] = useState(initialResolvedStatus || "");
  const [closedStatus, setClosedStatus] = useState(initialClosedStatus || "");

  const handleSubmit = () => {
    console.log("Save button clicked! Sending data...");
    onSave({
      name,
      resolvedStatus: resolvedStatus === "" ? null : resolvedStatus,
      closedStatus: closedStatus === "" ? null : closedStatus,
    });
  };

  return (
    <div className={styles.overlay}>
      <div className={styles.modal} style={{ maxWidth: "500px" }}>
        <div className={styles.modalHeader}>
          <h2 className={styles.modalTitle}>Edit Board Settings</h2>
          <button className={styles.closeBtn} type="button" onClick={onClose}>✕</button>
        </div>

        <form className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>Board Name</label>
            <input
              className={styles.input}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div className={styles.section}>
            <h3 className={styles.sectionTitle}>Workflow Automations</h3>
            <p style={{ fontSize: "0.8rem", color: "#aaa", marginBottom: "12px" }}>
              Mark issues as Resolved or Closed when moved to these columns.
            </p>

            <div className={styles.field}>
              <label className={styles.label}>Resolved Column</label>
              <select
                className={styles.select}
                value={resolvedStatus}
                onChange={(e) => setResolvedStatus(e.target.value)}
              >
                <option value="">-- None --</option>
                {columns.map((col) => (
                  <option key={col.id} value={col.name}>{col.name}</option> 
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label className={styles.label}>Closed Column</label>
              <select
                className={styles.select}
                value={closedStatus}
                onChange={(e) => setClosedStatus(e.target.value)}
              >
                <option value="">-- None --</option>
                {columns.map((col) => (
                  <option key={col.id} value={col.name}>{col.name}</option> 
                ))}
              </select>
            </div>
          </div>

          <div className={styles.footer} style={{ display: "flex", justifyContent: "flex-end", gap: "8px" }}>
            <button type="button" className={styles.btnGhost} onClick={onClose}>Cancel</button>
            <button 
              type="button" 
              className={styles.btnPrimary} 
              onClick={handleSubmit} 
            >
              Save Settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};