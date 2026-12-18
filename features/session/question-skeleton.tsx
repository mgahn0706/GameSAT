import styles from './question-skeleton.module.css';

export function QuestionSkeleton() {
  return (
    <div className={styles.sheet} role="status" aria-label="문제 불러오는 중">
      <div className={styles.paper} aria-hidden="true">
        <div className={styles.prompt} />
        <div className={styles.diagram} />
        <div className={styles.choices}>
          {[1, 2, 3, 4, 5].map(n => <span key={n} />)}
        </div>
      </div>
    </div>
  );
}

export function RateSkeleton() {
  return <span className={styles.rate} role="status" aria-label="오답률 불러오는 중" />;
}
