import styles from "./navigation-icon.module.css";

// Adapted from Lucide Animated by pqoqubbw. See navigation-icon.LICENSE.txt.
const paths: Record<string, string[]> = {
  home: [
    "M3 10a2 2 0 0 1 .709-1.528l7-5.999a2 2 0 0 1 2.582 0l7 5.999A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z",
    "M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8",
  ],
  posts: [
    "M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H19a1 1 0 0 1 1 1v18a1 1 0 0 1-1 1H6.5a1 1 0 0 1 0-5H20",
    "M8 11h8",
    "M8 7h6",
  ],
  save: ["M5 12h14", "M12 5v14"],
  projects: [
    "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
  ],
  account: ["M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z", "M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm-9 10v-1a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v1"],
};

const filledPaths: Record<string, string> = {
  home: "M3 10a2 2 0 0 1 .71-1.53l7-6a2 2 0 0 1 2.58 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2h-4v-7a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v7H5a2 2 0 0 1-2-2z",
  posts: "M6.5 2H19a1 1 0 0 1 1 1v13H6.5a3 3 0 0 0 0 6H19a1 1 0 0 0 1-1v-3H6.5a1 1 0 0 0 0 2H18v.5H6.5a1.5 1.5 0 0 1-1.5-1.5V4.5A2.5 2.5 0 0 1 6.5 2zm1.75 4.25a.75.75 0 0 0 0 1.5H14a.75.75 0 0 0 0-1.5zm0 4a.75.75 0 0 0 0 1.5H16a.75.75 0 0 0 0-1.5z",
  projects: "M2 5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.7.9l.8 1.2a2 2 0 0 0 1.7.9H18a2 2 0 0 1 2 2v.5H9.2a3.5 3.5 0 0 0-3.1 1.9L3.5 15v2.5l4-6.4a2 2 0 0 1 1.7-1.1H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2z",
  account: "M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0ZM15 9.5a3 3 0 1 0-6 0 3 3 0 0 0 6 0Zm-9.25 9a4 4 0 0 1 4-4h4.5a4 4 0 0 1 4 4 8.5 8.5 0 0 1-12.5 0Z",
};

export function NavigationIcon({ name }: { name: string }) {
  const filled = filledPaths[name];
  return (
    <svg
      className={styles.icon}
      data-navigation-icon={name}
      viewBox="0 0 24 24"
      width={20}
      height={20}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <g className={styles.outline}>
        {paths[name]?.map((path) => <path key={path} d={path} pathLength={1} />)}
      </g>
      {filled && <path className={styles.filled} d={filled} fill="currentColor" fillRule="evenodd" stroke="none" />}
    </svg>
  );
}
