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
};

export function NavigationIcon({ name }: { name: string }) {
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
      {paths[name]?.map((path) => <path key={path} d={path} pathLength={1} />)}
    </svg>
  );
}
