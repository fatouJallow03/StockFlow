import styles from "./Home.module.scss";

/**
 * The home page of StockFlow.
 *
 * This is the first page the user sees
 * when opening the application.
 */
function Home() {
  return (
    <main className={styles.container}>
      <h1 className={styles.title}>StockFlow</h1>
      <p>Inventory Management System</p>
    </main>
  );
}

export default Home;