import {
  getDbStats,
  getDiseaseReport,
  importApprovedStudies,
  listDiseases,
} from '../src/lib/server/db';

const command = process.argv[2];

function printImportReport(): void {
  const report = importApprovedStudies(process.argv[3]);

  console.log('Import completato');
  console.log(`  CSV: ${report.csvPath}`);
  console.log(`  Righe lette: ${report.rowsRead}`);
  console.log(`  Righe scartate (filtro adulti/maschi): ${report.rowsSkipped}`);
  console.log(`  Studi inseriti: ${report.studiesInserted}`);
  console.log(`  Righe centro: ${report.centerRows}`);
  console.log(`  Studi senza centro: ${report.studiesWithoutCenter}`);
  console.log(`  Duplicati centro ignorati: ${report.duplicatesIgnored}`);
  console.log(`  Warning comitato etico: ${report.committeeWarnings}`);
}

function printCheck(): void {
  const stats = getDbStats();

  console.log('Database');
  console.log(`  Percorso: ${stats.databasePath}`);
  console.log(`  Studi: ${stats.studies}`);
  console.log(`  Righe centro: ${stats.centerRows}`);
  console.log(`  Malattie: ${stats.diseases}`);

  console.log('\nReport malattie');
  for (const disease of listDiseases()) {
    const report = getDiseaseReport(disease.key);
    console.log(
      `  ${disease.key}: studi=${report.summary.studies} ` +
        `righe=${report.summary.rows} ` +
        `centri=${report.summary.centers} ` +
        `senza_centro=${report.summary.studiesWithoutCenter}`,
    );
  }
}

if (command === 'import') {
  printImportReport();
} else if (command === 'check') {
  printCheck();
} else {
  console.error('Uso: bun run scripts/db-cli.ts <import|check> [csv]');
  process.exitCode = 1;
}
