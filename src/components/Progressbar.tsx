import styles from "./Progressbar.module.css";

interface ProgressbarProps {
  value: number;
  max: number;
}

export default function Progressbar({ value, max }: ProgressbarProps) {
  return (
    <div className={styles.container}>
      <progress
        className={styles.progressbar}
        aria-label="Collection progress"
        value={value}
        max={max || 1}
      />
      {!!max && (
        <span>
          <strong>{value}</strong> / {max} collected
        </span>
      )}
    </div>
  );
}
