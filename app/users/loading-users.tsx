import styles from "./directory.module.css";

export function LoadingUsers() {
  return (
    <div className={styles.directory}>
      <p role="status">Loading users…</p>
      <div aria-hidden="true" className={styles.placeholders}>
        {Array.from({ length: 5 }, (_, index) => <div key={index} />)}
      </div>
    </div>
  );
}
