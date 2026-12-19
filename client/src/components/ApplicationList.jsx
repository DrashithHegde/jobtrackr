import ApplicationCard from './ApplicationCard';
import styles from './ApplicationList.module.css';

export default function ApplicationList({ applications, onStatusChange, onDelete }) {
  return (
    <ul className={styles.list} aria-label="Applications">
      {applications.map((application) => (
        <li key={application._id}>
          <ApplicationCard
            application={application}
            onStatusChange={onStatusChange}
            onDelete={onDelete}
          />
        </li>
      ))}
    </ul>
  );
}
