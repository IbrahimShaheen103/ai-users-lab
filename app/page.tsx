import Link from "next/link";
import { DirectoryArt } from "./directory-art";
import styles from "./home.module.css";

export default function Home() {
  return (
    <div className={styles.hero}>
      <div>
        <h1 className={styles.title}>Welcome to <span>Home</span></h1>
        <p className={styles.intro}>
          Browse the sample directory to find people, compare companies and
          look up email addresses.
        </p>
        <Link className={styles.action} href="/users">
          Explore Users
          <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path d="M3 10h14m-6-6 6 6-6 6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
      </div>
      <DirectoryArt />
    </div>
  );
}
