import { createConnection } from 'mysql2/promise';
import { mysqlOptions } from './store.js';

let connection;
try {
  const options = mysqlOptions();
  if (!options.ssl) throw new Error('TLS requerido');
  connection = await createConnection(options);
  const [[result]] = await connection.query(`
    SELECT VERSION() LIKE '%TiDB%' AS tidb, DATABASE() = 'alma_colectiva' AS expected_db,
      (SELECT COUNT(*) FROM app_runtime_state) AS runtime_rows,
      (SELECT COUNT(*) FROM users) AS users_count,
      (SELECT COUNT(*) FROM campaigns) AS campaigns_count`);
  console.log(result);
  if (!result.tidb || !result.expected_db) process.exitCode = 1;
} catch (error) {
  console.error('Falló la comprobación de TiDB con TLS.', error.code || 'Revisa DB_SSL y DB_SSL_CA', error.errno ?? '');
  process.exitCode = 1;
} finally {
  await connection?.end();
}
